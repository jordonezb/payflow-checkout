import { isValidCvv, isValidExpiry, isValidLuhn } from './luhn';

describe('Validaciones de tarjeta (Luhn, expiración y CVV)', () => {
  it('debería validar números de tarjeta que cumplen Luhn', () => {
    expect(isValidLuhn('4242 4242 4242 4242')).toBe(true);
    expect(isValidLuhn('4242 4242 4242 4241')).toBe(false);
    expect(isValidLuhn('123')).toBe(false);
  });

  it('debería validar fechas de expiración vigentes', () => {
    const fixedNow = new Date(2026, 5, 15);
    expect(isValidExpiry('12', '29', fixedNow)).toBe(true);
    expect(isValidExpiry('06', '26', fixedNow)).toBe(true);
    expect(isValidExpiry('05', '26', fixedNow)).toBe(false);
    expect(isValidExpiry('13', '29', fixedNow)).toBe(false);
  });

  it('debería validar códigos CVV de 3 o 4 dígitos', () => {
    expect(isValidCvv('123')).toBe(true);
    expect(isValidCvv('1234')).toBe(true);
    expect(isValidCvv('12')).toBe(false);
  });
});
