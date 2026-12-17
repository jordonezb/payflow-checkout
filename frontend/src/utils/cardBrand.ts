import { sanitizeDigits } from './luhn';

export type CardBrand = 'VISA' | 'MASTERCARD' | 'UNKNOWN';

/**
 * Detecta la franquicia de la tarjeta a partir de sus primeros dígitos (BIN).
 */
export function detectCardBrand(cardNumber: string): CardBrand {
  const digits = sanitizeDigits(cardNumber);
  if (digits.startsWith('4')) {
    return 'VISA';
  }
  if (/^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d{2}|27[01]\d|2720)/.test(digits)) {
    return 'MASTERCARD';
  }
  if (/^(5|2)/.test(digits) && digits.length >= 1) {
    return /^5[1-5]/.test(digits) || /^2[2-7]/.test(digits) ? 'MASTERCARD' : 'UNKNOWN';
  }
  return 'UNKNOWN';
}
