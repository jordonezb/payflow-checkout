import { Customer } from '@domain/entities/customer.entity';
import { Delivery } from '@domain/entities/delivery.entity';
import { Product } from '@domain/entities/product.entity';
import { Transaction } from '@domain/entities/transaction.entity';

describe('Entidades de Dominio', () => {
  it('Product debería validar stock y calcular monto en centavos', () => {
    const product = new Product({
      id: 'prod-1',
      name: 'Headphones',
      description: 'ANC',
      priceInCents: 18900000,
      currency: 'COP',
      stock: 3,
      imageUrl: '/images/headphones.svg',
    });

    expect(product.hasStock(1)).toBe(true);
    expect(product.hasStock(3)).toBe(true);
    expect(product.hasStock(4)).toBe(false);
    expect(product.hasStock(0)).toBe(false);
    expect(product.calculateAmountInCents(2)).toBe(37800000);
  });

  it('Customer, Delivery y Transaction deberían exponer propiedades y estado PENDING', () => {
    const customer = new Customer({
      id: 'cust-1',
      fullName: 'Jane Doe',
      email: 'jane@example.com',
      phone: '3001234567',
    });
    const delivery = new Delivery({
      id: 'del-1',
      transactionId: 'tx-1',
      address: 'Calle 100',
      city: 'Bogota',
      postalCode: '110111',
      notes: 'Portería',
    });
    const tx = new Transaction({
      id: 'tx-1',
      reference: 'PF-1',
      productId: 'prod-1',
      customerId: customer.id,
      quantity: 1,
      amountInCents: 18900000,
      baseFeeInCents: 350000,
      deliveryFeeInCents: 1200000,
      totalInCents: 20450000,
      currency: 'COP',
      status: 'PENDING',
      customer,
      delivery,
    });

    expect(tx.isPending()).toBe(true);
    expect(tx.customer?.email).toBe('jane@example.com');
    expect(tx.delivery?.city).toBe('Bogota');
  });
});
