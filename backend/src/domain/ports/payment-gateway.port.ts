import { DomainError, Result } from '@domain/common/result';
import { DeliveryInput } from '@domain/entities/delivery.entity';

export const PAYMENT_GATEWAY_PORT = Symbol('PAYMENT_GATEWAY_PORT');

export type GatewayPaymentStatus = 'APPROVED' | 'DECLINED' | 'VOIDED' | 'ERROR';

export interface ChargeCardInput {
  reference: string;
  amountInCents: number;
  currency: string;
  customerEmail: string;
  customerFullName: string;
  customerPhone: string;
  delivery: DeliveryInput;
  card: {
    number: string;
    cvc: string;
    expMonth: string;
    expYear: string;
    cardHolder: string;
    installments: number;
  };
}

export interface ChargeCardResult {
  externalTransactionId: string;
  status: GatewayPaymentStatus;
  statusMessage?: string | null;
}

export interface PaymentGatewayPort {
  chargeCard(input: ChargeCardInput): Promise<Result<ChargeCardResult, DomainError>>;
}
