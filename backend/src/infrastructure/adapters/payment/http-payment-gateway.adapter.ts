import { Injectable, Logger } from '@nestjs/common';
import axios, { AxiosInstance } from 'axios';
import { createHash } from 'crypto';
import { err, ok, Result } from '../../../domain/common/result';
import { TransactionStatus } from '../../../domain/entities/transaction.entity';
import { DomainError, PaymentGatewayError } from '../../../domain/errors/domain.error';
import {
  CardTokenizationInput,
  GatewayTransactionInput,
  GatewayTransactionResult,
  PaymentGatewayPort,
} from '../../../domain/ports/payment-gateway.port';
import { AppConfigService } from '../../config/app.config';

/**
 * Adaptador HTTP hacia la pasarela de pagos en ambiente Sandbox UAT.
 * Nunca registra en logs números completos de tarjeta (PAN) ni códigos CVC/CVV.
 */
@Injectable()
export class HttpPaymentGatewayAdapter implements PaymentGatewayPort {
  private readonly logger = new Logger(HttpPaymentGatewayAdapter.name);
  private readonly httpClient: AxiosInstance;

  constructor(private readonly config: AppConfigService) {
    this.httpClient = axios.create({
      baseURL: this.config.getPaymentGatewayUrl(),
      timeout: 15000,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  async getAcceptanceToken(): Promise<Result<string, DomainError>> {
    const publicKey = this.config.getPaymentPublicKey();
    if (!publicKey || publicKey.includes('placeholder')) {
      return err(
        new PaymentGatewayError(
          'PAYMENT_PUBLIC_KEY no está configurada con una llave stagtest válida en .env',
        ),
      );
    }

    try {
      const response = await this.httpClient.get<{
        data?: { presigned_acceptance?: { acceptance_token?: string } };
      }>(`/merchants/${publicKey}`);

      const token = response.data?.data?.presigned_acceptance?.acceptance_token;
      if (!token) {
        return err(new PaymentGatewayError('No se obtuvo acceptance_token de la pasarela'));
      }

      return ok(token);
    } catch (error) {
      return err(this.buildSafeError('Error obteniendo acceptance_token de la pasarela', error));
    }
  }

  async tokenizeCard(input: CardTokenizationInput): Promise<Result<string, DomainError>> {
    const publicKey = this.config.getPaymentPublicKey();
    if (!publicKey || publicKey.includes('placeholder')) {
      return err(
        new PaymentGatewayError(
          'PAYMENT_PUBLIC_KEY no está configurada con una llave stagtest válida en .env',
        ),
      );
    }

    try {
      const response = await this.httpClient.post<{
        status?: string;
        data?: { id?: string };
      }>(
        '/tokens/cards',
        {
          number: input.number,
          cvc: input.cvc,
          exp_month: input.expMonth,
          exp_year: input.expYear,
          card_holder: input.cardHolder,
        },
        {
          headers: {
            Authorization: `Bearer ${publicKey}`,
          },
        },
      );

      const cardToken = response.data?.data?.id;
      if (!cardToken) {
        return err(new PaymentGatewayError('La pasarela no retornó un token de tarjeta válido'));
      }

      return ok(cardToken);
    } catch (error) {
      return err(this.buildSafeError('Error tokenizando tarjeta en la pasarela', error));
    }
  }

  async createTransaction(
    input: GatewayTransactionInput,
  ): Promise<Result<GatewayTransactionResult, DomainError>> {
    const privateKey = this.config.getPaymentPrivateKey();
    const integritySecret = this.config.getPaymentIntegritySecret();

    if (
      !privateKey ||
      privateKey.includes('placeholder') ||
      !integritySecret ||
      integritySecret.includes('placeholder')
    ) {
      return err(
        new PaymentGatewayError(
          'Credenciales privadas o secreto de integridad stagtest no configurados en .env',
        ),
      );
    }

    const signature = this.generateIntegritySignature(
      input.reference,
      input.amountInCents,
      input.currency,
      integritySecret,
    );

    try {
      const response = await this.httpClient.post<{
        data?: { id?: string; status?: string; status_message?: string };
      }>(
        '/transactions',
        {
          acceptance_token: input.acceptanceToken,
          amount_in_cents: input.amountInCents,
          currency: input.currency,
          customer_email: input.customerEmail,
          reference: input.reference,
          signature,
          payment_method: {
            type: 'CARD',
            token: input.cardToken,
            installments: input.installments,
          },
          customer_data: {
            full_name: input.customer.fullName,
            phone_number: input.customer.phone,
          },
          shipping_address: {
            address_line_1: input.delivery.address,
            city: input.delivery.city,
            country: 'CO',
            region: input.delivery.city,
            phone_number: input.customer.phone,
            postal_code: input.delivery.postalCode || '110111',
          },
        },
        {
          headers: {
            Authorization: `Bearer ${privateKey}`,
          },
        },
      );

      const txData = response.data?.data;
      if (!txData?.id || !txData.status) {
        return err(new PaymentGatewayError('Respuesta incompleta al crear transacción en pasarela'));
      }

      return ok({
        externalTransactionId: txData.id,
        status: this.mapGatewayStatus(txData.status),
        statusMessage: txData.status_message,
      });
    } catch (error) {
      return err(this.buildSafeError('Error creando transacción en la pasarela', error));
    }
  }

  async getTransactionStatus(
    externalTransactionId: string,
  ): Promise<Result<GatewayTransactionResult, DomainError>> {
    const privateKey = this.config.getPaymentPrivateKey();

    try {
      const response = await this.httpClient.get<{
        data?: { id?: string; status?: string; status_message?: string };
      }>(`/transactions/${externalTransactionId}`, {
        headers: privateKey ? { Authorization: `Bearer ${privateKey}` } : undefined,
      });

      const txData = response.data?.data;
      if (!txData?.id || !txData.status) {
        return err(new PaymentGatewayError('No fue posible consultar el estado en la pasarela'));
      }

      return ok({
        externalTransactionId: txData.id,
        status: this.mapGatewayStatus(txData.status),
        statusMessage: txData.status_message,
      });
    } catch (error) {
      return err(this.buildSafeError('Error consultando estado de transacción', error));
    }
  }

  generateIntegritySignature(
    reference: string,
    amountInCents: number,
    currency: string,
    integritySecret: string,
  ): string {
    const raw = `${reference}${amountInCents}${currency}${integritySecret}`;
    return createHash('sha256').update(raw).digest('hex');
  }

  private mapGatewayStatus(rawStatus: string): TransactionStatus {
    const normalized = rawStatus.toUpperCase();
    if (normalized === 'APPROVED') return 'APPROVED';
    if (normalized === 'DECLINED' || normalized === 'VOIDED') return 'DECLINED';
    if (normalized === 'PENDING') return 'PENDING';
    return 'ERROR';
  }

  private buildSafeError(context: string, error: unknown): PaymentGatewayError {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status;
      this.logger.warn(`${context} (HTTP ${status ?? 'NETWORK_ERROR'})`);
      return new PaymentGatewayError(context, { httpStatus: status ?? 0 });
    }

    this.logger.warn(`${context} (ERROR_INTERNO)`);
    return new PaymentGatewayError(context);
  }
}
