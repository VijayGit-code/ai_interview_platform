import { z } from 'zod';

const password = z.string().min(8, 'Min 8 characters').regex(/[A-Z]/, 'Needs an uppercase letter').regex(/[0-9]/, 'Needs a number');

export const registerSchema = z.object({
  body: z.object({
    name: z.string().min(2).max(80),
    email: z.string().email(),
    password,
    role: z.enum(['candidate', 'recruiter']).default('candidate'),
    companyName: z.string().min(2).optional(),
    industry: z.string().optional(),
    companySize: z.enum(['1-10', '11-50', '51-200', '201-1000', '1000+']).optional(),
  }).refine((b) => b.role !== 'recruiter' || !!b.companyName, { message: 'companyName is required for recruiters', path: ['companyName'] }),
});

export const loginSchema = z.object({ body: z.object({ email: z.string().email(), password: z.string().min(1) }) });
export const emailSchema = z.object({ body: z.object({ email: z.string().email() }) });
export const verifySchema = z.object({ body: z.object({ token: z.string().min(10) }) });
export const resetSchema = z.object({ body: z.object({ token: z.string().min(10), password }) });

export const jobSchema = z.object({
  body: z.object({
    title: z.string().min(2),
    description: z.string().min(20),
    salary: z.object({ min: z.number().nonnegative(), max: z.number().nonnegative(), currency: z.string().default('USD') }).optional(),
    skills: z.array(z.string()).min(1).transform((a) => a.map((s) => s.trim().toLowerCase())),
    location: z.string().min(2),
    jobType: z.enum(['full-time', 'part-time', 'contract', 'internship', 'remote']).default('full-time'),
    experienceMin: z.number().nonnegative().default(0),
    experienceMax: z.number().nonnegative().default(0),
    status: z.enum(['open', 'closed']).optional(),
  }),
});

export const profileSchema = z.object({
  body: z.object({
    headline: z.string().max(140).optional(),
    phone: z.string().optional(),
    location: z.string().optional(),
    summary: z.string().max(2000).optional(),
    skills: z.array(z.string()).transform((a) => a.map((s) => s.trim().toLowerCase())).optional(),
    education: z.array(z.object({ institution: z.string(), degree: z.string(), year: z.string().optional() })).optional(),
    experience: z.array(z.object({ company: z.string(), title: z.string(), years: z.number().nonnegative(), description: z.string().optional() })).optional(),
  }),
});

export const applySchema = z.object({ body: z.object({ coverLetter: z.string().max(3000).optional() }) });
export const statusSchema = z.object({
  body: z.object({
    status: z.enum(['reviewing', 'shortlisted', 'interview', 'accepted', 'rejected']),
    interviewSchedule: z.object({ at: z.coerce.date(), link: z.string().optional(), notes: z.string().optional() }).optional(),
  }),
});
export const roadmapSchema = z.object({ body: z.object({ role: z.string().min(2).max(80) }) });
export const startInterviewSchema = z.object({
  body: z.object({
    role: z.string().min(2),
    types: z.array(z.enum(['technical', 'behavioral', 'hr'])).min(1).default(['technical', 'behavioral', 'hr']),
    count: z.number().int().min(3).max(15).default(6),
  }),
});
export const answerSchema = z.object({
  body: z.object({ questionIndex: z.number().int().min(0), answer: z.string().max(6000), timeSpentSec: z.number().nonnegative().optional() }),
});
export const searchSchema = z.object({ body: z.object({ query: z.string().min(3).max(300) }) });
