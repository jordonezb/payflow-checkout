import { Injectable, Logger } from '@nestjs/common';
import axios, { AxiosInstance } from 'axios';
import { createHash } from 'crypto';
import { DomainError, err, ok, Result } from '@domain/common/result';
import {
  ChargeCardInput,
  ChargeCardResult,
  GatewayPaymentStatus,
  PaymentGatewayPort,
} from '@domain/ports/payment-gateway.port';
import { EnvCheckoutConfigAdapter } from '@infrastructure/config/env-checkout-config.adapter';

interface MerchantApiResponse {
  data?: {
    presigned_acceptance?: {
      acceptance_token?: string;
    };
    presigned_personal_data_auth?: {
      acceptance_token?: string;
    };
  };
}

interface AcceptanceTokens {
  acceptanceToken: string;
  personalAuthToken?: string;
}

interface CardTokenApiResponse {
  data?: {
    id?: string;
  };
}

interface GatewayTransactionApiResponse {
  data?: {
    id?: string;
    status?: string;
    status_message?: string;
  };
}

/**
 * Adaptador HTTP para la pasarela de pagos en ambiente Sandbox.
 * Nunca registra PAN completo ni códigos CVC/CVV en logs.
 */
@Injectable()
export class SandboxPaymentAdapter implements PaymentGatewayPort {
  private readonly logger = new Logger(SandboxPaymentAdapter.name);
  private readonly httpClient: AxiosInstance;

