import { FilterQuery } from 'mongoose';
import { IJob, Job } from '../models/Job';
import { Application } from '../models/Application';
import { Candidate } from '../models/Candidate';
import { User } from '../models/User';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiError } from '../utils/ApiError';
import { candidateOf, oid, recruiterOf } from '../utils/profiles';
import { notify } from '../services/notification.service';
import { scoreCandidate } from '../services/ranking.service';

export const createJob = asyncHandler(async (req, res) => {
  const r = await recruiterOf(req.user!.id);
  const job = await Job.create({ ...req.body, recruiterId: r._id });

  // Notify matching candidates in real time (>=50% skill overlap).
  const matches = await Candidate.find({ skills: { $in: job.skills } }).select('userId skills').limit(200).lean();
  await Promise.all(
    matches
      .filter((c) => job.skills.filter((s) => c.skills.includes(s)).length / job.skills.length >= 0.5)
      .map((c) => notify(String(c.userId), 'job_match', 'New job match', `${job.title} at ${r.companyName} matches your skills`, `/jobs/${job.id}`)),
  );
  res.status(201).json({ success: true, data: job });
});

export const listJobs = asyncHandler(async (req, res) => {
  const { q, location, jobType, minSalary, skills, maxExperience, page = '1', limit = '10' } = req.query as Record<string, string>;
  const filter: FilterQuery<IJob> = { status: 'open' };
  if (q) filter.$text = { $search: q };
  if (location) filter.location = new RegExp(location.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  if (jobType) filter.jobType = jobType;
  if (minSalary) filter['salary.max'] = { $gte: Number(minSalary) };
  if (maxExperience) filter.experienceMin = { $lte: Number(maxExperience) };
  if (skills) filter.skills = { $in: skills.split(',').map((s) => s.trim().toLowerCase()) };

  const p = Math.max(1, Number(page));
  const l = Math.min(50, Math.max(1, Number(limit)));
  const [items, total] = await Promise.all([
    Job.find(filter).sort({ createdAt: -1 }).skip((p - 1) * l).limit(l).populate('recruiterId', 'companyName industry').lean(),
    Job.countDocuments(filter),
  ]);
  res.json({ success: true, data: { items, total, page: p, pages: Math.ceil(total / l) } });
});

export const getJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(oid(req.params.id)).populate('recruiterId', 'companyName industry companySize website');
  if (!job) throw ApiError.notFound('Job not found');
  res.json({ success: true, data: job });
});

export const myJobs = asyncHandler(async (req, res) => {
  const r = await recruiterOf(req.user!.id);
  const jobs = await Job.find({ recruiterId: r._id }).sort({ createdAt: -1 }).lean();
  const counts = await Application.aggregate([{ $match: { jobId: { $in: jobs.map((j) => j._id) } } }, { $group: { _id: '$jobId', n: { $sum: 1 } } }]);
  const map = new Map(counts.map((c) => [String(c._id), c.n]));
  res.json({ success: true, data: jobs.map((j) => ({ ...j, applicants: map.get(String(j._id)) ?? 0 })) });
});

async function ownJob(userId: string, jobId: string) {
  const r = await recruiterOf(userId);
  const job = await Job.findOne({ _id: oid(jobId), recruiterId: r._id });
  if (!job) throw ApiError.notFound('Job not found');
  return job;
}

export const updateJob = asyncHandler(async (req, res) => {
  const job = await ownJob(req.user!.id, req.params.id);
  Object.assign(job, req.body);
  await job.save();
  res.json({ success: true, data: job });
});

export const deleteJob = asyncHandler(async (req, res) => {
  const job = await ownJob(req.user!.id, req.params.id);
  await Promise.all([job.deleteOne(), Application.deleteMany({ jobId: job._id })]);
  res.json({ success: true, message: 'Job deleted' });
});

