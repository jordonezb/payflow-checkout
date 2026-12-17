/**
 * Implementación de Railway Oriented Programming (ROP) y errores de dominio puros.
 * Sin dependencias de NestJS, Prisma ni Axios.
 */
export type DomainErrorCode =
  | 'NOT_FOUND'
  | 'OUT_OF_STOCK'
  | 'INVALID_STATE'
  | 'PAYMENT_FAILED'
  | 'VALIDATION_ERROR'
  | 'INTERNAL_ERROR';

export interface DomainErrorDetails {
  readonly [key: string]: string | number | boolean;
}

export class DomainError {
  constructor(
    readonly code: DomainErrorCode,
    readonly message: string,
    readonly details?: DomainErrorDetails,
  ) {}

  static notFound(message: string, details?: DomainErrorDetails): DomainError {
    return new DomainError('NOT_FOUND', message, details);
  }

  static outOfStock(message: string, details?: DomainErrorDetails): DomainError {
    return new DomainError('OUT_OF_STOCK', message, details);
  }

  static invalidState(message: string, details?: DomainErrorDetails): DomainError {
    return new DomainError('INVALID_STATE', message, details);
  }

  static paymentFailed(message: string, details?: DomainErrorDetails): DomainError {
    return new DomainError('PAYMENT_FAILED', message, details);
  }

  static validation(message: string, details?: DomainErrorDetails): DomainError {
    return new DomainError('VALIDATION_ERROR', message, details);
  }

  static internal(message: string, details?: DomainErrorDetails): DomainError {
    return new DomainError('INTERNAL_ERROR', message, details);
  }
}

export type Result<T, E = DomainError> = Ok<T, E> | Err<T, E>;

export class Ok<T, E = DomainError> {
  readonly isOk = true as const;
  readonly isErr = false as const;

  constructor(readonly value: T) {}

  map<U>(fn: (value: T) => U): Result<U, E> {
    return new Ok(fn(this.value));
  }

  andThen<U, F>(fn: (value: T) => Result<U, F>): Result<U, E | F> {
    return fn(this.value);
  }

  mapErr<F>(_fn: (error: E) => F): Result<T, F> {
    return new Ok(this.value);
  }

  match<R>(handlers: { ok: (value: T) => R; err: (error: E) => R }): R {
    return handlers.ok(this.value);
  }
}

export class Err<T, E = DomainError> {
  readonly isOk = false as const;
  readonly isErr = true as const;

  constructor(readonly error: E) {}

  map<U>(_fn: (value: T) => U): Result<U, E> {
    return new Err(this.error);
  }

  andThen<U, F>(_fn: (value: T) => Result<U, F>): Result<U, E | F> {
    return new Err(this.error);
  }

  mapErr<F>(fn: (error: E) => F): Result<T, F> {
    return new Err(fn(this.error));
  }

  match<R>(handlers: { ok: (value: T) => R; err: (error: E) => R }): R {
    return handlers.err(this.error);
  }
}

export const ok = <T, E = never>(value: T): Result<T, E> => new Ok(value);
export const err = <T = never, E = DomainError>(error: E): Result<T, E> => new Err(error);
