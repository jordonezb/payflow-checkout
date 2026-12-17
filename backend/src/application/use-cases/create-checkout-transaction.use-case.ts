import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { DomainError, err, Result } from '@domain/common/result';
import { CustomerInput } from '@domain/entities/customer.entity';
import { Transaction } from '@domain/entities/transaction.entity';
import {
  CHECKOUT_CONFIG_PORT,
  CheckoutConfigPort,
} from '@domain/ports/checkout-config.port';
import {
  PRODUCT_REPOSITORY_PORT,
  ProductRepositoryPort,
} from '@domain/ports/product.repository.port';
import {
  TRANSACTION_REPOSITORY_PORT,
  TransactionRepositoryPort,
} from '@domain/ports/transaction.repository.port';

export interface CreateCheckoutTransactionInput {
  productId: string;
  quantity: number;
  customer: CustomerInput;
}

@Injectable()
export class CreateCheckoutTransactionUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY_PORT)
    private readonly productRepository: ProductRepositoryPort,
    @Inject(TRANSACTION_REPOSITORY_PORT)
    private readonly transactionRepository: TransactionRepositoryPort,
    @Inject(CHECKOUT_CONFIG_PORT)
    private readonly checkoutConfig: CheckoutConfigPort,
  ) {}

  async execute(
    input: CreateCheckoutTransactionInput,
  ): Promise<Result<Transaction, DomainError>> {
    if (!Number.isInteger(input.quantity) || input.quantity <= 0) {
      return err(DomainError.validation('La cantidad debe ser un entero mayor a cero'));
    }

    const productResult = await this.productRepository.findById(input.productId);
    if (productResult.isErr) {
      return err(productResult.error);
    }

    const product = productResult.value;
    if (!product) {
      return err(DomainError.notFound(`Producto ${input.productId} no encontrado`));
    }

    if (!product.hasStock(input.quantity)) {
      return err(
        DomainError.outOfStock('Stock insuficiente para la cantidad solicitada', {
          availableStock: product.stock,
          requestedQuantity: input.quantity,
        }),
      );
    }

    const amountInCents = product.calculateAmountInCents(input.quantity);
    const baseFeeInCents = this.checkoutConfig.getBaseFeeInCents();
    const deliveryFeeInCents = this.checkoutConfig.getDeliveryFeeInCents();
    const totalInCents = amountInCents + baseFeeInCents + deliveryFeeInCents;
    const reference = `PF-${Date.now()}-${randomUUID().slice(0, 8).toUpperCase()}`;

    return this.transactionRepository.createPendingWithCustomerUpsert({
      reference,
      productId: product.id,
      quantity: input.quantity,
      amountInCents,
      baseFeeInCents,
      deliveryFeeInCents,
      totalInCents,
      currency: product.currency,
      customer: {
        fullName: input.customer.fullName.trim(),
        email: input.customer.email.trim().toLowerCase(),
        phone: input.customer.phone.trim(),
      },
    });
  }
}
