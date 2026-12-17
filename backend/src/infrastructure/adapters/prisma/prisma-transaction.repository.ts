import { Injectable } from '@nestjs/common';
import { DomainError, err, ok, Result } from '@domain/common/result';
import { Customer } from '@domain/entities/customer.entity';
import { Delivery } from '@domain/entities/delivery.entity';
import { CardBrand, Transaction, TransactionStatus } from '@domain/entities/transaction.entity';
import {
  CompleteApprovedAtomicallyInput,
  CreatePendingTransactionInput,
  TransactionRepositoryPort,
  UpdateTransactionStatusInput,
} from '@domain/ports/transaction.repository.port';
import { PrismaService } from '@infrastructure/adapters/prisma/prisma.service';

interface PrismaTransactionRecord {
  id: string;
  reference: string;
  productId: string;
  customerId: string;
  quantity: number;
  amountInCents: number;
  baseFeeInCents: number;
  deliveryFeeInCents: number;
  totalInCents: number;
  currency: string;
  status: TransactionStatus;
  externalTransactionId: string | null;
  statusMessage: string | null;
  cardBrand: CardBrand | null;
  cardLastFour: string | null;
  createdAt: Date;
  updatedAt: Date;
  customer?: {
    id: string;
    fullName: string;
    email: string;
    phone: string;
    createdAt: Date;
    updatedAt: Date;
  } | null;
  delivery?: {
    id: string;
    transactionId: string;
    address: string;
    city: string;
    postalCode: string | null;
    notes: string | null;
    createdAt: Date;
  } | null;
}

class AtomicOutOfStockRollbackError extends Error {
  constructor() {
    super('OUT_OF_STOCK_ROLLBACK');
  }
}

@Injectable()
export class PrismaTransactionRepository implements TransactionRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async createPendingWithCustomerUpsert(
    input: CreatePendingTransactionInput,
  ): Promise<Result<Transaction, DomainError>> {
    try {
      const record = await this.prisma.$transaction(async (tx) => {
        const customer = await tx.customer.upsert({
          where: { email: input.customer.email },
          update: {
            fullName: input.customer.fullName,
            phone: input.customer.phone,
          },
          create: {
            fullName: input.customer.fullName,
            email: input.customer.email,
            phone: input.customer.phone,
          },
        });

        return tx.transaction.create({
          data: {
            reference: input.reference,
            productId: input.productId,
            customerId: customer.id,
            quantity: input.quantity,
            amountInCents: input.amountInCents,
            baseFeeInCents: input.baseFeeInCents,
            deliveryFeeInCents: input.deliveryFeeInCents,
            totalInCents: input.totalInCents,
            currency: input.currency,
            status: 'PENDING',
          },
          include: {
            customer: true,
            delivery: true,
          },
        });
      });

      return ok(this.toDomain(record));
    } catch (error) {
      return err(
        DomainError.internal('Error creando transacción pendiente en base de datos', {
          cause: error instanceof Error ? error.message : 'unknown',
        }),
      );
    }
  }

  async findById(id: string): Promise<Result<Transaction | null, DomainError>> {
    try {
      const record = await this.prisma.transaction.findUnique({
        where: { id },
        include: { customer: true, delivery: true },
      });
      return ok(record ? this.toDomain(record) : null);
    } catch (error) {
      return err(
        DomainError.internal('Error consultando transacción por identificador', {
          cause: error instanceof Error ? error.message : 'unknown',
        }),
      );
    }
  }

  async updateStatus(
    input: UpdateTransactionStatusInput,
  ): Promise<Result<Transaction, DomainError>> {
    try {
      const record = await this.prisma.transaction.update({
        where: { id: input.transactionId },
        data: {
          status: input.status,
          externalTransactionId: input.externalTransactionId ?? undefined,
          statusMessage: input.statusMessage ?? undefined,
          cardBrand: input.cardBrand ?? undefined,
          cardLastFour: input.cardLastFour ?? undefined,
        },
        include: { customer: true, delivery: true },
      });
      return ok(this.toDomain(record));
    } catch (error) {
      return err(
        DomainError.internal('Error actualizando estado de la transacción', {
          cause: error instanceof Error ? error.message : 'unknown',
        }),
      );
    }
  }

  async completeApprovedAtomically(
    input: CompleteApprovedAtomicallyInput,
  ): Promise<Result<Transaction, DomainError>> {
    try {
      const record = await this.prisma.$transaction(async (tx) => {
        const stockUpdate = await tx.product.updateMany({
          where: {
            id: input.productId,
            stock: { gte: input.quantity },
          },
          data: {
            stock: { decrement: input.quantity },
          },
        });

        if (stockUpdate.count === 0) {
          throw new AtomicOutOfStockRollbackError();
        }

        await tx.delivery.create({
          data: {
            transactionId: input.transactionId,
            address: input.delivery.address,
            city: input.delivery.city,
            postalCode: input.delivery.postalCode ?? null,
            notes: input.delivery.notes ?? null,
          },
        });

        return tx.transaction.update({
          where: { id: input.transactionId },
          data: {
            status: 'APPROVED',
            externalTransactionId: input.externalTransactionId,
            statusMessage: input.statusMessage ?? null,
            cardBrand: input.cardBrand,
            cardLastFour: input.cardLastFour,
          },
          include: {
            customer: true,
            delivery: true,
          },
        });
      });

      return ok(this.toDomain(record));
    } catch (error) {
      if (error instanceof AtomicOutOfStockRollbackError) {
        return err(
          DomainError.outOfStock('Stock insuficiente al confirmar atómicamente la transacción'),
        );
      }
      return err(
        DomainError.internal('Error completando atómicamente la transacción aprobada', {
          cause: error instanceof Error ? error.message : 'unknown',
        }),
      );
    }
  }

  private toDomain(record: PrismaTransactionRecord): Transaction {
    return new Transaction({
      id: record.id,
      reference: record.reference,
      productId: record.productId,
      customerId: record.customerId,
      quantity: record.quantity,
      amountInCents: record.amountInCents,
      baseFeeInCents: record.baseFeeInCents,
      deliveryFeeInCents: record.deliveryFeeInCents,
      totalInCents: record.totalInCents,
      currency: record.currency,
      status: record.status,
      externalTransactionId: record.externalTransactionId,
      statusMessage: record.statusMessage,
      cardBrand: record.cardBrand,
      cardLastFour: record.cardLastFour,
      customer: record.customer ? new Customer(record.customer) : undefined,
      delivery: record.delivery ? new Delivery(record.delivery) : null,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    });
  }
}
