import { Injectable } from '@nestjs/common';
import { err, ok, Result } from '../../../domain/common/result';
import { Product } from '../../../domain/entities/product.entity';
import { DomainError, PersistenceError } from '../../../domain/errors/domain.error';
import { ProductRepositoryPort } from '../../../domain/ports/product.repository.port';
import { PrismaService } from './prisma.service';

@Injectable()
export class PrismaProductRepository implements ProductRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<Result<Product[], DomainError>> {
    try {
      const records = await this.prisma.product.findMany({
        orderBy: { priceInCents: 'asc' },
      });
      return ok(records.map((record) => new Product(record)));
    } catch (error) {
      return err(
        new PersistenceError('Error consultando productos en base de datos', {
          cause: error instanceof Error ? error.message : 'unknown',
        }),
      );
    }
  }

  async findById(id: string): Promise<Result<Product | null, DomainError>> {
    try {
      const record = await this.prisma.product.findUnique({
        where: { id },
      });
      return ok(record ? new Product(record) : null);
    } catch (error) {
      return err(
        new PersistenceError('Error consultando producto por identificador', {
          cause: error instanceof Error ? error.message : 'unknown',
        }),
      );
    }
  }

  async decrementStockAtomic(
    productId: string,
    quantity: number,
  ): Promise<Result<boolean, DomainError>> {
    try {
      const result = await this.prisma.product.updateMany({
        where: {
          id: productId,
          stock: { gte: quantity },
        },
        data: {
          stock: { decrement: quantity },
        },
      });
      return ok(result.count > 0);
    } catch (error) {
      return err(
        new PersistenceError('Error actualizando inventario de producto', {
          cause: error instanceof Error ? error.message : 'unknown',
        }),
      );
    }
  }
}
