import { Result } from '../common/result';
import { Product } from '../entities/product.entity';
import { DomainError } from '../errors/domain.error';

export const PRODUCT_REPOSITORY_PORT = Symbol('PRODUCT_REPOSITORY_PORT');

export interface ProductRepositoryPort {
  findAll(): Promise<Result<Product[], DomainError>>;
  findById(id: string): Promise<Result<Product | null, DomainError>>;
  decrementStockAtomic(productId: string, quantity: number): Promise<Result<boolean, DomainError>>;
}
