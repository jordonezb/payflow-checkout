import {
  detectCardBrand,
  formatCardNumber,
  formatExpiryInput,
  isValidCvc,
  isValidExpiryDate,
  isValidLuhn,
  maskCardNumber,
} from '@utils/card.utils';

describe('Utilidades de tarjeta (card.utils)', () => {
  it('debería validar Luhn y longitudes límite', () => {
    expect(isValidLuhn('4242 4242 4242 4242')).toBe(true);
    expect(isValidLuhn('5555 5555 5555 4444')).toBe(true);
    expect(isValidLuhn('4242 4242 4242 4241')).toBe(false);
    expect(isValidLuhn('1234')).toBe(false);
    expect(isValidLuhn('4'.repeat(20))).toBe(false);
  });

  it('debería detectar VISA, MASTERCARD y UNKNOWN', () => {
    expect(detectCardBrand('4111 1111')).toBe('VISA');
    expect(detectCardBrand('5100 0000')).toBe('MASTERCARD');
    expect(detectCardBrand('2221 0000')).toBe('MASTERCARD');
    expect(detectCardBrand('2720 0000')).toBe('MASTERCARD');
    expect(detectCardBrand('3782 8224')).toBe('UNKNOWN');
  });

  it('debería validar expiración MM/YY y CVC', () => {
    const fixedNow = new Date(2026, 5, 15);
    expect(isValidExpiryDate('12', '29', fixedNow)).toBe(true);
    expect(isValidExpiryDate('06', '26', fixedNow)).toBe(true);
    expect(isValidExpiryDate('05', '26', fixedNow)).toBe(false);
    expect(isValidExpiryDate('12', '25', fixedNow)).toBe(false);
    expect(isValidExpiryDate('13', '29', fixedNow)).toBe(false);

    expect(isValidCvc('123')).toBe(true);
    expect(isValidCvc('1234')).toBe(true);
    expect(isValidCvc('12')).toBe(false);
  });

  it('debería formatear y enmascarar tarjeta y fecha', () => {
    expect(formatCardNumber('4242424242424242')).toBe('4242 4242 4242 4242');
    expect(formatExpiryInput('12')).toBe('12');
    expect(formatExpiryInput('1229')).toBe('12/29');
    expect(maskCardNumber('4242')).toBe('•••• •••• •••• 4242');
    expect(maskCardNumber('')).toBe('•••• •••• •••• ••••');
  });
});
