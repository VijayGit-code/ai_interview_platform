import fs from 'fs/promises';
import pdf from 'pdf-parse';
import { Types } from 'mongoose';
import { generateJson } from './ai.service';
import { extractSkills, ROLE_SKILLS } from '../utils/skills';

export interface ResumeAnalysis {
  name: string;
  skills: string[];
  education: { institution: string; degree: string; year?: string }[];
  experience: { company: string; title: string; years: number; description?: string }[];
  totalExperienceYears: number;
  atsScore: number;
  missingSkills: string[];
  suggestions: string[];
  breakdown: { keywords: number; formatting: number; experience: number; education: number };
}

export async function extractPdfText(filePath: string): Promise<string> {
  const buf = await fs.readFile(filePath);
  const { text } = await pdf(buf);
  return text.replace(/\r/g, '').trim();
}

/** Deterministic analysis used as AI fallback and as a sanity baseline. */
function heuristicAnalysis(text: string, targetRole?: string): ResumeAnalysis {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const name = lines[0]?.length <= 60 ? lines[0] : 'Unknown';
  const skills = extractSkills(text);
  const lower = text.toLowerCase();

  const education: ResumeAnalysis['education'] = [];
  for (const l of lines) {
    if (/(b\.?tech|b\.?e\.?|b\.?sc|m\.?tech|m\.?sc|mba|bachelor|master|ph\.?d)/i.test(l) && education.length < 3) {
      education.push({ institution: l, degree: l.match(/(bachelor|master|ph\.?d|b\.?tech|m\.?tech|b\.?sc|m\.?sc|mba|b\.?e)/i)?.[0] ?? '', year: l.match(/(19|20)\d{2}/)?.[0] });
    }
  }
  const yearsMatch = [...lower.matchAll(/(\d{1,2})\+?\s*(?:years|yrs)/g)].map((m) => Number(m[1]));
  const totalExperienceYears = yearsMatch.length ? Math.max(...yearsMatch) : 0;

  const roleSkills = targetRole ? ROLE_SKILLS[targetRole.toLowerCase()] ?? ROLE_SKILLS['full stack developer'] : ROLE_SKILLS['full stack developer'];
  const missingSkills = roleSkills.filter((s) => !skills.includes(s));

  const keywords = Math.min(100, Math.round((skills.length / 12) * 100));
  const sections = ['experience', 'education', 'skills', 'projects'].filter((s) => lower.includes(s)).length;
  const formatting = Math.round((sections / 4) * 100);
  const experience = Math.min(100, 30 + totalExperienceYears * 15 + (/\d+%|\$\d+|increased|reduced|improved/.test(lower) ? 20 : 0));
  const eduScore = education.length ? 100 : 40;
  const atsScore = Math.round(keywords * 0.4 + formatting * 0.2 + experience * 0.25 + eduScore * 0.15);

  const suggestions: string[] = [];
  if (missingSkills.length) suggestions.push(`Add relevant skills you have: ${missingSkills.slice(0, 4).join(', ')}.`);
  if (!/\d+%|\$\d+/.test(lower)) suggestions.push('Quantify achievements with metrics (e.g. "reduced load time by 35%").');
  if (sections < 4) suggestions.push('Use clear section headings: Experience, Education, Skills, Projects.');
  if (text.length < 1500) suggestions.push('Resume looks short; expand on impact and responsibilities.');
  if (!suggestions.length) suggestions.push('Strong resume. Tailor keywords to each job description.');

  return { name, skills, education, experience: [], totalExperienceYears, atsScore, missingSkills, suggestions, breakdown: { keywords, formatting, experience, education: eduScore } };
}

export async function analyzeResume(userId: string | Types.ObjectId, text: string, targetRole?: string): Promise<ResumeAnalysis> {
  const base = heuristicAnalysis(text, targetRole);
  const prompt = `You are an ATS resume analyzer. Analyze the resume below${targetRole ? ` for the target role "${targetRole}"` : ''}.
Return ONLY JSON with this exact shape:
{"name":string,"skills":string[],"education":[{"institution":string,"degree":string,"year":string}],
"experience":[{"company":string,"title":string,"years":number,"description":string}],"totalExperienceYears":number,
"atsScore":number(0-100),"missingSkills":string[],"suggestions":string[],
"breakdown":{"keywords":number,"formatting":number,"experience":number,"education":number}}
Resume:
"""${text.slice(0, 12000)}"""`;
  const ai = await generateJson<ResumeAnalysis>(userId, 'resume', prompt, () => base);
  // Defensive normalisation of model output.
  return {
    ...base,
    ...ai,
    skills: Array.isArray(ai.skills) ? ai.skills.map((s) => String(s).toLowerCase()) : base.skills,
    atsScore: Math.max(0, Math.min(100, Math.round(Number(ai.atsScore) || base.atsScore))),
    missingSkills: Array.isArray(ai.missingSkills) ? ai.missingSkills : base.missingSkills,
    suggestions: Array.isArray(ai.suggestions) ? ai.suggestions : base.suggestions,
    breakdown: ai.breakdown ?? base.breakdown,
  };
}
