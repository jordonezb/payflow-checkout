/**
 * Validación de tarjetas mediante el algoritmo de Luhn y reglas de expiración/CVV.
 */
export function sanitizeDigits(value: string): string {
  return value.replace(/\D/g, '');
}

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

export function isValidExpiry(expMonth: string, expYear: string, now: Date = new Date()): boolean {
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

export function isValidCvv(cvv: string): boolean {
  return /^\d{3,4}$/.test(sanitizeDigits(cvv));
}
