/**
 * Entidad de dominio Cliente.
 */
export interface CustomerProps {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface CustomerInput {
  fullName: string;
  email: string;
  phone: string;
}

export class Customer {
  readonly id: string;
  readonly fullName: string;
  readonly email: string;
  readonly phone: string;
  readonly createdAt?: Date;
  readonly updatedAt?: Date;

  constructor(props: CustomerProps) {
    this.id = props.id;
    this.fullName = props.fullName;
    this.email = props.email;
    this.phone = props.phone;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }
}
