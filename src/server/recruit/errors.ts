export type ErrorCode = "INVALID" | "UNAUTHENTICATED" | "FORBIDDEN" | "NOT_FOUND" | "CONFLICT" | "RATE_LIMITED" | "UNAVAILABLE" | "GONE";
const STATUS: Record<ErrorCode, number> = { INVALID: 422, UNAUTHENTICATED: 401, FORBIDDEN: 403, NOT_FOUND: 404, CONFLICT: 409, RATE_LIMITED: 429, UNAVAILABLE: 503, GONE: 410 };

/** An expected failure. `message` is safe to show to the person. */
export class AppError extends Error {
  readonly status: number;
  constructor(readonly code: ErrorCode, message: string) {
    super(message);
    this.name = "AppError";
    this.status = STATUS[code];
  }
}

export function fail(code: ErrorCode, message: string): never {
  throw new AppError(code, message);
}
