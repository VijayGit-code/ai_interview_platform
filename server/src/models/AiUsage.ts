import { Schema, model, Document, Types } from 'mongoose';

export interface IAiUsage extends Document {
  userId: Types.ObjectId;
  feature: 'resume' | 'roadmap' | 'interview_questions' | 'interview_feedback' | 'ranking';
  success: boolean;
  latencyMs: number;
  fallback: boolean;
}

const aiUsageSchema = new Schema<IAiUsage>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    feature: { type: String, required: true, index: true },
    success: { type: Boolean, default: true },
    latencyMs: Number,
    fallback: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const AiUsage = model<IAiUsage>('AiUsage', aiUsageSchema);
