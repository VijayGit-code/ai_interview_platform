# TalentAI

AI-powered recruitment & interview-preparation platform (MERN + TypeScript + Socket.IO + Gemini).
Candidates improve resumes, practise interviews and apply for jobs; recruiters post jobs, rank candidates with AI and run hiring pipelines; admins moderate the platform and monitor AI usage.

## Features

| Area | What you get |
|---|---|
| Auth | JWT access token (in memory) + rotating httpOnly refresh cookie, reuse detection, email verification, password reset, RBAC (candidate / recruiter / admin) |
| Candidate | Dashboard with animated stats and activity timeline, profile completion %, PDF resume analyzer (ATS score, missing skills, suggestions), AI career roadmap timeline, AI mock interviews (timer, progress, per-answer feedback, score), job search/filter/save/apply, application tracker, analytics |
| Recruiter | Company profile, post/close/delete jobs, applicant management (review, shortlist, schedule interview, accept, reject), AI candidate search with ranking %, analytics (job performance, pipeline, funnel) |
| Admin | Users & recruiters management, job moderation, platform analytics, AI usage monitor (calls, failures, fallbacks, latency per feature) |
| Real-time | Socket.IO notifications: job match, interview scheduled, application accepted/rejected |
| UX | Glassmorphism dark theme + light mode, gradients, floating animations, Framer Motion transitions, skeletons, empty states, responsive, i18n (EN/HI/ES), PWA |
| Platform | MVC, zod validation, centralised error handling, winston + morgan logging, rate limiting, helmet, multer uploads, Swagger (`/api/docs`), Docker, Nginx, GitHub Actions CI |

## Architecture

```
Browser ── Nginx (SPA + reverse proxy) ──┬── /api, /uploads ──> Express API ──> MongoDB
                                         └── /socket.io ─────> Socket.IO (same Node process)
                                                                  └──> Gemini API (with deterministic fallback)
```

**AI resilience:** every AI feature goes through `services/ai.service.ts`. If `GEMINI_API_KEY` is missing or a call fails, a heuristic fallback (keyword-based resume scoring, template roadmaps/questions, length-based answer scoring) is used so the app always works, and each call is logged to the `aiusages` collection for the admin monitor.

**Candidate ranking:** `match % = 50% skills overlap + 20% experience + 15% ATS score + 15% average interview score`. A free-text query is parsed into skills + minimum experience (Gemini, with regex fallback).

### Folder structure

```
talentai/
├── server/src
│   ├── config/        env (zod-validated), db, swagger
│   ├── models/        User, Candidate, Recruiter, Job, Application, Interview, Notification, AiUsage
│   ├── controllers/   auth, candidate, job, interview, misc (notifications/analytics/admin)
│   ├── services/      ai, resume, roadmap, interview, ranking, notification
│   ├── middleware/    auth (JWT+RBAC), validate, error, rateLimit, upload
│   ├── routes/        REST routes
│   ├── sockets/       Socket.IO setup + emitToUser
│   ├── validators/    zod schemas
│   ├── utils/         logger, ApiError, jwt, email, skills
│   └── scripts/seed.ts
├── client/src
│   ├── api/           axios client (silent refresh) + endpoint functions
│   ├── components/    ui (shadcn-style), common, layout
│   ├── context/       AuthBootstrap, SocketContext
│   ├── hooks/ i18n/ lib/ routes/
│   ├── pages/         auth, candidate, recruiter, admin, Landing
│   └── store/         Redux Toolkit (auth, ui)
├── docker-compose.yml
└── .github/workflows/ci.yml
```

## Quick start (local)

Requirements: Node 20+, MongoDB (local or Atlas).

```bash
cp server/.env.example server/.env      # set MONGODB_URI, JWT secrets, GEMINI_API_KEY (optional)
npm run install:all
npm run seed                             # optional demo data
npm run dev:server                       # http://localhost:5000  (Swagger: /api/docs)
npm run dev:client                       # http://localhost:5173
```

Demo logins after seeding (password `Passw0rd123`): `admin@talentai.dev`, `recruiter@talentai.dev`, `candidate@talentai.dev`.

Without SMTP configured, verification/reset emails are printed to the server log. Email verification is only enforced when `NODE_ENV=production`.

## Docker

```bash
cp server/.env.example server/.env      # set strong JWT secrets + GEMINI_API_KEY
docker compose up --build -d
# App: http://localhost   API docs: http://localhost/api/docs
docker compose exec server node -e "console.log('ok')"
```

## API overview

Full interactive docs at `/api/docs`.

| Group | Endpoints |
|---|---|
| Auth | `POST /auth/register · login · refresh · logout · verify-email · resend-verification · forgot-password · reset-password`, `GET /auth/me` |
| Candidate | `GET/PUT /candidate/profile`, `GET /candidate/dashboard`, `POST /candidate/resume` (multipart), `POST /candidate/roadmap`, `GET /candidate/analytics` |
| Jobs | `GET /jobs` (q, location, jobType, minSalary, skills, page), `POST/PUT/DELETE /jobs`, `POST /jobs/:id/apply`, `POST /jobs/:id/save`, `GET /jobs/saved` |
| Applications | `GET /applications/mine`, `PATCH /applications/:id/status`, `GET /recruiter/jobs/:id/applications` |
| Interviews | `POST /interviews`, `POST /interviews/:id/answer`, `POST /interviews/:id/complete`, `GET /interviews` |
| Recruiter | `POST /recruiter/candidates/search`, `GET /recruiter/analytics`, `GET /recruiter/jobs` |
| Notifications | `GET /notifications`, `PATCH /notifications/read-all`, `PATCH /notifications/:id/read` |
| Admin | `GET /admin/analytics · users · recruiters · jobs`, `PATCH /admin/users/:id/active`, `DELETE /admin/users/:id` |

## Security notes

- Access token is kept in memory only; refresh token is an httpOnly, SameSite cookie scoped to `/api/auth`, hashed server-side, rotated on every use, and all sessions are revoked if a rotated token is replayed.
- Passwords hashed with bcrypt (cost 12); password reset invalidates all sessions.
- helmet, CORS allow-list, rate limits (global, auth, AI), PDF-only 5 MB uploads with random filenames, zod validation on every mutating route.

## Known limitations / next steps

- Uploaded resumes are stored on local disk (`/uploads`); swap `middleware/upload.ts` for S3 (`multer-s3`) for multi-instance deployments (see DEPLOYMENT.md).
- Resume parsing handles text-based PDFs only (no OCR for scanned resumes).
- No automated test suite yet; `ranking.service.scoreCandidate` and `resume.service` heuristics are pure functions and are good first unit-test targets.
- ShadCN: UI primitives are hand-written in shadcn style (`components/ui`); `components.json` is included so you can add official components with `npx shadcn add`.
