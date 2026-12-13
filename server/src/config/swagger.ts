const bearer = [{ bearerAuth: [] }];
const ok = { 200: { description: 'Success' } };
const op = (tag: string, summary: string, secured = true, body?: object) => ({
  tags: [tag],
  summary,
  ...(secured ? { security: bearer } : {}),
  ...(body ? { requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', example: body } } } } } : {}),
  responses: ok,
});

export const swaggerSpec = {
  openapi: '3.0.3',
  info: { title: 'TalentAI API', version: '1.0.0', description: 'AI-powered recruitment & interview preparation platform' },
  servers: [{ url: '/api' }],
  components: { securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } } },
  paths: {
    '/auth/register': { post: op('Auth', 'Register candidate or recruiter', false, { name: 'Jane Doe', email: 'jane@example.com', password: 'Passw0rdX', role: 'candidate' }) },
    '/auth/login': { post: op('Auth', 'Login (returns access token, sets refresh cookie)', false, { email: 'jane@example.com', password: 'Passw0rdX' }) },
    '/auth/refresh': { post: op('Auth', 'Rotate refresh token', false) },
    '/auth/logout': { post: op('Auth', 'Logout', false) },
    '/auth/verify-email': { post: op('Auth', 'Verify email', false, { token: '...' }) },
    '/auth/forgot-password': { post: op('Auth', 'Request password reset', false, { email: 'jane@example.com' }) },
    '/auth/reset-password': { post: op('Auth', 'Reset password', false, { token: '...', password: 'NewPassw0rd' }) },
    '/auth/me': { get: op('Auth', 'Current user') },
    '/candidate/profile': { get: op('Candidate', 'Get profile'), put: op('Candidate', 'Update profile', true, { headline: 'Full Stack Dev', skills: ['react', 'node.js'] }) },
    '/candidate/dashboard': { get: op('Candidate', 'Dashboard stats & activity') },
    '/candidate/resume': { post: { ...op('Candidate', 'Upload PDF resume and get ATS analysis'), requestBody: { content: { 'multipart/form-data': { schema: { type: 'object', properties: { resume: { type: 'string', format: 'binary' }, targetRole: { type: 'string' } } } } } } } },
    '/candidate/roadmap': { post: op('Candidate', 'Generate AI career roadmap', true, { role: 'Full Stack Developer' }) },
    '/candidate/analytics': { get: op('Analytics', 'Candidate analytics') },
    '/recruiter/analytics': { get: op('Analytics', 'Recruiter analytics') },
    '/recruiter/candidates/search': { post: op('Recruiter', 'AI candidate ranking', true, { query: 'Java Developer with Spring Boot and AWS' }) },
    '/jobs': { get: op('Jobs', 'Search & filter jobs (q, location, jobType, minSalary, skills, page, limit)'), post: op('Jobs', 'Create job (recruiter)', true, { title: 'Java Dev', description: 'Build services ... (20+ chars)', skills: ['java', 'spring boot'], location: 'Remote' }) },
    '/jobs/{id}/apply': { post: op('Jobs', 'Apply to job', true, { coverLetter: 'Hello' }) },
    '/jobs/{id}/save': { post: op('Jobs', 'Toggle save job') },
    '/applications/mine': { get: op('Applications', 'My applications') },
    '/applications/{id}/status': { patch: op('Applications', 'Update status / schedule interview (recruiter)', true, { status: 'interview', interviewSchedule: { at: '2026-12-20T10:00:00Z', link: 'https://meet.example.com/x' } }) },
    '/interviews': { get: op('Interviews', 'List mock interviews'), post: op('Interviews', 'Start AI mock interview', true, { role: 'Full Stack Developer', types: ['technical', 'behavioral', 'hr'], count: 6 }) },
    '/interviews/{id}/answer': { post: op('Interviews', 'Submit answer for AI feedback', true, { questionIndex: 0, answer: '...', timeSpentSec: 90 }) },
    '/interviews/{id}/complete': { post: op('Interviews', 'Complete interview and compute score') },
    '/notifications': { get: op('Notifications', 'List notifications') },
    '/admin/analytics': { get: op('Admin', 'Platform analytics + AI usage') },
    '/admin/users': { get: op('Admin', 'List users') },
  },
};
