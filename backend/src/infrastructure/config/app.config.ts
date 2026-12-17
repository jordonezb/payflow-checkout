import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CheckoutConfigPort } from '../../domain/ports/checkout-config.port';

/**
 * Adaptador de configuración del sistema basado en variables de entorno.
 */
@Injectable()
export class AppConfigService implements CheckoutConfigPort {
  constructor(private readonly configService: ConfigService) {}

  getPort(): number {
    return Number(this.configService.get<string>('PORT') ?? 3000);
  }

  getCorsOrigins(): string[] {
    const raw = this.configService.get<string>('CORS_ORIGIN') ?? 'http://localhost:5173';
    return raw
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean);
  }

  getBaseFeeInCents(): number {
    return Number(this.configService.get<string>('BASE_FEE_IN_CENTS') ?? 350000);
  }

  getDeliveryFeeInCents(): number {
    return Number(this.configService.get<string>('DELIVERY_FEE_IN_CENTS') ?? 1200000);
  }

  getPollingAttempts(): number {
    return Number(this.configService.get<string>('PAYMENT_POLLING_ATTEMPTS') ?? 4);
  }

  getPollingDelayMs(): number {
    return Number(this.configService.get<string>('PAYMENT_POLLING_DELAY_MS') ?? 1000);
  }

  getPaymentGatewayUrl(): string {
    return this.configService.get<string>('PAYMENT_GATEWAY_URL') ?? '';
  }

  getPaymentPublicKey(): string {
    return this.configService.get<string>('PAYMENT_PUBLIC_KEY') ?? '';
  }

  getPaymentPrivateKey(): string {
    return this.configService.get<string>('PAYMENT_PRIVATE_KEY') ?? '';
  }

  getPaymentIntegritySecret(): string {
    return this.configService.get<string>('PAYMENT_INTEGRITY_SECRET') ?? '';
  }
}
