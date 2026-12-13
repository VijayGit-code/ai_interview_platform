import { Types } from 'mongoose';
import { generateJson } from './ai.service';

export type QType = 'technical' | 'behavioral' | 'hr';
export interface GeneratedQuestion { text: string; type: QType }
export interface Evaluation { score: number; feedback: string }

const HR = ['Tell me about yourself.', 'Why do you want to join our company?', 'Where do you see yourself in five years?', 'What are your salary expectations?'];
const BEHAVIORAL = [
  'Describe a time you resolved a conflict within your team.',
  'Tell me about a project that failed and what you learned.',
  'Give an example of when you had to meet a tight deadline.',
  'Describe a time you received critical feedback.',
];

export async function generateQuestions(
  userId: string | Types.ObjectId,
  opts: { role: string; skills: string[]; types: QType[]; count: number },
): Promise<GeneratedQuestion[]> {
  const fallback = (): { questions: GeneratedQuestion[] } => {
    const pool: GeneratedQuestion[] = [];
    if (opts.types.includes('technical')) {
      for (const s of opts.skills.slice(0, 6)) pool.push({ type: 'technical', text: `Explain core concepts of ${s} and describe a real problem you solved with it.` });
      pool.push({ type: 'technical', text: `How would you design a scalable system for a ${opts.role}-level project?` });
    }
    if (opts.types.includes('behavioral')) BEHAVIORAL.forEach((t) => pool.push({ type: 'behavioral', text: t }));
    if (opts.types.includes('hr')) HR.forEach((t) => pool.push({ type: 'hr', text: t }));
    return { questions: pool };
  };
  const prompt = `Generate ${opts.count} mock interview questions for a "${opts.role}" candidate with skills: ${opts.skills.join(', ') || 'n/a'}.
Allowed types: ${opts.types.join(', ')} (mix them). Return ONLY JSON: {"questions":[{"text":string,"type":"technical"|"behavioral"|"hr"}]}`;
  const res = await generateJson<{ questions: GeneratedQuestion[] }>(userId, 'interview_questions', prompt, fallback);
  const valid = (res.questions ?? []).filter((q) => q?.text && ['technical', 'behavioral', 'hr'].includes(q.type));
  return (valid.length ? valid : fallback().questions).slice(0, opts.count);
}

export async function evaluateAnswer(userId: string | Types.ObjectId, question: string, answer: string, role: string): Promise<Evaluation> {
  const fallback = (): Evaluation => {
    const words = answer.trim().split(/\s+/).filter(Boolean).length;
    const score = Math.min(10, Math.max(1, Math.round(words / 12)));
    return {
      score,
      feedback: words < 30
        ? 'Answer is brief. Add concrete examples, the situation, your actions and measurable results.'
        : 'Good depth. Structure it with STAR (Situation, Task, Action, Result) and quantify the impact.',
    };
  };
  if (!answer.trim()) return { score: 0, feedback: 'No answer provided.' };
  const prompt = `You are an interviewer for a "${role}" position. Question: "${question}"\nCandidate answer: "${answer.slice(0, 4000)}"
Return ONLY JSON: {"score":number(0-10),"feedback":string(max 50 words, constructive)}`;
  const res = await generateJson<Evaluation>(userId, 'interview_feedback', prompt, fallback);
  return { score: Math.max(0, Math.min(10, Number(res.score) || 0)), feedback: String(res.feedback ?? '') };
}
