import { Schema, model, Document } from 'mongoose';
import bcrypt from 'bcryptjs';
import { Role } from '../utils/jwt';

export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  role: Role;
  isVerified: boolean;
  isActive: boolean;
  verifyTokenHash?: string;
  resetTokenHash?: string;
  resetTokenExpires?: Date;
  refreshTokens: { jti: string; expiresAt: Date }[];
  comparePassword(candidate: string): Promise<boolean>;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 8, select: false },
    role: { type: String, enum: ['candidate', 'recruiter', 'admin'], default: 'candidate', index: true },
    isVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    verifyTokenHash: { type: String, select: false },
    resetTokenHash: { type: String, select: false },
    resetTokenExpires: { type: Date, select: false },
    refreshTokens: { type: [{ jti: String, expiresAt: Date, _id: false }], select: false, default: [] },
  },
  { timestamps: true },
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = function (candidate: string) {
  return bcrypt.compare(candidate, this.password);
};

export const User = model<IUser>('User', userSchema);
