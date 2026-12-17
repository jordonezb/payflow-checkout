import { formatCopFromCents } from '@utils/currency.utils';

describe('Utilidades de moneda (currency.utils)', () => {
  it('debería formatear centavos a COP legible', () => {
    const formatted = formatCopFromCents(24900000);
    expect(formatted).toContain('249.000');
    expect(formatted).toContain('COP');
  });
});
