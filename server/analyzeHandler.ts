import {
  AnalyzeServiceError,
  analyzeMessageWithGemini,
  type AllowedImageMime,
  type ImagePayload,
  type OutputLanguage,
} from './gemini.ts';
import { combineScores, evaluateRuleChecks } from './rules.ts';

export const MAX_MESSAGE_LENGTH = 10_000;
// 3 MB binary stays safely under Vercel's 4.5 MB serverless request body limit after base64 encoding.
export const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
export const MAX_REQUEST_BODY_BYTES = 4_300_000;

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 15;
const MAX_TRACKED_IPS = 5_000;

const ALLOWED_MIME_TYPES = new Set<AllowedImageMime>(['image/png', 'image/jpeg', 'image/webp']);

// In-memory sliding window limiter (per serverless instance / dev process).
const ipRequestLog = new Map<string, number[]>();

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

export function checkRateLimit(clientIp: string): RateLimitResult {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;

  // Periodically prune stale IP entries to keep memory bounded.
  if (ipRequestLog.size > MAX_TRACKED_IPS) {
    for (const [ip, timestamps] of ipRequestLog) {
      const fresh = timestamps.filter((ts) => ts > windowStart);
      if (fresh.length === 0) {
        ipRequestLog.delete(ip);
      } else {
        ipRequestLog.set(ip, fresh);
      }
    }
  }

  const key = clientIp.trim() || 'unknown';
  const recent = (ipRequestLog.get(key) ?? []).filter((ts) => ts > windowStart);

  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    const oldestInWindow = recent[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldestInWindow + RATE_LIMIT_WINDOW_MS - now) / 1000)
    );
    ipRequestLog.set(key, recent);
    return { allowed: false, retryAfterSeconds };
  }

  recent.push(now);
  ipRequestLog.set(key, recent);
  return { allowed: true, retryAfterSeconds: 0 };
}

function matchesMagicBytes(buffer: Buffer, mimeType: AllowedImageMime): boolean {
  if (buffer.length < 12) return false;
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

function validateImageInput(
  rawImage: unknown
): ImagePayload | { error: string; status: number } | undefined {
  if (rawImage === undefined || rawImage === null) {
    return undefined;
  }
  if (typeof rawImage !== 'object' || Array.isArray(rawImage)) {
    return { status: 400, error: 'Invalid screenshot attachment format.' };
  }

  const record = rawImage as { mimeType?: unknown; dataBase64?: unknown };
  if (
    typeof record.mimeType !== 'string' ||
    !ALLOWED_MIME_TYPES.has(record.mimeType as AllowedImageMime)
  ) {
    return {
      status: 400,
      error: 'Unsupported image type. Please upload a PNG, JPG, or WebP screenshot.',
    };
  }
  if (typeof record.dataBase64 !== 'string' || record.dataBase64.trim().length === 0) {
    return { status: 400, error: 'Screenshot data is missing or empty.' };
  }

  const cleanedBase64 = record.dataBase64
    .trim()
    .replace(/^data:image\/(?:png|jpeg|webp);base64,/i, '')
    .replace(/\s+/g, '');

  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(cleanedBase64)) {
    return { status: 400, error: 'Screenshot encoding is invalid.' };
  }

  const estimatedBytes = Math.floor((cleanedBase64.length * 3) / 4);
  if (estimatedBytes > MAX_IMAGE_BYTES) {
    return { status: 413, error: 'Screenshot is too large (maximum 3 MB).' };
  }

  const buffer = Buffer.from(cleanedBase64, 'base64');
  if (buffer.length > MAX_IMAGE_BYTES) {
    return { status: 413, error: 'Screenshot is too large (maximum 3 MB).' };
  }

  const mimeType = record.mimeType as AllowedImageMime;
  if (!matchesMagicBytes(buffer, mimeType)) {
    return {
      status: 400,
      error: 'The uploaded file does not appear to be a valid PNG, JPG, or WebP image.',
    };
  }

  return { mimeType, dataBase64: cleanedBase64 };
}

export interface HandlerResponse {
  status: number;
  body: Record<string, unknown>;
  headers?: Record<string, string>;
}

