import { Schema, model, Document, Types } from 'mongoose';

export interface INotification extends Document {
  userId: Types.ObjectId;
  type: 'job_match' | 'interview_scheduled' | 'application_accepted' | 'application_rejected' | 'system';
  title: string;
  message: string;
  read: boolean;
  link?: string;
}

const notificationSchema = new Schema<INotification>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: {
      type: String,
      enum: ['job_match', 'interview_scheduled', 'application_accepted', 'application_rejected', 'system'],
      default: 'system',
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    read: { type: Boolean, default: false },
    link: String,
  },
  { timestamps: true },
);

export const Notification = model<INotification>('Notification', notificationSchema);
