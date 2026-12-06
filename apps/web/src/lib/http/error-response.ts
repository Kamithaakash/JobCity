import { NextResponse } from 'next/server';
import { DomainError } from '@/domain/errors';

/**
 * Safe API error mapper (SRS §6.3, SEC-22).
 * Never leaks stack traces, SQL errors, or secrets to clients.
 */
export function toErrorResponse(err: unknown): NextResponse {
  if (err instanceof DomainError) {
    return NextResponse.json(
      { error: { code: err.code, message: err.message } },
      { status: err.statusCode },
    );
  }
  return NextResponse.json(
    { error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' } },
    { status: 500 },
  );
}