export const toggleSaveJob = asyncHandler(async (req, res) => {
  const c = await candidateOf(req.user!.id);
  const id = oid(req.params.id);
  const has = c.savedJobs.some((j) => j.equals(id));
  c.savedJobs = has ? c.savedJobs.filter((j) => !j.equals(id)) : [...c.savedJobs, id];
  await c.save();
  res.json({ success: true, data: { saved: !has } });
});

export const savedJobs = asyncHandler(async (req, res) => {
  const c = await candidateOf(req.user!.id);
  res.json({ success: true, data: await Job.find({ _id: { $in: c.savedJobs } }).populate('recruiterId', 'companyName').lean() });
});

export const applyToJob = asyncHandler(async (req, res) => {
  const c = await candidateOf(req.user!.id);
  const job = await Job.findById(oid(req.params.id)).populate<{ recruiterId: { userId: string; companyName: string } }>('recruiterId', 'userId companyName');
  if (!job || job.status !== 'open') throw ApiError.notFound('Job not available');
  if (await Application.exists({ candidateId: c._id, jobId: job._id })) throw ApiError.conflict('Already applied');

  const match = scoreCandidate({ skills: c.skills, totalExperienceYears: c.totalExperienceYears, atsScore: c.resume?.atsScore ?? 0 }, job.skills, job.experienceMin, 0);
  const app = await Application.create({ candidateId: c._id, jobId: job._id, coverLetter: req.body.coverLetter, matchScore: match.pct });
  const user = await User.findById(req.user!.id).select('name');
  await notify(String(job.recruiterId.userId), 'system', 'New application', `${user?.name} applied for ${job.title} (${match.pct}% match)`, `/recruiter/jobs/${job.id}/applications`);
  res.status(201).json({ success: true, data: app });
});

export const myApplications = asyncHandler(async (req, res) => {
  const c = await candidateOf(req.user!.id);
  const apps = await Application.find({ candidateId: c._id }).sort({ createdAt: -1 }).populate({ path: 'jobId', select: 'title location recruiterId', populate: { path: 'recruiterId', select: 'companyName' } }).lean();
  res.json({ success: true, data: apps });
});

export const jobApplications = asyncHandler(async (req, res) => {
  const job = await ownJob(req.user!.id, req.params.id);
  const apps = await Application.find({ jobId: job._id }).sort({ matchScore: -1 }).populate({ path: 'candidateId', select: 'skills headline totalExperienceYears resume.atsScore userId', populate: { path: 'userId', select: 'name email' } }).lean();
  res.json({ success: true, data: apps });
});

export const updateApplicationStatus = asyncHandler(async (req, res) => {
  const r = await recruiterOf(req.user!.id);
  const app = await Application.findById(oid(req.params.id)).populate<{ jobId: { title: string; recruiterId: string } }>('jobId', 'title recruiterId');
  if (!app || String(app.jobId.recruiterId) !== String(r._id)) throw ApiError.notFound('Application not found');

  app.status = req.body.status;
  if (req.body.status === 'interview') {
    if (!req.body.interviewSchedule) throw ApiError.badRequest('interviewSchedule is required to schedule an interview');
    app.interviewSchedule = req.body.interviewSchedule;
  }
  await app.save();

  const cand = await Candidate.findById(app.candidateId).select('userId');
  if (cand) {
    const title = app.jobId.title;
    if (app.status === 'accepted') await notify(String(cand.userId), 'application_accepted', 'Application accepted 🎉', `Your application for ${title} was accepted`, '/applications');
    else if (app.status === 'rejected') await notify(String(cand.userId), 'application_rejected', 'Application update', `Your application for ${title} was not selected`, '/applications');
    else if (app.status === 'interview') await notify(String(cand.userId), 'interview_scheduled', 'Interview scheduled', `Interview for ${title} on ${new Date(app.interviewSchedule!.at).toLocaleString()}`, '/applications');
  }
  res.json({ success: true, data: app });
});
