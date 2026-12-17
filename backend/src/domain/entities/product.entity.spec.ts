import { Product } from './product.entity';

describe('Entidad Product', () => {
  const product = new Product({
    id: 'prod-1',
    name: 'Headphones',
    description: 'ANC',
    priceInCents: 18900000,
    currency: 'COP',
    stock: 3,
    imageUrl: '/images/headphones.svg',
  });

  it('debería verificar disponibilidad de stock correctamente', () => {
    expect(product.hasStock(1)).toBe(true);
    expect(product.hasStock(3)).toBe(true);
    expect(product.hasStock(4)).toBe(false);
    expect(product.hasStock(0)).toBe(false);
  });

  it('debería calcular el subtotal en centavos', () => {
    expect(product.calculateSubtotalInCents(2)).toBe(37800000);
  });
});
