import { api } from './client';
import type {
  Application, Interview, Job, Notification, RankedCandidate, ResumeAnalysis, RoadmapStage, User,
} from '@/lib/types';

const d = <T>(p: Promise<{ data: { data: T } }>) => p.then((r) => r.data.data);

export const authApi = {
  register: (b: Record<string, unknown>) => api.post('/auth/register', b).then((r) => r.data),
  login: (b: { email: string; password: string }) => d<{ accessToken: string; user: User }>(api.post('/auth/login', b)),
  logout: () => api.post('/auth/logout'),
  verify: (token: string) => api.post('/auth/verify-email', { token }).then((r) => r.data),
  resend: (email: string) => api.post('/auth/resend-verification', { email }).then((r) => r.data),
  forgot: (email: string) => api.post('/auth/forgot-password', { email }).then((r) => r.data),
  reset: (token: string, password: string) => api.post('/auth/reset-password', { token, password }).then((r) => r.data),
};

export const candidateApi = {
  dashboard: () => d<{
    profileCompletion: number;
    stats: { jobsApplied: number; interviewsCompleted: number; atsScore: number; skillRating: number };
    activity: { type: string; title: string; at: string }[];
  }>(api.get('/candidate/dashboard')),
  profile: () => d<any>(api.get('/candidate/profile')),
  updateProfile: (b: unknown) => d<any>(api.put('/candidate/profile', b)),
  uploadResume: (file: File, targetRole?: string) => {
    const f = new FormData();
    f.append('resume', file);
    if (targetRole) f.append('targetRole', targetRole);
    return d<{ analysis: ResumeAnalysis; profileCompletion: number }>(api.post('/candidate/resume', f));
  },
  roadmap: (role: string) => d<{ role: string; stages: RoadmapStage[] }>(api.post('/candidate/roadmap', { role })),
  roadmaps: () => d<{ role: string; stages: RoadmapStage[]; createdAt: string }[]>(api.get('/candidate/roadmaps')),
  analytics: () => d<{
    applicationTrends: { month: string; applications: number }[];
    statusBreakdown: { status: string; count: number }[];
    interviewPerformance: { attempt: number; score: number; role: string }[];
    skillGrowth: { skill: string; score: number }[];
  }>(api.get('/candidate/analytics')),
};

export const jobsApi = {
  list: (params: Record<string, unknown>) => d<{ items: Job[]; total: number; page: number; pages: number }>(api.get('/jobs', { params })),
  get: (id: string) => d<Job>(api.get(`/jobs/${id}`)),
  create: (b: unknown) => d<Job>(api.post('/jobs', b)),
  remove: (id: string) => api.delete(`/jobs/${id}`),
  update: (id: string, b: unknown) => d<Job>(api.put(`/jobs/${id}`, b)),
  toggleSave: (id: string) => d<{ saved: boolean }>(api.post(`/jobs/${id}/save`)),
  saved: () => d<Job[]>(api.get('/jobs/saved')),
  apply: (id: string, coverLetter?: string) => d<Application>(api.post(`/jobs/${id}/apply`, { coverLetter })),
  mine: () => d<Application[]>(api.get('/applications/mine')),
  recruiterJobs: () => d<Job[]>(api.get('/recruiter/jobs')),
  applicants: (id: string) => d<Application[]>(api.get(`/recruiter/jobs/${id}/applications`)),
  setStatus: (id: string, b: unknown) => d<Application>(api.patch(`/applications/${id}/status`, b)),
};

export const interviewApi = {
  start: (b: { role: string; types: string[]; count: number }) => d<Interview>(api.post('/interviews', b)),
  list: () => d<Interview[]>(api.get('/interviews')),
  answer: (id: string, b: { questionIndex: number; answer: string; timeSpentSec?: number }) =>
    d<{ score: number; feedback: string }>(api.post(`/interviews/${id}/answer`, b)),
  complete: (id: string) => d<Interview>(api.post(`/interviews/${id}/complete`)),
};

export const recruiterApi = {
  search: (query: string) => d<{ criteria: { skills: string[]; minExperience: number }; results: RankedCandidate[] }>(api.post('/recruiter/candidates/search', { query })),
  profile: () => d<any>(api.get('/recruiter/profile')),
  analytics: () => d<{
    jobPerformance: { job: string; applications: number; avgMatch: number }[];
    pipeline: { status: string; count: number }[];
    funnel: { stage: string; count: number }[];
    totals: { jobs: number; applications: number };
  }>(api.get('/recruiter/analytics')),
};

export const notificationApi = {
  list: () => d<{ items: Notification[]; unread: number }>(api.get('/notifications')),
  read: (id: string) => api.patch(`/notifications/${id}/read`),
  readAll: () => api.patch('/notifications/read-all'),
};

export const adminApi = {
  analytics: () => d<{
    totals: { users: number; jobs: number; applications: number; interviews: number };
    usersByRole: { role: string; count: number }[];
    userGrowth: { month: string; users: number }[];
    aiUsage: { totals: { calls: number; failures: number }; byFeature: { feature: string; calls: number; failures: number; fallbacks: number; avgLatencyMs: number }[] };
  }>(api.get('/admin/analytics')),
  users: (params: Record<string, unknown>) => d<{ items: (User & { _id: string; isActive: boolean; createdAt: string })[]; total: number; pages: number }>(api.get('/admin/users', { params })),
  setActive: (id: string, isActive: boolean) => api.patch(`/admin/users/${id}/active`, { isActive }),
  deleteUser: (id: string) => api.delete(`/admin/users/${id}`),
  recruiters: () => d<any[]>(api.get('/admin/recruiters')),
  jobs: () => d<Job[]>(api.get('/admin/jobs')),
  setJobStatus: (id: string, status: 'open' | 'closed') => api.patch(`/admin/jobs/${id}/status`, { status }),
};
