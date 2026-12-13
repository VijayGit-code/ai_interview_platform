import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import { env } from '../config/env';
import { ApiError } from '../utils/ApiError';

const dir = path.resolve(env.UPLOAD_DIR, 'resumes');
fs.mkdirSync(dir, { recursive: true });

export const uploadResume = multer({
  storage: multer.diskStorage({
    destination: dir,
    filename: (_req, _file, cb) => cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.pdf`),
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) =>
    file.mimetype === 'application/pdf' ? cb(null, true) : cb(ApiError.badRequest('Only PDF files are allowed')),
}).single('resume');
