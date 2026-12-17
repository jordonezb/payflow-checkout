import { Inject, Injectable } from '@nestjs/common';
import { DomainError, err, Result } from '@domain/common/result';
import { DeliveryInput } from '@domain/entities/delivery.entity';
import { Transaction } from '@domain/entities/transaction.entity';
import {
  PAYMENT_GATEWAY_PORT,
  PaymentGatewayPort,
} from '@domain/ports/payment-gateway.port';
import {
  PRODUCT_REPOSITORY_PORT,
  ProductRepositoryPort,
} from '@domain/ports/product.repository.port';
import {
  TRANSACTION_REPOSITORY_PORT,
  TransactionRepositoryPort,
} from '@domain/ports/transaction.repository.port';
import {
  detectCardBrand,
  getLastFourDigits,
  isValidLuhn,
} from '@domain/validators/card.validator';

export interface ProcessPaymentInput {
  transactionId: string;
  card: {
    number: string;
    cvc: string;
    expMonth: string;
    expYear: string;
    cardHolder: string;
    installments: number;
  };
  delivery: DeliveryInput;
}

@Injectable()
export class ProcessPaymentUseCase {
  constructor(
    @Inject(TRANSACTION_REPOSITORY_PORT)
    private readonly transactionRepository: TransactionRepositoryPort,
    @Inject(PRODUCT_REPOSITORY_PORT)
    private readonly productRepository: ProductRepositoryPort,
    @Inject(PAYMENT_GATEWAY_PORT)
    private readonly paymentGateway: PaymentGatewayPort,
  ) {}

  async execute(input: ProcessPaymentInput): Promise<Result<Transaction, DomainError>> {
    const sanitizedNumber = input.card.number.replace(/\D/g, '');
    if (!isValidLuhn(sanitizedNumber)) {
      return err(DomainError.validation('El número de tarjeta no supera la validación Luhn'));
    }

    const txResult = await this.transactionRepository.findById(input.transactionId);
    if (txResult.isErr) {
      return err(txResult.error);
    }

    const tx = txResult.value;
    if (!tx) {
      return err(DomainError.notFound(`Transacción ${input.transactionId} no encontrada`));
    }

    if (!tx.isPending()) {
      return err(
        DomainError.invalidState(
          `La transacción ya fue procesada con estado ${tx.status}`,
          { currentStatus: tx.status },
        ),
      );
    }

    if (!tx.customer) {
      return err(
        DomainError.internal('La transacción no tiene un cliente asociado en base de datos'),
      );
    }

    const productResult = await this.productRepository.findById(tx.productId);
    if (productResult.isErr) {
      return err(productResult.error);
    }

    const product = productResult.value;
    if (!product) {
      return err(DomainError.notFound(`Producto ${tx.productId} no encontrado`));
    }

    if (!product.hasStock(tx.quantity)) {
      return err(
        DomainError.outOfStock('Stock insuficiente para completar el pago', {
          availableStock: product.stock,
          requestedQuantity: tx.quantity,
        }),
      );
    }

    const cardBrand = detectCardBrand(sanitizedNumber);
    const cardLastFour = getLastFourDigits(sanitizedNumber);

    const chargeResult = await this.paymentGateway.chargeCard({
      reference: tx.reference,
      amountInCents: tx.totalInCents,
      currency: tx.currency,
      customerEmail: tx.customer.email,
      customerFullName: tx.customer.fullName,
      customerPhone: tx.customer.phone,
      delivery: input.delivery,
      card: {
        number: sanitizedNumber,
        cvc: input.card.cvc,
        expMonth: input.card.expMonth,
        expYear: input.card.expYear,
        cardHolder: input.card.cardHolder,
        installments: input.card.installments,
      },
    });

    if (chargeResult.isErr) {
      await this.transactionRepository.updateStatus({
        transactionId: tx.id,
        status: 'ERROR',
        statusMessage: chargeResult.error.message,
        cardBrand,
        cardLastFour,
      });
      return err(
        DomainError.paymentFailed(chargeResult.error.message, chargeResult.error.details),
      );
    }

    const gatewayOutcome = chargeResult.value;

    if (gatewayOutcome.status === 'APPROVED') {
      return this.transactionRepository.completeApprovedAtomically({
        transactionId: tx.id,
        productId: tx.productId,
        quantity: tx.quantity,
        externalTransactionId: gatewayOutcome.externalTransactionId,
        statusMessage: gatewayOutcome.statusMessage ?? null,
        cardBrand,
        cardLastFour,
        delivery: input.delivery,
      });
    }

    return this.transactionRepository.updateStatus({
      transactionId: tx.id,
      status: gatewayOutcome.status,
      externalTransactionId: gatewayOutcome.externalTransactionId,
      statusMessage: gatewayOutcome.statusMessage ?? null,
      cardBrand,
      cardLastFour,
    });
  }
}
