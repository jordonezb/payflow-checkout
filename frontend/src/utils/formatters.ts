import { sanitizeDigits } from './luhn';

/**
 * Formateadores visuales para montos COP, número de tarjeta y fecha MM/YY.
 */
export function formatCurrencyFromCents(amountInCents: number, currency = 'COP'): string {
  const amount = Math.round(amountInCents / 100);
  const formatted = new Intl.NumberFormat('es-CO', {
    maximumFractionDigits: 0,
  }).format(amount);
  return `$ ${formatted} ${currency}`;
}

export function formatCardNumberInput(value: string): string {
  const digits = sanitizeDigits(value).slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

export function formatExpiryInput(value: string): string {
  const digits = sanitizeDigits(value).slice(0, 4);
  if (digits.length <= 2) {
    return digits;
  }
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export function maskCardLastFour(lastFour: string): string {
  const clean = sanitizeDigits(lastFour).slice(-4);
  if (!clean) {
    return '•••• •••• •••• ••••';
  }
  return `•••• •••• •••• ${clean}`;
}
