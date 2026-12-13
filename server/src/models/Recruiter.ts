import { Schema, model, Document, Types } from 'mongoose';

export interface IRecruiter extends Document {
  userId: Types.ObjectId;
  companyName: string;
  industry?: string;
  companySize?: string;
  website?: string;
  description?: string;
}

const recruiterSchema = new Schema<IRecruiter>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    companyName: { type: String, required: true },
    industry: String,
    companySize: { type: String, enum: ['1-10', '11-50', '51-200', '201-1000', '1000+'] },
    website: String,
    description: String,
  },
  { timestamps: true },
);

export const Recruiter = model<IRecruiter>('Recruiter', recruiterSchema);
