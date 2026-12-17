import { detectCardBrand } from './cardBrand';
import {
  formatCardNumberInput,
  formatCurrencyFromCents,
  formatExpiryInput,
  maskCardLastFour,
} from './formatters';

describe('Utilidades de marca y formateo', () => {
  it('debería detectar VISA, MASTERCARD y UNKNOWN', () => {
    expect(detectCardBrand('4111 1111')).toBe('VISA');
    expect(detectCardBrand('5123 4567')).toBe('MASTERCARD');
    expect(detectCardBrand('2221 0000')).toBe('MASTERCARD');
    expect(detectCardBrand('3782 8224')).toBe('UNKNOWN');
  });

  it('debería formatear montos COP, tarjeta, fecha y máscara', () => {
    expect(formatCurrencyFromCents(18900000, 'COP')).toContain('189.000');
    expect(formatCurrencyFromCents(18900000, 'COP')).toContain('COP');
    expect(formatCardNumberInput('4242424242424242')).toBe('4242 4242 4242 4242');
    expect(formatExpiryInput('1229')).toBe('12/29');
    expect(formatExpiryInput('12')).toBe('12');
    expect(maskCardLastFour('4242')).toBe('•••• •••• •••• 4242');
    expect(maskCardLastFour('')).toBe('•••• •••• •••• ••••');
  });
});
