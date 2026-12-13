import { Types } from 'mongoose';
import { Notification } from '../models/Notification';
import { Application } from '../models/Application';
import { Interview } from '../models/Interview';
import { Job } from '../models/Job';
import { User } from '../models/User';
import { Candidate } from '../models/Candidate';
import { Recruiter } from '../models/Recruiter';
import { AiUsage } from '../models/AiUsage';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiError } from '../utils/ApiError';
import { candidateOf, oid, recruiterOf } from '../utils/profiles';
import { rankCandidates } from '../services/ranking.service';

/* ---------- Notifications ---------- */
export const listNotifications = asyncHandler(async (req, res) => {
  const [items, unread] = await Promise.all([
    Notification.find({ userId: req.user!.id }).sort({ createdAt: -1 }).limit(50).lean(),
    Notification.countDocuments({ userId: req.user!.id, read: false }),
  ]);
  res.json({ success: true, data: { items, unread } });
});
export const markRead = asyncHandler(async (req, res) => {
  await Notification.updateOne({ _id: oid(req.params.id), userId: req.user!.id }, { read: true });
  res.json({ success: true });
});
export const markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ userId: req.user!.id, read: false }, { read: true });
  res.json({ success: true });
});

/* ---------- Candidate search (recruiter) ---------- */
export const searchCandidates = asyncHandler(async (req, res) => {
  await recruiterOf(req.user!.id);
  res.json({ success: true, data: await rankCandidates(req.user!.id, req.body.query) });
});

/* ---------- Analytics ---------- */
const monthKey = { $dateToString: { format: '%Y-%m', date: '$createdAt' } };

