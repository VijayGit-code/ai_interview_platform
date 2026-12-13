import { Schema, model, Document, Types } from 'mongoose';

export interface IInterview extends Document {
  candidateId: Types.ObjectId;
  targetRole: string;
  types: string[];
  questions: {
    text: string;
    type: 'technical' | 'behavioral' | 'hr';
    answer?: string;
    score?: number;
    feedback?: string;
    timeSpentSec?: number;
  }[];
  score: number;
  feedback: string;
  status: 'in-progress' | 'completed';
  completedAt?: Date;
}

const interviewSchema = new Schema<IInterview>(
  {
    candidateId: { type: Schema.Types.ObjectId, ref: 'Candidate', required: true, index: true },
    targetRole: { type: String, required: true },
    types: [String],
    questions: [
      {
        text: String,
        type: { type: String, enum: ['technical', 'behavioral', 'hr'] },
        answer: String,
        score: Number,
        feedback: String,
        timeSpentSec: Number,
      },
    ],
    score: { type: Number, default: 0 },
    feedback: { type: String, default: '' },
    status: { type: String, enum: ['in-progress', 'completed'], default: 'in-progress' },
    completedAt: Date,
  },
  { timestamps: true },
);

export const Interview = model<IInterview>('Interview', interviewSchema);
