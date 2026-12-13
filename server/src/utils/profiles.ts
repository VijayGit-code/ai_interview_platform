import { Types } from 'mongoose';
import { Candidate } from '../models/Candidate';
import { Recruiter } from '../models/Recruiter';
import { ApiError } from '../utils/ApiError';

export async function candidateOf(userId: string) {
  const c = await Candidate.findOne({ userId });
  if (!c) throw ApiError.notFound('Candidate profile not found');
  return c;
}

export async function recruiterOf(userId: string) {
  const r = await Recruiter.findOne({ userId });
  if (!r) throw ApiError.notFound('Recruiter profile not found');
  return r;
}

export const oid = (id: string) => {
  if (!Types.ObjectId.isValid(id)) throw ApiError.badRequest('Invalid id');
  return new Types.ObjectId(id);
};