export function extractClientIp(
  headers: Record<string, string | string[] | undefined>,
  fallbackIp?: string
): string {
  const forwarded = headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim().length > 0) {
    return forwarded.split(',')[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded[0]) {
    return forwarded[0].split(',')[0].trim();
  }
  const realIp = headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim().length > 0) {
    return realIp.trim();
  }
  return fallbackIp || 'unknown';
}

export async function processAnalyzeRequest(
  rawBody: unknown,
  clientIp: string
): Promise<HandlerResponse> {
  const rate = checkRateLimit(clientIp);
  if (!rate.allowed) {
    return {
      status: 429,
      headers: { 'Retry-After': String(rate.retryAfterSeconds) },
      body: {
        error: `Too many checks from this device. Please wait ${rate.retryAfterSeconds} seconds and try again.`,
      },
    };
  }

  const body =
    rawBody && typeof rawBody === 'object' && !Array.isArray(rawBody)
      ? (rawBody as { message?: unknown; image?: unknown; language?: unknown })
      : null;

  const rawMessage = body ? body.message : undefined;
  const rawImage = body ? body.image : undefined;
  const rawLanguage = body ? body.language : 'en';

  const language: OutputLanguage = rawLanguage === 'hi' ? 'hi' : 'en';

  if (rawMessage !== undefined && rawMessage !== null && typeof rawMessage !== 'string') {
    return { status: 400, body: { error: 'Please provide a valid text message.' } };
  }

  const trimmed = typeof rawMessage === 'string' ? rawMessage.trim() : '';
  if (trimmed.length > MAX_MESSAGE_LENGTH) {
    return {
      status: 400,
      body: {
        error: `Message is too long (maximum ${MAX_MESSAGE_LENGTH.toLocaleString()} characters).`,
      },
    };
  }

  const validatedImage = validateImageInput(rawImage);
  if (validatedImage && 'error' in validatedImage) {
    return { status: validatedImage.status, body: { error: validatedImage.error } };
  }

  if (trimmed.length === 0 && !validatedImage) {
    return {
      status: 400,
      body: { error: 'Please paste a message or upload a screenshot before checking.' },
    };
  }

  try {
    const aiAnalysis = await analyzeMessageWithGemini({
      message: trimmed,
      image: validatedImage,
      language,
    });

    const combinedTextForRules = [trimmed, aiAnalysis.extracted_text]
      .filter((part) => part.length > 0)
      .join('\n');

    const ruleEvaluation = evaluateRuleChecks(combinedTextForRules);
    const combined = combineScores(aiAnalysis.score, ruleEvaluation);

    const existingFlagsLower = aiAnalysis.red_flags.map((flag) => flag.toLowerCase());
    const mergedRedFlags = [...aiAnalysis.red_flags];

    if (language === 'en') {
      for (const rule of ruleEvaluation.matchedRules) {
        const covered = existingFlagsLower.some(
          (flagText) =>
            (rule.id === 'shortened-or-lookalike-link' && /link|url|domain|bit\.ly|tinyurl/.test(flagText)) ||
            (rule.id === 'otp-pin-password' && /otp|pin|password|passcode|code/.test(flagText)) ||
            (rule.id === 'job-registration-fee' && /registration|fee|deposit|job/.test(flagText)) ||
            (rule.id === 'urgency-words' && /urgen|deadline|immediately|suspend|pressure/.test(flagText))
        );
        if (!covered) {
          mergedRedFlags.push(rule.reason);
        }
      }
    }

    return {
      status: 200,
      body: {
        score: combined.score,
        verdict: combined.verdict,
        scam_type: aiAnalysis.scam_type,
        red_flags: mergedRedFlags,
        advice: aiAnalysis.advice,
        language,
        extracted_text: aiAnalysis.extracted_text,
        ai_score: combined.aiScore,
        rule_score: combined.ruleScore,
        scoring_note: combined.scoringNote,
        matched_rules: ruleEvaluation.matchedRules,
        rule_checks: ruleEvaluation.checks,
      },
    };
  } catch (error) {
    if (error instanceof AnalyzeServiceError) {
      return { status: error.status, body: { error: error.message } };
    }
    console.error(
      'Unexpected error in /api/analyze:',
      error instanceof Error ? error.message : 'Unknown error'
    );
    return {
      status: 500,
      body: { error: 'Something went wrong while analyzing the message.' },
    };
  }
}
