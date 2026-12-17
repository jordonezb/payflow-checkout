import { Inject, Injectable } from '@nestjs/common';
import { err, ok, Result } from '../../domain/common/result';
import { Transaction } from '../../domain/entities/transaction.entity';
import { DomainError, TransactionNotFoundError } from '../../domain/errors/domain.error';
import {
  PAYMENT_GATEWAY_PORT,
  PaymentGatewayPort,
} from '../../domain/ports/payment-gateway.port';
import {
  PRODUCT_REPOSITORY_PORT,
  ProductRepositoryPort,
} from '../../domain/ports/product.repository.port';
import {
  TRANSACTION_REPOSITORY_PORT,
  TransactionRepositoryPort,
} from '../../domain/ports/transaction.repository.port';

@Injectable()
export class GetTransactionStatusUseCase {
  constructor(
    @Inject(TRANSACTION_REPOSITORY_PORT)
    private readonly transactionRepository: TransactionRepositoryPort,
    @Inject(PAYMENT_GATEWAY_PORT)
    private readonly paymentGateway: PaymentGatewayPort,
    @Inject(PRODUCT_REPOSITORY_PORT)
    private readonly productRepository: ProductRepositoryPort,
  ) {}

  async execute(transactionId: string): Promise<Result<Transaction, DomainError>> {
    const txResult = await this.transactionRepository.findById(transactionId);
    if (txResult.isErr) {
      return err(txResult.error);
    }

    const tx = txResult.value;
    if (!tx) {
      return err(new TransactionNotFoundError(`Transacción ${transactionId} no encontrada`));
    }

    if (tx.status !== 'PENDING' || !tx.externalTransactionId) {
      return ok(tx);
    }

    const gatewayResult = await this.paymentGateway.getTransactionStatus(tx.externalTransactionId);
    if (gatewayResult.isErr) {
      return ok(tx);
    }

    const newStatus = gatewayResult.value.status;
    if (newStatus === 'PENDING') {
      return ok(tx);
    }

    if (newStatus === 'APPROVED') {
      await this.productRepository.decrementStockAtomic(tx.productId, tx.quantity);
    }

    return this.transactionRepository.updateStatus(
      tx.id,
      newStatus,
      tx.externalTransactionId,
      gatewayResult.value.statusMessage ?? null,
    );
  }
}
