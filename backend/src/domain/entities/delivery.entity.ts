/**
 * Value Object / Entidad de datos de cliente y entrega asociados a una transacción.
 */
export interface CustomerData {
  fullName: string;
  email: string;
  phone: string;
}

export interface DeliveryData {
  address: string;
  city: string;
  postalCode?: string;
  notes?: string;
}
