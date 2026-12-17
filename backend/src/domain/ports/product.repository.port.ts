import { DomainError, Result } from '@domain/common/result';
import { Product } from '@domain/entities/product.entity';

export const PRODUCT_REPOSITORY_PORT = Symbol('PRODUCT_REPOSITORY_PORT');

export interface ProductRepositoryPort {
  findAll(): Promise<Result<Product[], DomainError>>;
  findById(id: string): Promise<Result<Product | null, DomainError>>;
}
