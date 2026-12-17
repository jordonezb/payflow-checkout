import { Customer } from '@domain/entities/customer.entity';
import { Delivery } from '@domain/entities/delivery.entity';

export type TransactionStatus = 'PENDING' | 'APPROVED' | 'DECLINED' | 'VOIDED' | 'ERROR';
export type CardBrand = 'VISA' | 'MASTERCARD' | 'UNKNOWN';

export interface TransactionProps {
  id: string;
  reference: string;
  productId: string;
  customerId: string;
  quantity: number;
  amountInCents: number;
  baseFeeInCents: number;
  deliveryFeeInCents: number;
  totalInCents: number;
  currency: string;
  status: TransactionStatus;
  externalTransactionId?: string | null;
  statusMessage?: string | null;
  cardBrand?: CardBrand | null;
  cardLastFour?: string | null;
  customer?: Customer;
  delivery?: Delivery | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export class Transaction {
  readonly id: string;
  readonly reference: string;
  readonly productId: string;
  readonly customerId: string;
  readonly quantity: number;
  readonly amountInCents: number;
  readonly baseFeeInCents: number;
  readonly deliveryFeeInCents: number;
  readonly totalInCents: number;
  readonly currency: string;
  readonly status: TransactionStatus;
  readonly externalTransactionId?: string | null;
  readonly statusMessage?: string | null;
  readonly cardBrand?: CardBrand | null;
  readonly cardLastFour?: string | null;
  readonly customer?: Customer;
  readonly delivery?: Delivery | null;
  readonly createdAt?: Date;
  readonly updatedAt?: Date;

  constructor(props: TransactionProps) {
    this.id = props.id;
    this.reference = props.reference;
    this.productId = props.productId;
    this.customerId = props.customerId;
    this.quantity = props.quantity;
    this.amountInCents = props.amountInCents;
    this.baseFeeInCents = props.baseFeeInCents;
    this.deliveryFeeInCents = props.deliveryFeeInCents;
    this.totalInCents = props.totalInCents;
    this.currency = props.currency;
    this.status = props.status;
    this.externalTransactionId = props.externalTransactionId;
    this.statusMessage = props.statusMessage;
    this.cardBrand = props.cardBrand;
    this.cardLastFour = props.cardLastFour;
    this.customer = props.customer;
    this.delivery = props.delivery;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  isPending(): boolean {
    return this.status === 'PENDING';
  }
}
