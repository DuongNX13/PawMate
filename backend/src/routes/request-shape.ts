import { type FastifyInstance } from 'fastify';

import { AppError } from '../errors/app-error';
import { REQUEST_ERROR_CODES, type ErrorCode } from '../errors/error-codes';

type BodyShape = {
  code: ErrorCode;
  /** Fields that must be text when they are sent; null means "clear it". */
  text: readonly string[];
  /** Text fields that have to be there. */
  required?: readonly string[];
};

const invalid = (code: ErrorCode, field?: string) =>
  new AppError(
    code,
    field
      ? `Trường ${field} thiếu hoặc không đúng kiểu dữ liệu.`
      : 'Dữ liệu gửi lên không đúng định dạng.',
    400,
    field,
  );

/** Services call string methods on these fields, so the types are checked here. */
export const readBody = <T>(body: unknown, shape: BodyShape): T => {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw invalid(shape.code);
  }
  const fields = body as Record<string, unknown>;
  const wrong =
    shape.required?.find((field) => typeof fields[field] !== 'string') ??
    shape.text.find(
      (field) => (fields[field] ?? undefined) !== undefined &&
        typeof fields[field] !== 'string',
    );
  if (wrong) throw invalid(shape.code, wrong);
  return body as T;
};

const NUL = '\u0000';

/** No route takes more than a few levels; walking far more fills the stack. */
const MAX_DEPTH = 32;

const isUnreadable = (value: unknown, depth = 0): boolean => {
  if (typeof value === 'string') return value.includes(NUL);
  if (typeof value !== 'object' || value === null) return false;
  if (depth >= MAX_DEPTH) return true;
  return Object.entries(value).some(
    ([key, nested]) => key.includes(NUL) || isUnreadable(nested, depth + 1),
  );
};

/** Postgres cannot store NUL, and no route takes the same query field twice. */
export const refuseUnreadableRequests = (app: FastifyInstance) => {
  app.addHook('preHandler', (request, _reply, done) => {
    const repeated = Object.entries(request.query as object).find(([, value]) =>
      Array.isArray(value),
    );
    if (repeated) {
      done(invalid(REQUEST_ERROR_CODES.invalidRequest, repeated[0]));
      return;
    }
    done(
      [request.params, request.query, request.body].some((part) => isUnreadable(part))
        ? invalid(REQUEST_ERROR_CODES.invalidRequest)
        : undefined,
    );
  });
};
