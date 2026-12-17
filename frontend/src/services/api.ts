import { getApiBaseUrl } from '../config/env';
import { CardBrand } from '../utils/cardBrand';

export interface ProductItem {
  id: string;
  name: string;
  description: string;
  priceInCents: number;
  currency: string;
  stock: number;
  imageUrl: string;
}

export interface CheckoutFees {
  baseFeeInCents: number;
  deliveryFeeInCents: number;
  currency: string;
}

export interface ProductsResponse {
  products: ProductItem[];
  fees: CheckoutFees;
}

export interface DeliveryPayload {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postalCode?: string;
  notes?: string;
}

export interface CreateTransactionRequest {
  productId: string;
  quantity: number;
  customer: {
    fullName: string;
    email: string;
    phone: string;
  };
  delivery: {
    address: string;
    city: string;
    postalCode?: string;
    notes?: string;
  };
  card: {
    number: string;
    cvc: string;
    expMonth: string;
    expYear: string;
    cardHolder: string;
    installments: number;
  };
}

export type TransactionStatusType = 'PENDING' | 'APPROVED' | 'DECLINED' | 'ERROR';

export interface TransactionResponse {
  id: string;
  reference: string;
  productId: string;
  quantity: number;
  productAmountInCents: number;
  baseFeeInCents: number;
  deliveryFeeInCents: number;
  totalInCents: number;
  currency: string;
  status: TransactionStatusType;
  externalTransactionId?: string | null;
  statusMessage?: string | null;
  cardBrand: CardBrand;
  cardLastFour: string;
}

export async function fetchProductsCatalog(): Promise<ProductsResponse> {
  const response = await fetch(`${getApiBaseUrl()}/products`);
  if (!response.ok) {
    throw new Error('Unable to load products from the server');
  }
  return (await response.json()) as ProductsResponse;
}

export async function submitCheckoutTransaction(
  payload: CreateTransactionRequest,
): Promise<TransactionResponse> {
  const response = await fetch(`${getApiBaseUrl()}/transactions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => ({}))) as {
    message?: string | string[];
  } & Partial<TransactionResponse>;

  if (!response.ok) {
    const rawMsg = Array.isArray(data.message) ? data.message.join(', ') : data.message;
    throw new Error(rawMsg || 'Payment could not be processed');
  }

  return data as TransactionResponse;
}
