import { CustomerData, DeliveryData } from './delivery.entity';

export type TransactionStatus = 'PENDING' | 'APPROVED' | 'DECLINED' | 'ERROR';
export type CardBrand = 'VISA' | 'MASTERCARD' | 'UNKNOWN';

export interface TransactionProps {
  id: string;
  reference: string;
  productId: string;
  customerId: string;
  quantity: number;
  productAmountInCents: number;
  baseFeeInCents: number;
  deliveryFeeInCents: number;
  totalInCents: number;
  currency: string;
  status: TransactionStatus;
  externalTransactionId?: string | null;
  statusMessage?: string | null;
  cardBrand: CardBrand;
  cardLastFour: string;
  customer?: CustomerData;
  delivery?: DeliveryData;
  createdAt?: Date;
  updatedAt?: Date;
}

export class Transaction {
  readonly id: string;
  readonly reference: string;
  readonly productId: string;
  readonly customerId: string;
  readonly quantity: number;
  readonly productAmountInCents: number;
  readonly baseFeeInCents: number;
  readonly deliveryFeeInCents: number;
  readonly totalInCents: number;
  readonly currency: string;
  readonly status: TransactionStatus;
  readonly externalTransactionId?: string | null;
  readonly statusMessage?: string | null;
  readonly cardBrand: CardBrand;
  readonly cardLastFour: string;
  readonly customer?: CustomerData;
  readonly delivery?: DeliveryData;
  readonly createdAt?: Date;
  readonly updatedAt?: Date;

  constructor(props: TransactionProps) {
    this.id = props.id;
    this.reference = props.reference;
    this.productId = props.productId;
    this.customerId = props.customerId;
    this.quantity = props.quantity;
    this.productAmountInCents = props.productAmountInCents;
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
}
