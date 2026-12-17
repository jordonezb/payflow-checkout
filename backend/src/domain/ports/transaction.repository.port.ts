import { Result } from '../common/result';
import { CustomerData, DeliveryData } from '../entities/delivery.entity';
import { CardBrand, Transaction, TransactionStatus } from '../entities/transaction.entity';
import { DomainError } from '../errors/domain.error';

export const TRANSACTION_REPOSITORY_PORT = Symbol('TRANSACTION_REPOSITORY_PORT');

export interface CreateTransactionRecordInput {
  reference: string;
  productId: string;
  quantity: number;
  productAmountInCents: number;
  baseFeeInCents: number;
  deliveryFeeInCents: number;
  totalInCents: number;
  currency: string;
  cardBrand: CardBrand;
  cardLastFour: string;
  customer: CustomerData;
  delivery: DeliveryData;
}

export interface TransactionRepositoryPort {
  createPending(input: CreateTransactionRecordInput): Promise<Result<Transaction, DomainError>>;
  findById(id: string): Promise<Result<Transaction | null, DomainError>>;
  findByReference(reference: string): Promise<Result<Transaction | null, DomainError>>;
  updateStatus(
    id: string,
    status: TransactionStatus,
    externalTransactionId?: string | null,
    statusMessage?: string | null,
  ): Promise<Result<Transaction, DomainError>>;
}
