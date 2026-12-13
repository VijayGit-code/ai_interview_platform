import { Interview } from '../models/Interview';
import { Candidate } from '../models/Candidate';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiError } from '../utils/ApiError';
import { candidateOf, oid } from '../utils/profiles';
import { evaluateAnswer, generateQuestions } from '../services/interview.service';
import { generateJson } from '../services/ai.service';

export const startInterview = asyncHandler(async (req, res) => {
  const c = await candidateOf(req.user!.id);
  const { role, types, count } = req.body;
  const questions = await generateQuestions(req.user!.id, { role, skills: c.skills, types, count });
  const interview = await Interview.create({ candidateId: c._id, targetRole: role, types, questions: questions.map((q) => ({ text: q.text, type: q.type })) });
  res.status(201).json({ success: true, data: interview });
});

export const submitAnswer = asyncHandler(async (req, res) => {
  const c = await candidateOf(req.user!.id);
  const interview = await Interview.findOne({ _id: oid(req.params.id), candidateId: c._id });
  if (!interview) throw ApiError.notFound('Interview not found');
  if (interview.status === 'completed') throw ApiError.badRequest('Interview already completed');
  const q = interview.questions[req.body.questionIndex];
  if (!q) throw ApiError.badRequest('Invalid question index');

  const ev = await evaluateAnswer(req.user!.id, q.text, req.body.answer, interview.targetRole);
  q.answer = req.body.answer;
  q.score = ev.score;
  q.feedback = ev.feedback;
  q.timeSpentSec = req.body.timeSpentSec;
  await interview.save();
  res.json({ success: true, data: { score: ev.score, feedback: ev.feedback } });
});

export const completeInterview = asyncHandler(async (req, res) => {
  const c = await candidateOf(req.user!.id);
  const interview = await Interview.findOne({ _id: oid(req.params.id), candidateId: c._id });
  if (!interview) throw ApiError.notFound('Interview not found');

  const total = interview.questions.length;
  const sum = interview.questions.reduce((s, q) => s + (q.score ?? 0), 0);
  interview.score = total ? Math.round((sum / (total * 10)) * 100) : 0; // unanswered questions count as 0
  const weak = interview.questions.filter((q) => (q.score ?? 0) < 6).map((q) => q.type);

  const summary = await generateJson<{ feedback: string }>(
    req.user!.id,
    'interview_feedback',
    `Summarize this mock interview for a "${interview.targetRole}" candidate in under 80 words with 2 concrete improvement tips. Scores out of 10: ${JSON.stringify(interview.questions.map((q) => ({ type: q.type, score: q.score ?? 0 })))}. Return ONLY JSON {"feedback":string}`,
    () => ({
      feedback: `You scored ${interview.score}%. ${weak.length ? `Focus on improving your ${[...new Set(weak)].join(' and ')} answers: use concrete examples and the STAR method.` : 'Excellent performance across all question types.'}`,
    }),
  );
  interview.feedback = summary.feedback;
  interview.status = 'completed';
  interview.completedAt = new Date();
  await interview.save();
  res.json({ success: true, data: interview });
});

export const listInterviews = asyncHandler(async (req, res) => {
  const c = await candidateOf(req.user!.id);
  res.json({ success: true, data: await Interview.find({ candidateId: c._id }).sort({ createdAt: -1 }).select('-questions.answer').lean() });
});

export const getInterview = asyncHandler(async (req, res) => {
  const c = await Candidate.findOne({ userId: req.user!.id });
  const i = c && (await Interview.findOne({ _id: oid(req.params.id), candidateId: c._id }));
  if (!i) throw ApiError.notFound('Interview not found');
  res.json({ success: true, data: i });
});
