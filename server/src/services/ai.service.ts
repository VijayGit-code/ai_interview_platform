import { GoogleGenerativeAI } from '@google/generative-ai';
import { Types } from 'mongoose';
import { env } from '../config/env';
import { logger } from '../utils/logger';
import { AiUsage, IAiUsage } from '../models/AiUsage';

const client = env.GEMINI_API_KEY ? new GoogleGenerativeAI(env.GEMINI_API_KEY) : null;

/**
 * Calls Gemini and parses a JSON response. If no key is configured or the call fails,
 * the provided deterministic `fallback` is used so the app stays fully usable offline/in demos.
 * Every call is recorded in AiUsage for the admin "Monitor AI usage" view.
 */
export async function generateJson<T>(
  userId: string | Types.ObjectId | undefined,
  feature: IAiUsage['feature'],
  prompt: string,
  fallback: () => T,
): Promise<T> {
  const started = Date.now();
  const record = (success: boolean, usedFallback: boolean) =>
    AiUsage.create({ userId, feature, success, fallback: usedFallback, latencyMs: Date.now() - started }).catch(() => undefined);

  if (!client) {
    await record(true, true);
    return fallback();
  }
  try {
    const model = client.getGenerativeModel({
      model: env.GEMINI_MODEL,
      generationConfig: { responseMimeType: 'application/json', temperature: 0.4 },
    });
    const result = await model.generateContent(prompt);
    const parsed = JSON.parse(result.response.text()) as T;
    await record(true, false);
    return parsed;
  } catch (err) {
    logger.warn(`Gemini ${feature} failed, using fallback: ${(err as Error).message}`);
    await record(false, true);
    return fallback();
  }
}
