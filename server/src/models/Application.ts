import { Schema, model, Document, Types } from 'mongoose';

export const APPLICATION_STATUSES = ['applied', 'reviewing', 'shortlisted', 'interview', 'accepted', 'rejected'] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export interface IApplication extends Document {
  candidateId: Types.ObjectId;
  jobId: Types.ObjectId;
  status: ApplicationStatus;
  coverLetter?: string;
  matchScore: number;
  interviewSchedule?: { at: Date; link?: string; notes?: string };
  createdAt: Date;
  updatedAt: Date;
}

const applicationSchema = new Schema<IApplication>(
  {
    candidateId: { type: Schema.Types.ObjectId, ref: 'Candidate', required: true, index: true },
    jobId: { type: Schema.Types.ObjectId, ref: 'Job', required: true, index: true },
    status: { type: String, enum: APPLICATION_STATUSES, default: 'applied', index: true },
    coverLetter: String,
    matchScore: { type: Number, default: 0 },
    interviewSchedule: { at: Date, link: String, notes: String },
  },
  { timestamps: true },
);

applicationSchema.index({ candidateId: 1, jobId: 1 }, { unique: true });

export const Application = model<IApplication>('Application', applicationSchema);
