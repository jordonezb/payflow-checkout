import {
  detectCardBrand,
  getLastFourDigits,
  isValidLuhn,
} from '@domain/validators/card.validator';

describe('Validador de tarjeta (dominio)', () => {
  it('debería validar algoritmo de Luhn y longitudes límite', () => {
    expect(isValidLuhn('4242 4242 4242 4242')).toBe(true);
    expect(isValidLuhn('5555 5555 5555 4444')).toBe(true);
    expect(isValidLuhn('4242 4242 4242 4241')).toBe(false);
    expect(isValidLuhn('123456')).toBe(false);
    expect(isValidLuhn('4'.repeat(20))).toBe(false);
  });

  it('debería detectar VISA, MASTERCARD y UNKNOWN', () => {
    expect(detectCardBrand('4242424242424242')).toBe('VISA');
    expect(detectCardBrand('5100000000000000')).toBe('MASTERCARD');
    expect(detectCardBrand('2221000000000000')).toBe('MASTERCARD');
    expect(detectCardBrand('378282246310005')).toBe('UNKNOWN');
  });

  it('debería retornar los últimos 4 dígitos sanitizados', () => {
    expect(getLastFourDigits('4242 4242 4242 1881')).toBe('1881');
  });
});
