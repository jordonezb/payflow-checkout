import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import {
  detectCardBrand,
  getLastFourDigits,
  isValidLuhn,
} from '../../domain/common/card-validator';
import { err, ok, Result } from '../../domain/common/result';
import { CustomerData, DeliveryData } from '../../domain/entities/delivery.entity';
import { Transaction } from '../../domain/entities/transaction.entity';
import {
  DomainError,
  InsufficientStockError,
  ProductNotFoundError,
  ValidationError,
} from '../../domain/errors/domain.error';
import {
  CHECKOUT_CONFIG_PORT,
  CheckoutConfigPort,
} from '../../domain/ports/checkout-config.port';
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

export interface CreateCheckoutInput {
  productId: string;
  quantity: number;
  customer: CustomerData;
  delivery: DeliveryData;
  card: {
    number: string;
    cvc: string;
    expMonth: string;
    expYear: string;
    cardHolder: string;
    installments: number;
  };
}

@Injectable()
export class CreateCheckoutTransactionUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY_PORT)
    private readonly productRepository: ProductRepositoryPort,
    @Inject(TRANSACTION_REPOSITORY_PORT)
    private readonly transactionRepository: TransactionRepositoryPort,
    @Inject(PAYMENT_GATEWAY_PORT)
    private readonly paymentGateway: PaymentGatewayPort,
    @Inject(CHECKOUT_CONFIG_PORT)
    private readonly checkoutConfig: CheckoutConfigPort,
  ) {}

  async execute(input: CreateCheckoutInput): Promise<Result<Transaction, DomainError>> {
    if (input.quantity <= 0) {
      return err(new ValidationError('La cantidad debe ser mayor a cero'));
    }

    const sanitizedCardNumber = input.card.number.replace(/\D/g, '');
    if (!isValidLuhn(sanitizedCardNumber)) {
      return err(new ValidationError('El número de tarjeta no supera la validación Luhn'));
    }

    const productResult = await this.productRepository.findById(input.productId);
    if (productResult.isErr) {
      return err(productResult.error);
    }

    const product = productResult.value;
    if (!product) {
      return err(new ProductNotFoundError(`Producto ${input.productId} no encontrado`));
    }

    if (!product.hasStock(input.quantity)) {
      return err(
        new InsufficientStockError('Stock insuficiente para la cantidad solicitada', {
          availableStock: product.stock,
          requestedQuantity: input.quantity,
        }),
      );
    }

    const productAmountInCents = product.calculateSubtotalInCents(input.quantity);
    const baseFeeInCents = this.checkoutConfig.getBaseFeeInCents();
    const deliveryFeeInCents = this.checkoutConfig.getDeliveryFeeInCents();
    const totalInCents = productAmountInCents + baseFeeInCents + deliveryFeeInCents;
    const reference = `PF-${Date.now()}-${randomUUID().slice(0, 8).toUpperCase()}`;

    const pendingResult = await this.transactionRepository.createPending({
      reference,
      productId: product.id,
      quantity: input.quantity,
      productAmountInCents,
      baseFeeInCents,
      deliveryFeeInCents,
      totalInCents,
      currency: product.currency,
      cardBrand: detectCardBrand(sanitizedCardNumber),
      cardLastFour: getLastFourDigits(sanitizedCardNumber),
      customer: input.customer,
      delivery: input.delivery,
    });

    if (pendingResult.isErr) {
      return err(pendingResult.error);
    }

    const localTx = pendingResult.value;

    const acceptanceResult = await this.paymentGateway.getAcceptanceToken();
    if (acceptanceResult.isErr) {
      return this.markTransactionAsError(localTx.id, null, acceptanceResult.error.message);
    }

    const tokenResult = await this.paymentGateway.tokenizeCard({
      number: sanitizedCardNumber,
      cvc: input.card.cvc,
      expMonth: input.card.expMonth,
      expYear: input.card.expYear,
      cardHolder: input.card.cardHolder,
    });
    if (tokenResult.isErr) {
      return this.markTransactionAsError(localTx.id, null, tokenResult.error.message);
    }

    const gatewayTxResult = await this.paymentGateway.createTransaction({
      reference,
      amountInCents: totalInCents,
      currency: product.currency,
      customerEmail: input.customer.email,
      cardToken: tokenResult.value,
      acceptanceToken: acceptanceResult.value,
      installments: input.card.installments,
      customer: input.customer,
      delivery: input.delivery,
    });

    if (gatewayTxResult.isErr) {
      return this.markTransactionAsError(localTx.id, null, gatewayTxResult.error.message);
    }

    let gatewayStatus = gatewayTxResult.value;
    if (gatewayStatus.status === 'PENDING') {
      gatewayStatus = await this.pollGatewayStatus(
        gatewayStatus.externalTransactionId,
        gatewayStatus.statusMessage,
      );
    }

    if (gatewayStatus.status === 'APPROVED') {
      const stockDecrementResult = await this.productRepository.decrementStockAtomic(
        product.id,
        input.quantity,
      );
      if (stockDecrementResult.isErr) {
        return err(stockDecrementResult.error);
      }
      if (!stockDecrementResult.value) {
        return this.markTransactionAsError(
          localTx.id,
          gatewayStatus.externalTransactionId,
          'No fue posible reservar el inventario al confirmar el pago',
        );
      }
    }

    return this.transactionRepository.updateStatus(
      localTx.id,
      gatewayStatus.status,
      gatewayStatus.externalTransactionId,
      gatewayStatus.statusMessage ?? null,
    );
  }

  private async markTransactionAsError(
    transactionId: string,
    externalId: string | null,
    message: string,
  ): Promise<Result<Transaction, DomainError>> {
    return this.transactionRepository.updateStatus(transactionId, 'ERROR', externalId, message);
  }

  private async pollGatewayStatus(
    externalTransactionId: string,
    initialMessage?: string,
  ): Promise<{ externalTransactionId: string; status: 'PENDING' | 'APPROVED' | 'DECLINED' | 'ERROR'; statusMessage?: string }> {
    const attempts = this.checkoutConfig.getPollingAttempts();
    const delayMs = this.checkoutConfig.getPollingDelayMs();

    let latestStatus: 'PENDING' | 'APPROVED' | 'DECLINED' | 'ERROR' = 'PENDING';
    let latestMessage = initialMessage;

    for (let attempt = 0; attempt < attempts; attempt += 1) {
      if (delayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
      const statusResult = await this.paymentGateway.getTransactionStatus(externalTransactionId);
      if (statusResult.isErr) {
        latestMessage = statusResult.error.message;
        continue;
      }

      latestStatus = statusResult.value.status;
      latestMessage = statusResult.value.statusMessage;
      if (latestStatus !== 'PENDING') {
        break;
      }
    }

    return {
      externalTransactionId,
      status: latestStatus,
      statusMessage: latestMessage,
    };
  }
}
