import { Candidate } from '../models/Candidate';
import { Recruiter } from '../models/Recruiter';
import { Application } from '../models/Application';
import { Interview } from '../models/Interview';
import { asyncHandler } from '../utils/asyncHandler';
import { candidateOf, recruiterOf } from '../utils/profiles';
import { extractPdfText, analyzeResume } from '../services/resume.service';
import { generateRoadmap } from '../services/roadmap.service';
import { ApiError } from '../utils/ApiError';

export const getProfile = asyncHandler(async (req, res) => {
  const c = await Candidate.findOne({ userId: req.user!.id }).populate('userId', 'name email');
  if (!c) throw ApiError.notFound('Profile not found');
  res.json({ success: true, data: c });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const c = await candidateOf(req.user!.id);
  Object.assign(c, req.body);
  if (req.body.experience) c.totalExperienceYears = req.body.experience.reduce((s: number, e: { years: number }) => s + e.years, 0);
  await c.save(); // pre-save recomputes profileCompletion
  res.json({ success: true, data: c });
});

export const uploadResumeAndAnalyze = asyncHandler(async (req, res) => {
  if (!req.file) throw ApiError.badRequest('Resume PDF is required');
  const c = await candidateOf(req.user!.id);
  const text = await extractPdfText(req.file.path);
  if (text.length < 50) throw ApiError.badRequest('Could not read text from this PDF (scanned image?)');

  const analysis = await analyzeResume(req.user!.id, text, req.body.targetRole);
  c.resume = {
    url: `/uploads/resumes/${req.file.filename}`,
    originalName: req.file.originalname,
    uploadedAt: new Date(),
    atsScore: analysis.atsScore,
    missingSkills: analysis.missingSkills,
    suggestions: analysis.suggestions,
    extractedName: analysis.name,
  };
  c.skills = Array.from(new Set([...c.skills, ...analysis.skills]));
  if (!c.education.length && analysis.education.length) c.education = analysis.education;
  if (!c.experience.length && analysis.experience.length) c.experience = analysis.experience;
  if (analysis.totalExperienceYears) c.totalExperienceYears = analysis.totalExperienceYears;
  await c.save();
  res.json({ success: true, data: { analysis, profileCompletion: c.profileCompletion } });
});

export const createRoadmap = asyncHandler(async (req, res) => {
  const c = await candidateOf(req.user!.id);
  const stages = await generateRoadmap(req.user!.id, req.body.role);
  c.roadmaps.unshift({ role: req.body.role, stages, createdAt: new Date() });
  c.roadmaps = c.roadmaps.slice(0, 10);
  await c.save();
  res.status(201).json({ success: true, data: { role: req.body.role, stages } });
});

export const listRoadmaps = asyncHandler(async (req, res) => {
  const c = await candidateOf(req.user!.id);
  res.json({ success: true, data: c.roadmaps });
});

export const dashboard = asyncHandler(async (req, res) => {
  const c = await candidateOf(req.user!.id);
  const [applied, interviews, recentApps] = await Promise.all([
    Application.countDocuments({ candidateId: c._id }),
    Interview.find({ candidateId: c._id, status: 'completed' }).sort({ completedAt: -1 }).select('score targetRole completedAt').lean(),
    Application.find({ candidateId: c._id }).sort({ createdAt: -1 }).limit(5).populate('jobId', 'title').lean(),
  ]);
  const skillRating = interviews.length ? Math.round(interviews.reduce((s, i) => s + i.score, 0) / interviews.length) : 0;

  const activity = [
    ...(c.resume?.uploadedAt ? [{ type: 'resume_uploaded', title: 'Resume uploaded', at: c.resume.uploadedAt }] : []),
    ...recentApps.map((a) => ({ type: 'job_applied', title: `Applied to ${(a.jobId as unknown as { title: string })?.title ?? 'a job'}`, at: a.createdAt })),
    ...interviews.slice(0, 5).map((i) => ({ type: 'interview_completed', title: `Mock interview (${i.targetRole}) – ${i.score}%`, at: i.completedAt })),
  ].sort((a, b) => +new Date(b.at as Date) - +new Date(a.at as Date)).slice(0, 10);

  res.json({
    success: true,
    data: {
      profileCompletion: c.profileCompletion,
      stats: { jobsApplied: applied, interviewsCompleted: interviews.length, atsScore: c.resume?.atsScore ?? 0, skillRating },
      activity,
    },
  });
});

export const recruiterProfile = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await recruiterOf(req.user!.id) });
});

export const updateRecruiterProfile = asyncHandler(async (req, res) => {
  const r = await Recruiter.findOneAndUpdate({ userId: req.user!.id }, req.body, { new: true, runValidators: true });
  if (!r) throw ApiError.notFound('Recruiter profile not found');
  res.json({ success: true, data: r });
});
