import { ConfigService } from '@nestjs/config';
import { AppConfigService } from './app.config';

describe('AppConfigService', () => {
  it('debería leer variables de entorno y aplicar valores por defecto en COP', () => {
    const emptyConfig = { get: jest.fn().mockReturnValue(undefined) } as unknown as ConfigService;
    const defaults = new AppConfigService(emptyConfig);

    expect(defaults.getPort()).toBe(3000);
    expect(defaults.getCorsOrigins()).toEqual(['http://localhost:5173']);
    expect(defaults.getBaseFeeInCents()).toBe(350000);
    expect(defaults.getDeliveryFeeInCents()).toBe(1200000);
    expect(defaults.getPollingAttempts()).toBe(4);
    expect(defaults.getPollingDelayMs()).toBe(1000);
    expect(defaults.getPaymentGatewayUrl()).toBe('');
    expect(defaults.getPaymentPublicKey()).toBe('');
    expect(defaults.getPaymentPrivateKey()).toBe('');
    expect(defaults.getPaymentIntegritySecret()).toBe('');

    const customConfig = {
      get: jest.fn((key: string) =>
        ({
          PORT: '4000',
          CORS_ORIGIN: 'http://localhost:5173, https://app.example.com',
          BASE_FEE_IN_CENTS: '500000',
          DELIVERY_FEE_IN_CENTS: '1500000',
          PAYMENT_POLLING_ATTEMPTS: '2',
          PAYMENT_POLLING_DELAY_MS: '250',
          PAYMENT_GATEWAY_URL: 'https://sandbox.payment-gateway.local/v1',
          PAYMENT_PUBLIC_KEY: 'pub_stagtest_1',
          PAYMENT_PRIVATE_KEY: 'prv_stagtest_2',
          PAYMENT_INTEGRITY_SECRET: 'sec_3',
        })[key],
      ),
    } as unknown as ConfigService;

    const custom = new AppConfigService(customConfig);
    expect(custom.getPort()).toBe(4000);
    expect(custom.getCorsOrigins()).toEqual(['http://localhost:5173', 'https://app.example.com']);
    expect(custom.getBaseFeeInCents()).toBe(500000);
    expect(custom.getDeliveryFeeInCents()).toBe(1500000);
    expect(custom.getPollingAttempts()).toBe(2);
    expect(custom.getPollingDelayMs()).toBe(250);
    expect(custom.getPaymentGatewayUrl()).toBe('https://sandbox.payment-gateway.local/v1');
    expect(custom.getPaymentPublicKey()).toBe('pub_stagtest_1');
    expect(custom.getPaymentPrivateKey()).toBe('prv_stagtest_2');
    expect(custom.getPaymentIntegritySecret()).toBe('sec_3');
  });
});
