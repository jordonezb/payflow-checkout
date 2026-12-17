export type CardBrand = 'VISA' | 'MASTERCARD' | 'UNKNOWN';

/**
 * Elimina cualquier carácter no numérico.
 */
export function sanitizeDigits(value: string): string {
  return value.replace(/\D/g, '');
}

/**
 * Valida un número de tarjeta mediante el algoritmo de Luhn.
 */
export function isValidLuhn(cardNumber: string): boolean {
  const digits = sanitizeDigits(cardNumber);
  if (digits.length < 13 || digits.length > 19) {
    return false;
  }

  let sum = 0;
  let shouldDouble = false;

  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = Number(digits[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
}

/**
 * Detecta la franquicia de la tarjeta (VISA, MASTERCARD o UNKNOWN).
 */
export function detectCardBrand(cardNumber: string): CardBrand {
  const digits = sanitizeDigits(cardNumber);
  if (digits.startsWith('4')) {
    return 'VISA';
  }
  if (/^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d{2}|27[01]\d|2720)/.test(digits)) {
    return 'MASTERCARD';
  }
  if (/^(5[1-5]|2[2-7])/.test(digits)) {
    return 'MASTERCARD';
  }
  return 'UNKNOWN';
}

/**
 * Formatea el número de tarjeta en bloques de 4 dígitos (máximo 16 dígitos).
 */
export function formatCardNumber(value: string): string {
  const digits = sanitizeDigits(value).slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

/**
 * Formatea la entrada de fecha de vencimiento como MM/YY.
 */
export function formatExpiryInput(value: string): string {
  const digits = sanitizeDigits(value).slice(0, 4);
  if (digits.length <= 2) {
    return digits;
  }
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

/**
 * Valida que la fecha MM/YY sea válida y no esté vencida.
 */
export function isValidExpiryDate(
  expMonth: string,
  expYear: string,
  now: Date = new Date(),
): boolean {
  if (!/^(0[1-9]|1[0-2])$/.test(expMonth) || !/^\d{2}$/.test(expYear)) {
    return false;
  }

  const month = Number(expMonth);
  const fullYear = 2000 + Number(expYear);
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  if (fullYear < currentYear) {
    return false;
  }
  if (fullYear === currentYear && month < currentMonth) {
    return false;
  }
  return true;
}

/**
 * Valida que el código CVC tenga 3 o 4 dígitos.
 */
export function isValidCvc(cvc: string): boolean {
  return /^\d{3,4}$/.test(sanitizeDigits(cvc));
}

/**
 * Enmascara el número de tarjeta mostrando únicamente los últimos 4 dígitos.
 */
export function maskCardNumber(lastFour: string): string {
  const clean = sanitizeDigits(lastFour).slice(-4);
  if (!clean) {
    return '•••• •••• •••• ••••';
  }
  return `•••• •••• •••• ${clean}`;
}
