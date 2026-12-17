/**
 * Entidad de dominio Entrega (Delivery).
 */
export interface DeliveryProps {
  id: string;
  transactionId: string;
  address: string;
  city: string;
  postalCode?: string | null;
  notes?: string | null;
  createdAt?: Date;
}

export interface DeliveryInput {
  address: string;
  city: string;
  postalCode?: string;
  notes?: string;
}

export class Delivery {
  readonly id: string;
  readonly transactionId: string;
  readonly address: string;
  readonly city: string;
  readonly postalCode?: string | null;
  readonly notes?: string | null;
  readonly createdAt?: Date;

  constructor(props: DeliveryProps) {
    this.id = props.id;
    this.transactionId = props.transactionId;
    this.address = props.address;
    this.city = props.city;
    this.postalCode = props.postalCode;
    this.notes = props.notes;
    this.createdAt = props.createdAt;
  }
}
