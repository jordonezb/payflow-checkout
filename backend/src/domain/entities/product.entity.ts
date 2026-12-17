/**
 * Entidad de dominio Producto. Representa un artículo del catálogo con stock y precio en centavos.
 */
export interface ProductProps {
  id: string;
  name: string;
  description: string;
  priceInCents: number;
  currency: string;
  stock: number;
  imageUrl: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export class Product {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly priceInCents: number;
  readonly currency: string;
  readonly stock: number;
  readonly imageUrl: string;
  readonly createdAt?: Date;
  readonly updatedAt?: Date;

  constructor(props: ProductProps) {
    this.id = props.id;
    this.name = props.name;
    this.description = props.description;
    this.priceInCents = props.priceInCents;
    this.currency = props.currency;
    this.stock = props.stock;
    this.imageUrl = props.imageUrl;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  hasStock(quantity: number): boolean {
    return quantity > 0 && this.stock >= quantity;
  }

  calculateSubtotalInCents(quantity: number): number {
    return this.priceInCents * quantity;
  }
}
