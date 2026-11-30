import type { Context } from 'hono';
import type { z } from 'zod';
import { firstError } from './validation';

export class HttpError extends Error {
  constructor(
    public status: 400 | 401 | 403 | 404 | 409 | 413 | 415 | 429 | 503,
    message: string,
  ) {
    super(message);
  }
}

const MAX_BODY = 8 * 1024;

/** JSON tanani o'qib, zod sxemasi bilan tekshiradi. Xato bo'lsa HttpError tashlaydi. */
export async function parseJson<S extends z.ZodType>(c: Context, schema: S): Promise<z.output<S>> {
  const ct = c.req.header('content-type') ?? '';
  if (!ct.toLowerCase().startsWith('application/json')) throw new HttpError(415, 'Content-Type application/json bo‘lishi kerak');
  const text = await c.req.text();
  if (text.length > MAX_BODY) throw new HttpError(413, 'So‘rov juda katta');
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new HttpError(400, 'JSON noto‘g‘ri');
  }
  const parsed = schema.safeParse(data);
  if (!parsed.success) throw new HttpError(400, firstError(parsed.error));
  return parsed.data;
}

export function isUniqueViolation(err: unknown): boolean {
  return err instanceof Error && /UNIQUE constraint failed/i.test(err.message);
}