  constructor(private readonly config: EnvCheckoutConfigAdapter) {
    this.httpClient = axios.create({
      baseURL: this.config.getPaymentGatewayUrl(),
      timeout: 15000,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  async chargeCard(input: ChargeCardInput): Promise<Result<ChargeCardResult, DomainError>> {
    const publicKey = this.config.getPaymentPublicKey();
    const privateKey = this.config.getPaymentPrivateKey();
    const integritySecret = this.config.getPaymentIntegritySecret();

    if (
      !publicKey ||
      publicKey.includes('placeholder') ||
      !privateKey ||
      privateKey.includes('placeholder') ||
      !integritySecret ||
      integritySecret.includes('placeholder')
    ) {
      return err(
        DomainError.paymentFailed(
          'Las credenciales stagtest de la pasarela no están configuradas en .env',
        ),
      );
    }

    const acceptanceResult = await this.fetchAcceptanceTokens(publicKey);
    if (acceptanceResult.isErr) {
      return err(acceptanceResult.error);
    }

    const tokenResult = await this.tokenizeCard(publicKey, input.card);
    if (tokenResult.isErr) {
      return err(tokenResult.error);
    }

    const signature = this.generateIntegritySignature(
      input.reference,
      input.amountInCents,
      input.currency,
      integritySecret,
    );

    const createResult = await this.createGatewayTransaction(
      privateKey,
      acceptanceResult.value,
      tokenResult.value,
      signature,
      input,
    );

    if (createResult.isErr) {
      return err(createResult.error);
    }

    if (createResult.value.rawStatus !== 'PENDING') {
      return ok({
        externalTransactionId: createResult.value.id,
        status: this.mapFinalStatus(createResult.value.rawStatus),
        statusMessage: createResult.value.statusMessage,
      });
    }

    return this.pollUntilResolved(
      privateKey,
      createResult.value.id,
      createResult.value.statusMessage,
    );
  }

  generateIntegritySignature(
    reference: string,
    amountInCents: number,
    currency: string,
    integritySecret: string,
  ): string {
    return createHash('sha256')
      .update(`${reference}${amountInCents}${currency}${integritySecret}`)
      .digest('hex')
      .toLowerCase();
  }

  private async fetchAcceptanceTokens(
    publicKey: string,
  ): Promise<Result<AcceptanceTokens, DomainError>> {
    try {
      const response = await this.httpClient.get<MerchantApiResponse>(`/merchants/${publicKey}`);
      const acceptanceToken = response.data?.data?.presigned_acceptance?.acceptance_token;
      const personalAuthToken =
        response.data?.data?.presigned_personal_data_auth?.acceptance_token;
      if (!acceptanceToken) {
        return err(DomainError.paymentFailed('No se obtuvo acceptance_token de la pasarela'));
      }
      return ok({ acceptanceToken, personalAuthToken });
    } catch (error) {
      return err(this.buildSafeError('Error obteniendo acceptance_token', error));
    }
  }

  private async tokenizeCard(
    publicKey: string,
    card: ChargeCardInput['card'],
  ): Promise<Result<string, DomainError>> {
    try {
      const response = await this.httpClient.post<CardTokenApiResponse>(
        '/tokens/cards',
        {
          number: card.number,
          cvc: card.cvc,
          exp_month: card.expMonth,
          exp_year: card.expYear,
          card_holder: card.cardHolder,
        },
        {
          headers: { Authorization: `Bearer ${publicKey}` },
        },
      );
      const token = response.data?.data?.id;
      if (!token) {
        return err(DomainError.paymentFailed('La pasarela no retornó un token de tarjeta'));
      }
      return ok(token);
    } catch (error) {
      return err(this.buildSafeError('Error tokenizando tarjeta', error));
    }
  }

  private async createGatewayTransaction(
    privateKey: string,
    acceptance: AcceptanceTokens,
    cardToken: string,
    signature: string,
    input: ChargeCardInput,
  ): Promise<Result<{ id: string; rawStatus: string; statusMessage?: string }, DomainError>> {
    try {
      const response = await this.httpClient.post<GatewayTransactionApiResponse>(
        '/transactions',
        {
          acceptance_token: acceptance.acceptanceToken,
          ...(acceptance.personalAuthToken
            ? { accept_personal_auth: acceptance.personalAuthToken }
            : {}),
          amount_in_cents: input.amountInCents,
          currency: input.currency,
          customer_email: input.customerEmail,
          reference: input.reference,
          signature,
          payment_method: {
            type: 'CARD',
            token: cardToken,
            installments: input.card.installments,
          },
          customer_data: {
            full_name: input.customerFullName,
            phone_number: input.customerPhone,
          },
          shipping_address: {
            address_line_1: input.delivery.address,
            city: input.delivery.city,
            country: 'CO',
            region: input.delivery.city,
            phone_number: input.customerPhone,
            postal_code: input.delivery.postalCode || '110111',
          },
        },
        {
          headers: { Authorization: `Bearer ${privateKey}` },
        },
      );

      const tx = response.data?.data;
      if (!tx?.id || !tx.status) {
        return err(DomainError.paymentFailed('Respuesta incompleta al crear transacción'));
      }

      return ok({
        id: tx.id,
        rawStatus: tx.status.toUpperCase(),
        statusMessage: tx.status_message,
      });
    } catch (error) {
      return err(this.buildSafeError('Error creando transacción en pasarela', error));
    }
  }

  private async pollUntilResolved(
    privateKey: string,
    externalId: string,
    initialMessage?: string,
  ): Promise<Result<ChargeCardResult, DomainError>> {
    const attempts = Math.min(5, Math.max(1, this.config.getPollingAttempts()));
    const delayMs = this.config.getPollingDelayMs();
    let latestMessage = initialMessage;

    for (let attempt = 0; attempt < attempts; attempt += 1) {
      if (delayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }

      try {
        const response = await this.httpClient.get<GatewayTransactionApiResponse>(
          `/transactions/${externalId}`,
          {
            headers: { Authorization: `Bearer ${privateKey}` },
          },
        );
        const tx = response.data?.data;
        if (!tx?.status) {
          continue;
        }
        const status = tx.status.toUpperCase();
        latestMessage = tx.status_message ?? latestMessage;

        if (status !== 'PENDING') {
          return ok({
            externalTransactionId: externalId,
            status: this.mapFinalStatus(status),
            statusMessage: latestMessage,
          });
        }
      } catch (error) {
        this.buildSafeError('Error consultando estado en polling', error);
      }
    }

    return ok({
      externalTransactionId: externalId,
      status: 'ERROR',
      statusMessage: latestMessage ?? 'La transacción permaneció en estado PENDING tras polling',
    });
  }

  private mapFinalStatus(rawStatus: string): GatewayPaymentStatus {
    if (rawStatus === 'APPROVED') return 'APPROVED';
    if (rawStatus === 'DECLINED') return 'DECLINED';
    if (rawStatus === 'VOIDED') return 'VOIDED';
    return 'ERROR';
  }

  private buildSafeError(context: string, error: unknown): DomainError {
    if (axios.isAxiosError(error)) {
      const httpStatus = error.response?.status ?? 0;
      const gatewayError = this.extractSafeGatewayError(error.response?.data);
      if (gatewayError) {
        this.logger.warn(`${context} (HTTP ${httpStatus}): ${gatewayError}`);
        return DomainError.paymentFailed(context, { httpStatus, gatewayError });
      }
      this.logger.warn(`${context} (HTTP ${httpStatus})`);
      return DomainError.paymentFailed(context, { httpStatus });
    }
    this.logger.warn(`${context} (ERROR_INTERNO)`);
    return DomainError.paymentFailed(context);
  }

  private extractSafeGatewayError(responseData: unknown): string | undefined {
    if (!responseData || typeof responseData !== 'object') {
      return undefined;
    }
    const dataObj = responseData as { error?: unknown };
    if (dataObj.error === undefined || dataObj.error === null) {
      return undefined;
    }
    if (typeof dataObj.error === 'string') {
      return dataObj.error;
    }
    return JSON.stringify(dataObj.error);
  }
}
