import { Schema, model, Document, Types } from 'mongoose';

export interface ICandidate extends Document {
  userId: Types.ObjectId;
  headline?: string;
  phone?: string;
  location?: string;
  summary?: string;
  skills: string[];
  education: { institution: string; degree: string; year?: string }[];
  experience: { company: string; title: string; years: number; description?: string }[];
  totalExperienceYears: number;
  resume?: {
    url: string;
    originalName: string;
    uploadedAt: Date;
    atsScore: number;
    missingSkills: string[];
    suggestions: string[];
    extractedName?: string;
  };
  roadmaps: { role: string; stages: unknown; createdAt: Date }[];
  savedJobs: Types.ObjectId[];
  profileCompletion: number;
}

const candidateSchema = new Schema<ICandidate>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    headline: String,
    phone: String,
    location: String,
    summary: String,
    skills: { type: [String], default: [], index: true },
    education: [{ institution: String, degree: String, year: String, _id: false }],
    experience: [{ company: String, title: String, years: Number, description: String, _id: false }],
    totalExperienceYears: { type: Number, default: 0 },
    resume: {
      url: String,
      originalName: String,
      uploadedAt: Date,
      atsScore: { type: Number, default: 0 },
      missingSkills: [String],
      suggestions: [String],
      extractedName: String,
    },
    roadmaps: [{ role: String, stages: Schema.Types.Mixed, createdAt: { type: Date, default: Date.now }, _id: false }],
    savedJobs: [{ type: Schema.Types.ObjectId, ref: 'Job' }],
    profileCompletion: { type: Number, default: 0 },
  },
  { timestamps: true },
);

candidateSchema.pre('save', function (next) {
  const checks = [
    !!this.headline,
    !!this.phone,
    !!this.location,
    !!this.summary,
    this.skills.length > 0,
    this.education.length > 0,
    this.experience.length > 0,
    !!this.resume?.url,
  ];
  this.profileCompletion = Math.round((checks.filter(Boolean).length / checks.length) * 100);
  next();
});

export const Candidate = model<ICandidate>('Candidate', candidateSchema);
