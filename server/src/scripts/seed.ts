/* Seeds demo data:  npm run seed  — creates admin, recruiter, candidates, jobs. Password for all: Passw0rd123 */
import mongoose from 'mongoose';
import { connectDB } from '../config/db';
import { User } from '../models/User';
import { Candidate } from '../models/Candidate';
import { Recruiter } from '../models/Recruiter';
import { Job } from '../models/Job';

async function seed() {
  await connectDB();
  await Promise.all([User.deleteMany({}), Candidate.deleteMany({}), Recruiter.deleteMany({}), Job.deleteMany({})]);
  const pw = 'Passw0rd123';

  await User.create({ name: 'Admin', email: 'admin@talentai.dev', password: pw, role: 'admin', isVerified: true });
  const ru = await User.create({ name: 'Rita Recruiter', email: 'recruiter@talentai.dev', password: pw, role: 'recruiter', isVerified: true });
  const rec = await Recruiter.create({ userId: ru._id, companyName: 'Nimbus Labs', industry: 'SaaS', companySize: '51-200' });

  const people: [string, string[], number][] = [
    ['Aarav Sharma', ['java', 'spring boot', 'aws', 'docker', 'sql'], 5],
    ['Meera Iyer', ['react', 'typescript', 'node.js', 'mongodb', 'tailwind'], 3],
    ['Liam Chen', ['python', 'machine learning', 'tensorflow', 'sql'], 4],
    ['Sofia Rossi', ['java', 'microservices', 'kubernetes', 'aws'], 7],
  ];
  for (const [i, [name, skills, years]] of people.entries()) {
    const u = await User.create({ name, email: i === 0 ? 'candidate@talentai.dev' : `cand${i}@talentai.dev`, password: pw, role: 'candidate', isVerified: true });
    await Candidate.create({
      userId: u._id, headline: `${skills[0]} specialist`, location: 'Remote', summary: `${years} years building products.`, skills,
      education: [{ institution: 'State University', degree: 'B.Tech CS', year: '2018' }],
      experience: [{ company: 'Acme', title: 'Software Engineer', years }], totalExperienceYears: years,
      resume: { url: '', originalName: 'resume.pdf', uploadedAt: new Date(), atsScore: 60 + i * 8, missingSkills: [], suggestions: [] },
    });
  }

  await Job.create([
    { recruiterId: rec._id, title: 'Senior Java Developer', description: 'Build scalable Spring Boot microservices on AWS for our platform.', salary: { min: 90000, max: 140000, currency: 'USD' }, skills: ['java', 'spring boot', 'aws'], location: 'Remote', experienceMin: 4, experienceMax: 8 },
    { recruiterId: rec._id, title: 'Full Stack Engineer', description: 'Own features end-to-end with React, Node.js and MongoDB.', salary: { min: 70000, max: 110000, currency: 'USD' }, skills: ['react', 'node.js', 'mongodb', 'typescript'], location: 'Bengaluru', experienceMin: 2, experienceMax: 5 },
  ]);
  // eslint-disable-next-line no-console
  console.log('Seeded. Logins: admin@/recruiter@/candidate@talentai.dev — Passw0rd123');
  await mongoose.disconnect();
}
seed().catch((e) => { console.error(e); process.exit(1); });
