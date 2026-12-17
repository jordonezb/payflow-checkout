import { Result } from '../common/result';
import { CustomerData, DeliveryData } from '../entities/delivery.entity';
import { TransactionStatus } from '../entities/transaction.entity';
import { DomainError } from '../errors/domain.error';

export const PAYMENT_GATEWAY_PORT = Symbol('PAYMENT_GATEWAY_PORT');

export interface CardTokenizationInput {
  number: string;
  cvc: string;
  expMonth: string;
  expYear: string;
  cardHolder: string;
}

export interface GatewayTransactionInput {
  reference: string;
  amountInCents: number;
  currency: string;
  customerEmail: string;
  cardToken: string;
  acceptanceToken: string;
  installments: number;
  customer: CustomerData;
  delivery: DeliveryData;
}

export interface GatewayTransactionResult {
  externalTransactionId: string;
  status: TransactionStatus;
  statusMessage?: string;
}

export interface PaymentGatewayPort {
  getAcceptanceToken(): Promise<Result<string, DomainError>>;
  tokenizeCard(input: CardTokenizationInput): Promise<Result<string, DomainError>>;
  createTransaction(input: GatewayTransactionInput): Promise<Result<GatewayTransactionResult, DomainError>>;
  getTransactionStatus(externalTransactionId: string): Promise<Result<GatewayTransactionResult, DomainError>>;
}