export const candidateAnalytics = asyncHandler(async (req, res) => {
  const c = await candidateOf(req.user!.id);
  const [trends, byStatus, interviews] = await Promise.all([
    Application.aggregate([{ $match: { candidateId: c._id } }, { $group: { _id: monthKey, applications: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    Application.aggregate([{ $match: { candidateId: c._id } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Interview.find({ candidateId: c._id, status: 'completed' }).sort({ completedAt: 1 }).select('score targetRole completedAt questions.type questions.score').lean(),
  ]);

  const typeTotals: Record<string, { sum: number; n: number }> = {};
  interviews.forEach((i) => i.questions.forEach((q) => {
    const t = (typeTotals[q.type] ??= { sum: 0, n: 0 });
    t.sum += (q.score ?? 0) * 10; t.n += 1;
  }));

  res.json({
    success: true,
    data: {
      applicationTrends: trends.map((t) => ({ month: t._id, applications: t.applications })),
      statusBreakdown: byStatus.map((s) => ({ status: s._id, count: s.count })),
      interviewPerformance: interviews.map((i, idx) => ({ attempt: idx + 1, score: i.score, role: i.targetRole, date: i.completedAt })),
      skillGrowth: Object.entries(typeTotals).map(([skill, v]) => ({ skill, score: Math.round(v.sum / v.n) })),
    },
  });
});

export const recruiterAnalytics = asyncHandler(async (req, res) => {
  const r = await recruiterOf(req.user!.id);
  const jobs = await Job.find({ recruiterId: r._id }).select('title').lean();
  const jobIds = jobs.map((j) => j._id);
  const [perJob, funnel] = await Promise.all([
    Application.aggregate([{ $match: { jobId: { $in: jobIds } } }, { $group: { _id: '$jobId', applications: { $sum: 1 }, avgMatch: { $avg: '$matchScore' } } }]),
    Application.aggregate([{ $match: { jobId: { $in: jobIds } } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);
  const titles = new Map(jobs.map((j) => [String(j._id), j.title]));
  const f = Object.fromEntries(funnel.map((x) => [x._id, x.count])) as Record<string, number>;
  const total = Object.values(f).reduce((a, b) => a + b, 0);
  const reached = (...s: string[]) => s.reduce((a, k) => a + (f[k] ?? 0), 0);

  res.json({
    success: true,
    data: {
      jobPerformance: perJob.map((p) => ({ job: titles.get(String(p._id)) ?? 'Job', applications: p.applications, avgMatch: Math.round(p.avgMatch ?? 0) })),
      pipeline: funnel.map((x) => ({ status: x._id, count: x.count })),
      // Cumulative hiring funnel: each stage includes candidates who progressed past it.
      funnel: [
        { stage: 'Applied', count: total },
        { stage: 'Reviewing', count: total - (f.applied ?? 0) },
        { stage: 'Shortlisted', count: reached('shortlisted', 'interview', 'accepted') },
        { stage: 'Interview', count: reached('interview', 'accepted') },
        { stage: 'Hired', count: reached('accepted') },
      ],
      totals: { jobs: jobs.length, applications: total },
    },
  });
});

export const adminAnalytics = asyncHandler(async (_req, res) => {
  const [users, jobs, applications, interviews, byRole, growth, aiByFeature, aiTotals] = await Promise.all([
    User.countDocuments(), Job.countDocuments(), Application.countDocuments(), Interview.countDocuments(),
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    User.aggregate([{ $group: { _id: monthKey, users: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    AiUsage.aggregate([{ $group: { _id: '$feature', calls: { $sum: 1 }, failures: { $sum: { $cond: ['$success', 0, 1] } }, fallbacks: { $sum: { $cond: ['$fallback', 1, 0] } }, avgLatencyMs: { $avg: '$latencyMs' } } }]),
    AiUsage.aggregate([{ $group: { _id: null, calls: { $sum: 1 }, failures: { $sum: { $cond: ['$success', 0, 1] } } } }]),
  ]);
  res.json({
    success: true,
    data: {
      totals: { users, jobs, applications, interviews },
      usersByRole: byRole.map((r) => ({ role: r._id, count: r.count })),
      userGrowth: growth.map((g) => ({ month: g._id, users: g.users })),
      aiUsage: { totals: aiTotals[0] ?? { calls: 0, failures: 0 }, byFeature: aiByFeature.map((a) => ({ feature: a._id, calls: a.calls, failures: a.failures, fallbacks: a.fallbacks, avgLatencyMs: Math.round(a.avgLatencyMs ?? 0) })) },
    },
  });
});

/* ---------- Admin management ---------- */
export const listUsers = asyncHandler(async (req, res) => {
  const { role, q, page = '1', limit = '20' } = req.query as Record<string, string>;
  const filter: Record<string, unknown> = {};
  if (role) filter.role = role;
  if (q) filter.$or = [{ name: new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') }, { email: new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') }];
  const p = Math.max(1, Number(page)); const l = Math.min(100, Number(limit));
  const [items, total] = await Promise.all([User.find(filter).sort({ createdAt: -1 }).skip((p - 1) * l).limit(l).lean(), User.countDocuments(filter)]);
  res.json({ success: true, data: { items, total, page: p, pages: Math.ceil(total / l) } });
});

export const setUserActive = asyncHandler(async (req, res) => {
  if (req.params.id === req.user!.id) throw ApiError.badRequest('You cannot change your own status');
  const u = await User.findByIdAndUpdate(oid(req.params.id), { isActive: !!req.body.isActive }, { new: true });
  if (!u) throw ApiError.notFound('User not found');
  res.json({ success: true, data: u });
});

export const deleteUser = asyncHandler(async (req, res) => {
  if (req.params.id === req.user!.id) throw ApiError.badRequest('You cannot delete yourself');
  const id = oid(req.params.id);
  const u = await User.findById(id);
  if (!u) throw ApiError.notFound('User not found');
  const cand = await Candidate.findOne({ userId: id });
  const rec = await Recruiter.findOne({ userId: id });
  if (cand) await Promise.all([Application.deleteMany({ candidateId: cand._id }), Interview.deleteMany({ candidateId: cand._id }), cand.deleteOne()]);
  if (rec) {
    const ids = (await Job.find({ recruiterId: rec._id }).select('_id')).map((j) => j._id as Types.ObjectId);
    await Promise.all([Application.deleteMany({ jobId: { $in: ids } }), Job.deleteMany({ recruiterId: rec._id }), rec.deleteOne()]);
  }
  await Promise.all([Notification.deleteMany({ userId: id }), u.deleteOne()]);
  res.json({ success: true, message: 'User and related data deleted' });
});

export const listRecruiters = asyncHandler(async (_req, res) => {
  res.json({ success: true, data: await Recruiter.find().populate('userId', 'name email isActive').lean() });
});

export const adminListJobs = asyncHandler(async (_req, res) => {
  res.json({ success: true, data: await Job.find().sort({ createdAt: -1 }).limit(200).populate('recruiterId', 'companyName').lean() });
});

export const adminSetJobStatus = asyncHandler(async (req, res) => {
  const job = await Job.findByIdAndUpdate(oid(req.params.id), { status: req.body.status === 'closed' ? 'closed' : 'open' }, { new: true });
  if (!job) throw ApiError.notFound('Job not found');
  res.json({ success: true, data: job });
});
