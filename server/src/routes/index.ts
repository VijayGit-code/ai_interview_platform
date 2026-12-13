import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { aiLimiter, authLimiter } from '../middleware/rateLimit';
import { uploadResume } from '../middleware/upload';
import * as v from '../validators';
import * as auth from '../controllers/auth.controller';
import * as cand from '../controllers/candidate.controller';
import * as job from '../controllers/job.controller';
import * as itv from '../controllers/interview.controller';
import * as misc from '../controllers/misc.controller';

const router = Router();
const candidate = [authenticate, authorize('candidate')];
const recruiter = [authenticate, authorize('recruiter')];
const admin = [authenticate, authorize('admin')];

router.get('/health', (_req, res) => res.json({ status: 'ok', uptime: process.uptime() }));

/* Auth */
router.post('/auth/register', authLimiter, validate(v.registerSchema), auth.register);
router.post('/auth/login', authLimiter, validate(v.loginSchema), auth.login);
router.post('/auth/refresh', auth.refresh);
router.post('/auth/logout', auth.logout);
router.post('/auth/verify-email', validate(v.verifySchema), auth.verifyEmail);
router.post('/auth/resend-verification', authLimiter, validate(v.emailSchema), auth.resendVerification);
router.post('/auth/forgot-password', authLimiter, validate(v.emailSchema), auth.forgotPassword);
router.post('/auth/reset-password', authLimiter, validate(v.resetSchema), auth.resetPassword);
router.get('/auth/me', authenticate, auth.me);

/* Candidate */
router.get('/candidate/profile', ...candidate, cand.getProfile);
router.put('/candidate/profile', ...candidate, validate(v.profileSchema), cand.updateProfile);
router.get('/candidate/dashboard', ...candidate, cand.dashboard);
router.post('/candidate/resume', ...candidate, aiLimiter, uploadResume, cand.uploadResumeAndAnalyze);
router.post('/candidate/roadmap', ...candidate, aiLimiter, validate(v.roadmapSchema), cand.createRoadmap);
router.get('/candidate/roadmaps', ...candidate, cand.listRoadmaps);
router.get('/candidate/analytics', ...candidate, misc.candidateAnalytics);

/* Recruiter */
router.get('/recruiter/profile', ...recruiter, cand.recruiterProfile);
router.put('/recruiter/profile', ...recruiter, cand.updateRecruiterProfile);
router.get('/recruiter/analytics', ...recruiter, misc.recruiterAnalytics);
router.post('/recruiter/candidates/search', ...recruiter, aiLimiter, validate(v.searchSchema), misc.searchCandidates);
router.get('/recruiter/jobs', ...recruiter, job.myJobs);
router.get('/recruiter/jobs/:id/applications', ...recruiter, job.jobApplications);

/* Jobs */
router.get('/jobs', authenticate, job.listJobs);
router.get('/jobs/saved', ...candidate, job.savedJobs);
router.get('/jobs/:id', authenticate, job.getJob);
router.post('/jobs', ...recruiter, validate(v.jobSchema), job.createJob);
router.put('/jobs/:id', ...recruiter, validate(v.jobSchema), job.updateJob);
router.delete('/jobs/:id', ...recruiter, job.deleteJob);
router.post('/jobs/:id/save', ...candidate, job.toggleSaveJob);
router.post('/jobs/:id/apply', ...candidate, validate(v.applySchema), job.applyToJob);

/* Applications */
router.get('/applications/mine', ...candidate, job.myApplications);
router.patch('/applications/:id/status', ...recruiter, validate(v.statusSchema), job.updateApplicationStatus);

/* Mock interviews */
router.post('/interviews', ...candidate, aiLimiter, validate(v.startInterviewSchema), itv.startInterview);
router.get('/interviews', ...candidate, itv.listInterviews);
router.get('/interviews/:id', ...candidate, itv.getInterview);
router.post('/interviews/:id/answer', ...candidate, aiLimiter, validate(v.answerSchema), itv.submitAnswer);
router.post('/interviews/:id/complete', ...candidate, aiLimiter, itv.completeInterview);

/* Notifications */
router.get('/notifications', authenticate, misc.listNotifications);
router.patch('/notifications/read-all', authenticate, misc.markAllRead);
router.patch('/notifications/:id/read', authenticate, misc.markRead);

/* Admin */
router.get('/admin/analytics', ...admin, misc.adminAnalytics);
router.get('/admin/users', ...admin, misc.listUsers);
router.patch('/admin/users/:id/active', ...admin, misc.setUserActive);
router.delete('/admin/users/:id', ...admin, misc.deleteUser);
router.get('/admin/recruiters', ...admin, misc.listRecruiters);
router.get('/admin/jobs', ...admin, misc.adminListJobs);
router.patch('/admin/jobs/:id/status', ...admin, misc.adminSetJobStatus);

export default router;
