import { Injectable } from '@nestjs/common';
import { err, ok, Result } from '../../../domain/common/result';
import { Transaction, TransactionStatus } from '../../../domain/entities/transaction.entity';
import { DomainError, PersistenceError } from '../../../domain/errors/domain.error';
import {
  CreateTransactionRecordInput,
  TransactionRepositoryPort,
} from '../../../domain/ports/transaction.repository.port';
import { PrismaService } from './prisma.service';

@Injectable()
export class PrismaTransactionRepository implements TransactionRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async createPending(
    input: CreateTransactionRecordInput,
  ): Promise<Result<Transaction, DomainError>> {
    try {
      const record = await this.prisma.$transaction(async (tx) => {
        const customer = await tx.customer.create({
          data: {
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
            productAmountInCents: input.productAmountInCents,
            baseFeeInCents: input.baseFeeInCents,
            deliveryFeeInCents: input.deliveryFeeInCents,
            totalInCents: input.totalInCents,
            currency: input.currency,
            status: 'PENDING',
            cardBrand: input.cardBrand,
            cardLastFour: input.cardLastFour,
            delivery: {
              create: {
                address: input.delivery.address,
                city: input.delivery.city,
                postalCode: input.delivery.postalCode,
                notes: input.delivery.notes,
              },
            },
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
        new PersistenceError('Error creando la transacción pendiente en base de datos', {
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
        new PersistenceError('Error buscando la transacción por ID', {
          cause: error instanceof Error ? error.message : 'unknown',
        }),
      );
    }
  }

  async findByReference(reference: string): Promise<Result<Transaction | null, DomainError>> {
    try {
      const record = await this.prisma.transaction.findUnique({
        where: { reference },
        include: { customer: true, delivery: true },
      });
      return ok(record ? this.toDomain(record) : null);
    } catch (error) {
      return err(
        new PersistenceError('Error buscando la transacción por referencia', {
          cause: error instanceof Error ? error.message : 'unknown',
        }),
      );
    }
  }

  async updateStatus(
    id: string,
    status: TransactionStatus,
    externalTransactionId?: string | null,
    statusMessage?: string | null,
  ): Promise<Result<Transaction, DomainError>> {
    try {
      const record = await this.prisma.transaction.update({
        where: { id },
        data: {
          status,
          externalTransactionId: externalTransactionId ?? undefined,
          statusMessage: statusMessage ?? undefined,
        },
        include: { customer: true, delivery: true },
      });
      return ok(this.toDomain(record));
    } catch (error) {
      return err(
        new PersistenceError('Error actualizando estado de la transacción', {
          cause: error instanceof Error ? error.message : 'unknown',
        }),
      );
    }
  }

  private toDomain(record: {
    id: string;
    reference: string;
    productId: string;
    customerId: string;
    quantity: number;
    productAmountInCents: number;
    baseFeeInCents: number;
    deliveryFeeInCents: number;
    totalInCents: number;
    currency: string;
    status: TransactionStatus;
    externalTransactionId: string | null;
    statusMessage: string | null;
    cardBrand: 'VISA' | 'MASTERCARD' | 'UNKNOWN';
    cardLastFour: string;
    createdAt: Date;
    updatedAt: Date;
    customer?: { fullName: string; email: string; phone: string } | null;
    delivery?: {
      address: string;
      city: string;
      postalCode: string | null;
      notes: string | null;
    } | null;
  }): Transaction {
    return new Transaction({
      id: record.id,
      reference: record.reference,
      productId: record.productId,
      customerId: record.customerId,
      quantity: record.quantity,
      productAmountInCents: record.productAmountInCents,
      baseFeeInCents: record.baseFeeInCents,
      deliveryFeeInCents: record.deliveryFeeInCents,
      totalInCents: record.totalInCents,
      currency: record.currency,
      status: record.status,
      externalTransactionId: record.externalTransactionId,
      statusMessage: record.statusMessage,
      cardBrand: record.cardBrand,
      cardLastFour: record.cardLastFour,
      customer: record.customer
        ? {
            fullName: record.customer.fullName,
            email: record.customer.email,
            phone: record.customer.phone,
          }
        : undefined,
      delivery: record.delivery
        ? {
            address: record.delivery.address,
            city: record.delivery.city,
            postalCode: record.delivery.postalCode ?? undefined,
            notes: record.delivery.notes ?? undefined,
          }
        : undefined,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    });
  }
}
