/**
 * Jerarquía de errores de dominio puros sin acoplamiento a HTTP ni a NestJS.
 */
export type DomainErrorCode =
  | 'VALIDATION_ERROR'
  | 'PRODUCT_NOT_FOUND'
  | 'INSUFFICIENT_STOCK'
  | 'TRANSACTION_NOT_FOUND'
  | 'PAYMENT_GATEWAY_ERROR'
  | 'CONFLICT_ERROR'
  | 'PERSISTENCE_ERROR';

export abstract class DomainError {
  abstract readonly code: DomainErrorCode;

  constructor(
    readonly message: string,
    readonly details?: Record<string, unknown>,
  ) {}
}

export class ValidationError extends DomainError {
  readonly code = 'VALIDATION_ERROR' as const;
}

export class ProductNotFoundError extends DomainError {
  readonly code = 'PRODUCT_NOT_FOUND' as const;
}

export class InsufficientStockError extends DomainError {
  readonly code = 'INSUFFICIENT_STOCK' as const;
}

export class TransactionNotFoundError extends DomainError {
  readonly code = 'TRANSACTION_NOT_FOUND' as const;
}

export class PaymentGatewayError extends DomainError {
  readonly code = 'PAYMENT_GATEWAY_ERROR' as const;
}

export class ConflictError extends DomainError {
  readonly code = 'CONFLICT_ERROR' as const;
}

export class PersistenceError extends DomainError {
  readonly code = 'PERSISTENCE_ERROR' as const;
}
