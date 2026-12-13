import { Schema, model, Document, Types } from 'mongoose';

export interface IJob extends Document {
  recruiterId: Types.ObjectId;
  title: string;
  description: string;
  salary: { min: number; max: number; currency: string };
  skills: string[];
  location: string;
  jobType: 'full-time' | 'part-time' | 'contract' | 'internship' | 'remote';
  experienceMin: number;
  experienceMax: number;
  status: 'open' | 'closed';
}

const jobSchema = new Schema<IJob>(
  {
    recruiterId: { type: Schema.Types.ObjectId, ref: 'Recruiter', required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    salary: { min: Number, max: Number, currency: { type: String, default: 'USD' } },
    skills: { type: [String], default: [], index: true },
    location: { type: String, required: true },
    jobType: { type: String, enum: ['full-time', 'part-time', 'contract', 'internship', 'remote'], default: 'full-time' },
    experienceMin: { type: Number, default: 0 },
    experienceMax: { type: Number, default: 0 },
    status: { type: String, enum: ['open', 'closed'], default: 'open', index: true },
  },
  { timestamps: true },
);

jobSchema.index({ title: 'text', description: 'text', skills: 'text' });

export const Job = model<IJob>('Job', jobSchema);
