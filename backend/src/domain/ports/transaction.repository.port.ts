import { DomainError, Result } from '@domain/common/result';
import { CustomerInput } from '@domain/entities/customer.entity';
import { DeliveryInput } from '@domain/entities/delivery.entity';
import { CardBrand, Transaction, TransactionStatus } from '@domain/entities/transaction.entity';

export const TRANSACTION_REPOSITORY_PORT = Symbol('TRANSACTION_REPOSITORY_PORT');

export interface CreatePendingTransactionInput {
  reference: string;
  productId: string;
  quantity: number;
  amountInCents: number;
  baseFeeInCents: number;
  deliveryFeeInCents: number;
  totalInCents: number;
  currency: string;
  customer: CustomerInput;
}

export interface CompleteApprovedAtomicallyInput {
  transactionId: string;
  productId: string;
  quantity: number;
  externalTransactionId: string;
  statusMessage?: string | null;
  cardBrand: CardBrand;
  cardLastFour: string;
  delivery: DeliveryInput;
}

export interface UpdateTransactionStatusInput {
  transactionId: string;
  status: TransactionStatus;
  externalTransactionId?: string | null;
  statusMessage?: string | null;
  cardBrand?: CardBrand | null;
  cardLastFour?: string | null;
}

export interface TransactionRepositoryPort {
  createPendingWithCustomerUpsert(
    input: CreatePendingTransactionInput,
  ): Promise<Result<Transaction, DomainError>>;
  findById(id: string): Promise<Result<Transaction | null, DomainError>>;
  updateStatus(input: UpdateTransactionStatusInput): Promise<Result<Transaction, DomainError>>;
  completeApprovedAtomically(
    input: CompleteApprovedAtomicallyInput,
  ): Promise<Result<Transaction, DomainError>>;
}
