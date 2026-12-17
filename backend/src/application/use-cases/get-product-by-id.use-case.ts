import { Inject, Injectable } from '@nestjs/common';
import { DomainError, err, ok, Result } from '@domain/common/result';
import { Product } from '@domain/entities/product.entity';
import {
  PRODUCT_REPOSITORY_PORT,
  ProductRepositoryPort,
} from '@domain/ports/product.repository.port';

@Injectable()
export class GetProductByIdUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY_PORT)
    private readonly productRepository: ProductRepositoryPort,
  ) {}

  async execute(productId: string): Promise<Result<Product, DomainError>> {
    const productResult = await this.productRepository.findById(productId);
    if (productResult.isErr) {
      return err(productResult.error);
    }

    if (!productResult.value) {
      return err(DomainError.notFound(`Producto ${productId} no encontrado`));
    }

    return ok(productResult.value);
  }
}
