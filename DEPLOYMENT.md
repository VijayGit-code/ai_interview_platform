# Deployment Guide

## 1. Prerequisites
- MongoDB Atlas cluster (M0 is fine for demos) — copy the connection string.
- Gemini API key from Google AI Studio (optional; app falls back to heuristics without it).
- SMTP credentials (SES, SendGrid, Mailgun…) for verification/reset emails. Required in production because unverified users can't log in.
- A domain with HTTPS (the refresh cookie is `Secure` + `SameSite=Strict` in production).

## 2. Environment variables (`server/.env`)

| Var | Notes |
|---|---|
| `NODE_ENV` | `production` |
| `MONGODB_URI` | Atlas SRV string; allow-list your server IPs |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | ≥32 random chars each: `openssl rand -hex 32` |
| `CLIENT_URL` | Public site origin, e.g. `https://talentai.example.com` (comma-separate multiple) |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Optional; default model `gemini-1.5-flash` |
| `SMTP_*`, `MAIL_FROM` | Email delivery |

## 3. Option A — Single VM with Docker Compose (simplest)

1. Provision Ubuntu (EC2 t3.small+), install Docker + compose plugin.
2. `git clone` the repo, create `server/.env`. For Atlas, set `MONGODB_URI` in `.env` and remove the `mongo` service/`depends_on` from `docker-compose.yml`.
3. `docker compose up --build -d`
4. Terminate TLS in front of the `client` container: either an AWS ALB + ACM certificate forwarding to port 80, or Caddy/Traefik/certbot on the host. Forward `X-Forwarded-Proto` (the API uses `trust proxy`).
5. Seeding is optional and not recommended in production. For a demo, run `npm run seed` from your machine with `MONGODB_URI` pointing at the same database (the seed script wipes users, candidates, recruiters and jobs first).

## 4. Option B — AWS managed services (production)

```
Route 53 ─> CloudFront ─┬─> S3 (client build, static)
                        └─> ALB ─> ECS Fargate (server container, ≥2 tasks) ─> MongoDB Atlas
                                       └─> S3 (resume uploads)   └─> Secrets Manager (env)
```

1. **Images:** CI pushes `server` and `client` images to GHCR (see `.github/workflows/ci.yml`); mirror to ECR if preferred.
2. **API:** ECS Fargate service behind an ALB (HTTPS listener, ACM cert). Health check path `/api/health`. Enable **sticky sessions** on the target group (Socket.IO long-polling fallback) or use WebSocket-only transport.
3. **Socket.IO scaling:** with more than one task add the Redis adapter (`@socket.io/redis-adapter`) and an ElastiCache Redis instance, so `emitToUser` reaches users connected to other tasks.
4. **Uploads:** replace disk storage in `middleware/upload.ts` with S3 (`multer-s3`) and serve via CloudFront; container disks are ephemeral.
5. **Secrets:** store the env vars in AWS Secrets Manager / SSM Parameter Store and inject them into the task definition.
6. **Frontend:** `npm --prefix client run build`, sync `client/dist` to S3 behind CloudFront. Add a CloudFront behaviour that forwards `/api/*`, `/uploads/*` and `/socket.io/*` to the ALB origin, and a custom error response mapping 403/404 → `/index.html` (SPA routing). Keep the same domain for site and API so the refresh cookie works.
7. **Observability:** logs go to stdout as JSON in production (winston) → CloudWatch Logs. Alarm on 5xx rate and ALB target health.

## 5. Post-deploy checklist
- [ ] `GET https://<domain>/api/health` returns `{status:"ok"}`
- [ ] Register → verification email arrives → login works
- [ ] Upload a PDF resume and see an ATS score
- [ ] Open the app in two browsers (candidate + recruiter): post a job, apply, accept → candidate receives a live toast
- [ ] Create the first admin: register normally, then in Atlas set that user's `role` to `admin` (there is intentionally no public admin sign-up).
- [ ] Rotate the demo/seed passwords or don't seed production.
