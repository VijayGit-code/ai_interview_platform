import { Candidate, ICandidate } from '../models/Candidate';
import { Interview } from '../models/Interview';
import { extractSkills } from '../utils/skills';
import { generateJson } from './ai.service';

export interface RankedCandidate {
  candidateId: string;
  name: string;
  email: string;
  headline?: string;
  skills: string[];
  matchedSkills: string[];
  totalExperienceYears: number;
  atsScore: number;
  interviewScore: number;
  matchPercentage: number;
  breakdown: { skills: number; experience: number; ats: number; interview: number };
}

const WEIGHTS = { skills: 0.5, experience: 0.2, ats: 0.15, interview: 0.15 };

export function scoreCandidate(
  c: Pick<ICandidate, 'skills' | 'totalExperienceYears'> & { atsScore: number },
  requiredSkills: string[],
  minExperience: number,
  interviewScore: number,
) {
  const have = new Set(c.skills.map((s) => s.toLowerCase()));
  const matched = requiredSkills.filter((s) => have.has(s));
  const skills = requiredSkills.length ? (matched.length / requiredSkills.length) * 100 : 50;
  const experience = minExperience > 0 ? Math.min(100, (c.totalExperienceYears / minExperience) * 100) : Math.min(100, 40 + c.totalExperienceYears * 10);
  const pct = Math.round(skills * WEIGHTS.skills + experience * WEIGHTS.experience + c.atsScore * WEIGHTS.ats + interviewScore * WEIGHTS.interview);
  return { matched, pct, breakdown: { skills: Math.round(skills), experience: Math.round(experience), ats: c.atsScore, interview: interviewScore } };
}

/** Parse a free-text recruiter query ("Java Developer with Spring Boot and AWS, 3+ years") into criteria. */
export async function parseQuery(userId: string, query: string): Promise<{ skills: string[]; minExperience: number }> {
  const heuristic = () => ({
    skills: extractSkills(query),
    minExperience: Number(query.match(/(\d{1,2})\+?\s*(?:years|yrs)/i)?.[1] ?? 0),
  });
  const prompt = `Extract hiring criteria from: "${query}". Return ONLY JSON {"skills":string[] (lowercase),"minExperience":number}`;
  const res = await generateJson<{ skills: string[]; minExperience: number }>(userId, 'ranking', prompt, heuristic);
  const skills = Array.from(new Set([...(res.skills ?? []).map((s) => String(s).toLowerCase()), ...heuristic().skills]));
  return { skills, minExperience: Number(res.minExperience) || heuristic().minExperience };
}

export async function rankCandidates(userId: string, query: string, limit = 25): Promise<{ criteria: { skills: string[]; minExperience: number }; results: RankedCandidate[] }> {
  const criteria = await parseQuery(userId, query);
  const filter = criteria.skills.length ? { skills: { $in: criteria.skills } } : {};
  const candidates = await Candidate.find(filter).populate<{ userId: { name: string; email: string } }>('userId', 'name email').limit(300).lean();

  const ids = candidates.map((c) => c._id);
  const agg = await Interview.aggregate([
    { $match: { candidateId: { $in: ids }, status: 'completed' } },
    { $group: { _id: '$candidateId', avg: { $avg: '$score' } } },
  ]);
  const interviewMap = new Map(agg.map((a) => [String(a._id), Math.round(a.avg)]));

  const results = candidates
    .map((c) => {
      const ats = c.resume?.atsScore ?? 0;
      const interview = interviewMap.get(String(c._id)) ?? 0;
      const s = scoreCandidate({ skills: c.skills, totalExperienceYears: c.totalExperienceYears, atsScore: ats }, criteria.skills, criteria.minExperience, interview);
      return {
        candidateId: String(c._id),
        name: c.userId?.name ?? 'Unknown',
        email: c.userId?.email ?? '',
        headline: c.headline,
        skills: c.skills,
        matchedSkills: s.matched,
        totalExperienceYears: c.totalExperienceYears,
        atsScore: ats,
        interviewScore: interview,
        matchPercentage: s.pct,
        breakdown: s.breakdown,
      } satisfies RankedCandidate;
    })
    .sort((a, b) => b.matchPercentage - a.matchPercentage)
    .slice(0, limit);
  return { criteria, results };
}
