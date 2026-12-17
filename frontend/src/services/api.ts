import { CardBrand } from '@utils/card.utils';
import { getApiBaseUrl } from '../config/env';

export interface Product {
  id: string;
  name: string;
  description: string;
  priceInCents: number;
  currency: string;
  stock: number;
  imageUrl: string;
}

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

export type TransactionStatus = 'PENDING' | 'APPROVED' | 'DECLINED' | 'VOIDED' | 'ERROR';

export interface Transaction {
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
  customer?: CustomerData;
  delivery?: DeliveryData | null;
}

export interface CreateTransactionPayload {
  productId: string;
  quantity: number;
  customer: CustomerData;
}

export interface ProcessPaymentPayload {
  card: {
    number: string;
    cvc: string;
    expMonth: string;
    expYear: string;
    cardHolder: string;
    installments: number;
  };
  delivery: DeliveryData;
}

interface ProductsApiResponse {
  products: Product[];
}

interface ApiErrorPayload {
  message?: string | string[];
  code?: string;
}

export class ApiHttpError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
    readonly code?: string,
  ) {
    super(message);
    this.name = 'ApiHttpError';
  }
}

async function parseErrorResponse(response: Response, fallbackMessage: string): Promise<ApiHttpError> {
  const errorBody = (await response.json().catch(() => ({}))) as ApiErrorPayload;
  const extracted = Array.isArray(errorBody.message)
    ? errorBody.message.join(', ')
    : errorBody.message;
  return new ApiHttpError(extracted || fallbackMessage, response.status, errorBody.code);
}

export async function fetchProducts(): Promise<Product[]> {
  const response = await fetch(`${getApiBaseUrl()}/products`);
  if (!response.ok) {
    throw await parseErrorResponse(response, 'Unable to load products from the server');
  }
  const data = (await response.json()) as ProductsApiResponse;
  return data.products;
}

export async function fetchProductById(id: string): Promise<Product> {
  const response = await fetch(`${getApiBaseUrl()}/products/${id}`);
  if (!response.ok) {
    throw await parseErrorResponse(response, 'Unable to load product details');
  }
  return (await response.json()) as Product;
}

export async function createTransaction(
  payload: CreateTransactionPayload,
): Promise<Transaction> {
  const response = await fetch(`${getApiBaseUrl()}/transactions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw await parseErrorResponse(response, 'Unable to initialize checkout transaction');
  }

  return (await response.json()) as Transaction;
}

export async function payTransaction(
  transactionId: string,
  payload: ProcessPaymentPayload,
): Promise<Transaction> {
  const response = await fetch(`${getApiBaseUrl()}/transactions/${transactionId}/pay`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw await parseErrorResponse(response, 'Payment could not be processed');
  }

  return (await response.json()) as Transaction;
}

export async function fetchTransactionById(transactionId: string): Promise<Transaction> {
  const response = await fetch(`${getApiBaseUrl()}/transactions/${transactionId}`);
  if (!response.ok) {
    throw await parseErrorResponse(response, 'Unable to retrieve transaction status');
  }
  return (await response.json()) as Transaction;
}
