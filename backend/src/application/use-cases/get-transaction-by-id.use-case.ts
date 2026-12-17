import { Inject, Injectable } from '@nestjs/common';
import { DomainError, err, ok, Result } from '@domain/common/result';
import { Transaction } from '@domain/entities/transaction.entity';
import {
  TRANSACTION_REPOSITORY_PORT,
  TransactionRepositoryPort,
} from '@domain/ports/transaction.repository.port';

@Injectable()
export class GetTransactionByIdUseCase {
  constructor(
    @Inject(TRANSACTION_REPOSITORY_PORT)
    private readonly transactionRepository: TransactionRepositoryPort,
  ) {}

  async execute(transactionId: string): Promise<Result<Transaction, DomainError>> {
    const txResult = await this.transactionRepository.findById(transactionId);
    if (txResult.isErr) {
      return err(txResult.error);
    }

    if (!txResult.value) {
      return err(DomainError.notFound(`Transacción ${transactionId} no encontrada`));
    }

    return ok(txResult.value);
  }
}
