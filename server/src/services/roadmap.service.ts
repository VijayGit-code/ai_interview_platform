import { Types } from 'mongoose';
import { generateJson } from './ai.service';
import { skillsForRole } from '../utils/skills';

export interface RoadmapStage {
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  durationWeeks: number;
  topics: { name: string; description: string }[];
}

function fallbackRoadmap(role: string): RoadmapStage[] {
  const isFull = /full.?stack/i.test(role);
  const base = skillsForRole(role);
  const mk = (names: string[], level: RoadmapStage['level'], weeks: number): RoadmapStage => ({
    level,
    durationWeeks: weeks,
    topics: names.map((n) => ({ name: n, description: `Learn ${n} fundamentals and build a small project with it.` })),
  });
  if (isFull) {
    return [
      mk(['HTML', 'CSS', 'JavaScript', 'Git'], 'Beginner', 8),
      mk(['React', 'Node.js', 'Express', 'MongoDB', 'REST APIs'], 'Intermediate', 12),
      mk(['System Design', 'Microservices', 'Docker', 'Kubernetes', 'CI/CD'], 'Advanced', 12),
    ];
  }
  const third = Math.ceil(base.length / 3);
  return [
    mk(base.slice(0, third), 'Beginner', 6),
    mk(base.slice(third, third * 2), 'Intermediate', 10),
    mk([...base.slice(third * 2), 'System Design'], 'Advanced', 10),
  ];
}

export async function generateRoadmap(userId: string | Types.ObjectId, role: string): Promise<RoadmapStage[]> {
  const prompt = `Create a learning roadmap for becoming a "${role}".
Return ONLY JSON: {"stages":[{"level":"Beginner"|"Intermediate"|"Advanced","durationWeeks":number,"topics":[{"name":string,"description":string}]}]}
Exactly 3 stages in that order, 3-6 topics each, descriptions under 20 words.`;
  const res = await generateJson<{ stages: RoadmapStage[] }>(userId, 'roadmap', prompt, () => ({ stages: fallbackRoadmap(role) }));
  return Array.isArray(res.stages) && res.stages.length ? res.stages : fallbackRoadmap(role);
}
