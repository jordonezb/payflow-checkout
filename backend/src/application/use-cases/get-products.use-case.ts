import { Inject, Injectable } from '@nestjs/common';
import { Result } from '../../domain/common/result';
import { Product } from '../../domain/entities/product.entity';
import { DomainError } from '../../domain/errors/domain.error';
import {
  PRODUCT_REPOSITORY_PORT,
  ProductRepositoryPort,
} from '../../domain/ports/product.repository.port';

@Injectable()
export class GetProductsUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY_PORT)
    private readonly productRepository: ProductRepositoryPort,
  ) {}

  async execute(): Promise<Result<Product[], DomainError>> {
    return this.productRepository.findAll();
  }
}
