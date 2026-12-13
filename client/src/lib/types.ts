export type Role = 'candidate' | 'recruiter' | 'admin';

export interface User { id: string; name: string; email: string; role: Role; isVerified: boolean }

export interface Job {
  _id: string;
  title: string;
  description: string;
  salary?: { min: number; max: number; currency: string };
  skills: string[];
  location: string;
  jobType: string;
  experienceMin: number;
  experienceMax: number;
  status: 'open' | 'closed';
  createdAt: string;
  applicants?: number;
  recruiterId?: { _id: string; companyName: string; industry?: string };
}

export type ApplicationStatus = 'applied' | 'reviewing' | 'shortlisted' | 'interview' | 'accepted' | 'rejected';

export interface Application {
  _id: string;
  status: ApplicationStatus;
  matchScore: number;
  createdAt: string;
  coverLetter?: string;
  interviewSchedule?: { at: string; link?: string; notes?: string };
  jobId?: Job;
  candidateId?: {
    _id: string; skills: string[]; headline?: string; totalExperienceYears: number;
    resume?: { atsScore: number }; userId?: { name: string; email: string };
  };
}

export interface Notification {
  _id: string; type: string; title: string; message: string; read: boolean; link?: string; createdAt: string;
}

export interface ResumeAnalysis {
  name: string; skills: string[]; atsScore: number; missingSkills: string[]; suggestions: string[];
  education: { institution: string; degree: string; year?: string }[];
  experience: { company: string; title: string; years: number }[];
  totalExperienceYears: number;
  breakdown: { keywords: number; formatting: number; experience: number; education: number };
}

export interface RoadmapStage {
  level: 'Beginner' | 'Intermediate' | 'Advanced'; durationWeeks: number; topics: { name: string; description: string }[];
}

export interface InterviewQuestion {
  text: string; type: 'technical' | 'behavioral' | 'hr'; answer?: string; score?: number; feedback?: string;
}
export interface Interview {
  _id: string; targetRole: string; questions: InterviewQuestion[]; score: number; feedback: string;
  status: 'in-progress' | 'completed'; createdAt: string;
}

export interface RankedCandidate {
  candidateId: string; name: string; email: string; headline?: string; skills: string[]; matchedSkills: string[];
  totalExperienceYears: number; atsScore: number; interviewScore: number; matchPercentage: number;
  breakdown: { skills: number; experience: number; ats: number; interview: number };
}
