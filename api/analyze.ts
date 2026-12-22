import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  extractClientIp,
  MAX_REQUEST_BODY_BYTES,
  processAnalyzeRequest,
} from '../server/analyzeHandler.ts';

interface VercelLikeRequest extends IncomingMessage {
  body?: unknown;
}

interface VercelLikeResponse extends ServerResponse {
  status?: (code: number) => VercelLikeResponse;
  json?: (payload: Record<string, unknown>) => void;
}

function sendJson(
  res: VercelLikeResponse,
  status: number,
  body: Record<string, unknown>,
  headers?: Record<string, string>
): void {
  if (headers) {
    for (const [key, value] of Object.entries(headers)) {
      res.setHeader(key, value);
    }
  }
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    const responseWithJson = res.status(status);
    responseWithJson.json?.(body);
    return;
  }
  res.statusCode = status;
  res.end(JSON.stringify(body));
}

async function readJsonBody(
  req: VercelLikeRequest
): Promise<{ ok: true; data: unknown } | { ok: false; status: number; error: string }> {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      if (Buffer.byteLength(req.body, 'utf8') > MAX_REQUEST_BODY_BYTES) {
        return { ok: false, status: 413, error: 'Upload payload is too large (maximum 3 MB screenshot).' };
      }
      try {
        return { ok: true, data: JSON.parse(req.body) };
      } catch {
        return { ok: false, status: 400, error: 'Invalid JSON request body.' };
      }
    }
    return { ok: true, data: req.body };
  }

  return await new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    let settled = false;

    const finish = (result: { ok: true; data: unknown } | { ok: false; status: number; error: string }) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    req.on('data', (chunk: Buffer | string) => {
      const buf = typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : chunk;
      totalBytes += buf.length;
      if (totalBytes > MAX_REQUEST_BODY_BYTES) {
        req.destroy();
        finish({
          ok: false,
          status: 413,
          error: 'Upload payload is too large (maximum 3 MB screenshot).',
        });
        return;
      }
      chunks.push(buf);
    });

    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        finish({ ok: true, data: {} });
        return;
      }
      try {
        finish({ ok: true, data: JSON.parse(raw) });
      } catch {
        finish({ ok: false, status: 400, error: 'Invalid JSON request body.' });
      }
    });

    req.on('error', () => {
      finish({ ok: false, status: 400, error: 'Could not read request body.' });
    });
  });
}

export default async function handler(
  req: VercelLikeRequest,
  res: VercelLikeResponse
): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'Method not allowed. Use POST.' });
    return;
  }

  const parsed = await readJsonBody(req);
  if (!parsed.ok) {
    sendJson(res, parsed.status, { error: parsed.error });
    return;
  }

  const clientIp = extractClientIp(req.headers, req.socket?.remoteAddress);
  const result = await processAnalyzeRequest(parsed.data, clientIp);
  sendJson(res, result.status, result.body, result.headers);
}
