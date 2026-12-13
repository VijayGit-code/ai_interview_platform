export const SKILL_BANK = [
  'javascript', 'typescript', 'react', 'node.js', 'express', 'mongodb', 'sql', 'postgresql', 'mysql', 'redis',
  'html', 'css', 'tailwind', 'redux', 'next.js', 'graphql', 'rest', 'docker', 'kubernetes', 'aws', 'azure', 'gcp',
  'java', 'spring boot', 'python', 'django', 'flask', 'fastapi', 'c++', 'c#', '.net', 'go', 'rust', 'git',
  'ci/cd', 'jenkins', 'linux', 'microservices', 'system design', 'machine learning', 'tensorflow', 'pytorch',
  'data structures', 'algorithms', 'agile', 'jest', 'socket.io', 'kafka', 'terraform', 'figma', 'communication',
];

export const ROLE_SKILLS: Record<string, string[]> = {
  'full stack developer': ['javascript', 'typescript', 'react', 'node.js', 'express', 'mongodb', 'docker', 'aws', 'git', 'rest'],
  'frontend developer': ['html', 'css', 'javascript', 'typescript', 'react', 'tailwind', 'redux', 'jest', 'git'],
  'backend developer': ['node.js', 'express', 'sql', 'mongodb', 'redis', 'docker', 'rest', 'microservices', 'git'],
  'java developer': ['java', 'spring boot', 'sql', 'microservices', 'docker', 'aws', 'git', 'rest'],
  'data scientist': ['python', 'sql', 'machine learning', 'tensorflow', 'pytorch', 'algorithms', 'git'],
  'devops engineer': ['linux', 'docker', 'kubernetes', 'aws', 'terraform', 'ci/cd', 'jenkins', 'git'],
};

export function extractSkills(text: string): string[] {
  const lower = text.toLowerCase();
  return SKILL_BANK.filter((s) => {
    const esc = s.replace(/[.+*?^${}()|[\]\\/]/g, '\\$&');
    return new RegExp(`(^|[^a-z0-9])${esc}([^a-z0-9]|$)`, 'i').test(lower);
  });
}

export const skillsForRole = (role: string): string[] => {
  const key = role.trim().toLowerCase();
  return ROLE_SKILLS[key] ?? extractSkills(role).concat(ROLE_SKILLS['full stack developer']).slice(0, 10);
};
