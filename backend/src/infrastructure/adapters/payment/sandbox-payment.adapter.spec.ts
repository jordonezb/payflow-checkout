import axios from 'axios';
import { createHash } from 'crypto';
import { EnvCheckoutConfigAdapter } from '@infrastructure/config/env-checkout-config.adapter';
import { SandboxPaymentAdapter } from '@infrastructure/adapters/payment/sandbox-payment.adapter';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('SandboxPaymentAdapter', () => {
  const mockHttpClient = {
    get: jest.fn(),
    post: jest.fn(),
  };

  let config: jest.Mocked<EnvCheckoutConfigAdapter>;
  let adapter: SandboxPaymentAdapter;

  const baseChargeInput = {
    reference: 'PF-100',
    amountInCents: 20450000,
    currency: 'COP',
    customerEmail: 'jane@example.com',
    customerFullName: 'Jane Doe',
    customerPhone: '3001234567',
    delivery: { address: 'Calle 100 # 15-20', city: 'Bogota' },
    card: {
      number: '4242424242424242',
      cvc: '123',
      expMonth: '12',
      expYear: '29',
      cardHolder: 'JANE DOE',
      installments: 1,
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockedAxios.create.mockReturnValue(
      mockHttpClient as unknown as ReturnType<typeof axios.create>,
    );
    mockedAxios.isAxiosError.mockImplementation((err: unknown) =>
      Boolean((err as { isAxiosError?: boolean })?.isAxiosError),
    );

    config = {
      getPaymentGatewayUrl: jest.fn().mockReturnValue('https://sandbox.payment-gateway.local/v1'),
      getPaymentPublicKey: jest.fn().mockReturnValue('pub_stagtest_123'),
      getPaymentPrivateKey: jest.fn().mockReturnValue('prv_stagtest_456'),
      getPaymentIntegritySecret: jest.fn().mockReturnValue('stagtest_integrity_789'),
      getPollingAttempts: jest.fn().mockReturnValue(5),
      getPollingDelayMs: jest.fn().mockReturnValue(0),
    } as unknown as jest.Mocked<EnvCheckoutConfigAdapter>;

    adapter = new SandboxPaymentAdapter(config);
  });

  it('debería validar llaves faltantes o placeholder antes de llamar HTTP', async () => {
    config.getPaymentPublicKey.mockReturnValueOnce('pub_stagtest_placeholder');
    const res = await adapter.chargeCard(baseChargeInput);
    expect(res.isErr && res.error.code).toBe('PAYMENT_FAILED');
  });

  it('debería ejecutar los pasos de tokenización, accept_personal_auth, firma SHA-256 y cobro APPROVED/DECLINED/VOIDED', async () => {
    const expectedSig = createHash('sha256')
      .update('PF-1100000COPsec')
      .digest('hex')
      .toLowerCase();
    const generatedSig = adapter.generateIntegritySignature('PF-1', 100000, 'COP', 'sec');
    expect(generatedSig).toBe(expectedSig);
    expect(generatedSig).toMatch(/^[0-9a-f]{64}$/);

    for (const [rawStatus, expected] of [
      ['APPROVED', 'APPROVED'],
      ['DECLINED', 'DECLINED'],
      ['VOIDED', 'VOIDED'],
      ['ERROR', 'ERROR'],
    ] as const) {
      mockHttpClient.get.mockResolvedValueOnce({
        data: {
          data: {
            presigned_acceptance: { acceptance_token: 'acc_123' },
            presigned_personal_data_auth: { acceptance_token: 'pers_456' },
          },
        },
      });
      mockHttpClient.post
        .mockResolvedValueOnce({ data: { data: { id: 'tok_card_1' } } })
        .mockResolvedValueOnce({
          data: { data: { id: 'ext-1', status: rawStatus, status_message: 'msg' } },
        });

      const res = await adapter.chargeCard(baseChargeInput);
      expect(res.isOk && res.value.status).toBe(expected);
      expect(mockHttpClient.post).toHaveBeenLastCalledWith(
        '/transactions',
        expect.objectContaining({
          acceptance_token: 'acc_123',
          accept_personal_auth: 'pers_456',
        }),
        expect.any(Object),
      );
    }
  });

  it('debería hacer polling hasta 5 intentos cuando el estado inicial es PENDING', async () => {
    config.getPollingDelayMs.mockReturnValue(1);
    mockHttpClient.get
      .mockResolvedValueOnce({
        data: { data: { presigned_acceptance: { acceptance_token: 'acc_123' } } },
      })
      .mockResolvedValueOnce({ data: { data: { id: 'ext-poll', status: 'PENDING' } } })
      .mockRejectedValueOnce({ isAxiosError: true, response: { status: 504 } })
      .mockResolvedValueOnce({ data: { data: {} } })
      .mockResolvedValueOnce({
        data: { data: { id: 'ext-poll', status: 'APPROVED', status_message: 'Approved' } },
      });
    mockHttpClient.post
      .mockResolvedValueOnce({ data: { data: { id: 'tok_card_1' } } })
      .mockResolvedValueOnce({ data: { data: { id: 'ext-poll', status: 'PENDING' } } });

    const res = await adapter.chargeCard(baseChargeInput);
    expect(res.isOk && res.value.status).toBe('APPROVED');

    // Caso cuando permanece PENDING los 5 intentos
    config.getPollingDelayMs.mockReturnValue(0);
    mockHttpClient.get
      .mockResolvedValueOnce({
        data: { data: { presigned_acceptance: { acceptance_token: 'acc_123' } } },
      })
      .mockResolvedValue({ data: { data: { id: 'ext-timeout', status: 'PENDING' } } });
    mockHttpClient.post
      .mockResolvedValueOnce({ data: { data: { id: 'tok_card_1' } } })
      .mockResolvedValueOnce({ data: { data: { id: 'ext-timeout', status: 'PENDING' } } });

    const timeoutRes = await adapter.chargeCard(baseChargeInput);
    expect(timeoutRes.isOk && timeoutRes.value.status).toBe('ERROR');
  });

  it('debería retornar PAYMENT_FAILED en respuestas vacías o errores de red/Axios', async () => {
    mockHttpClient.get.mockResolvedValueOnce({ data: { data: {} } });
    expect((await adapter.chargeCard(baseChargeInput)).isErr).toBe(true);

    mockHttpClient.get.mockRejectedValueOnce(new Error('network'));
    expect((await adapter.chargeCard(baseChargeInput)).isErr).toBe(true);

    mockHttpClient.get.mockResolvedValueOnce({
      data: { data: { presigned_acceptance: { acceptance_token: 'acc_123' } } },
    });
    mockHttpClient.post.mockResolvedValueOnce({ data: { data: {} } });
    expect((await adapter.chargeCard(baseChargeInput)).isErr).toBe(true);

    mockHttpClient.get.mockResolvedValueOnce({
      data: { data: { presigned_acceptance: { acceptance_token: 'acc_123' } } },
    });
    mockHttpClient.post.mockRejectedValueOnce({ isAxiosError: true, response: { status: 400 } });
    expect((await adapter.chargeCard(baseChargeInput)).isErr).toBe(true);

    mockHttpClient.get.mockResolvedValueOnce({
      data: { data: { presigned_acceptance: { acceptance_token: 'acc_123' } } },
    });
    mockHttpClient.post
      .mockResolvedValueOnce({ data: { data: { id: 'tok_1' } } })
      .mockResolvedValueOnce({ data: { data: {} } });
    expect((await adapter.chargeCard(baseChargeInput)).isErr).toBe(true);

    mockHttpClient.get.mockResolvedValueOnce({
      data: { data: { presigned_acceptance: { acceptance_token: 'acc_123' } } },
    });
    mockHttpClient.post
      .mockResolvedValueOnce({ data: { data: { id: 'tok_1' } } })
      .mockRejectedValueOnce({
        isAxiosError: true,
        response: {
          status: 422,
          data: { error: { type: 'INPUT_VALIDATION_ERROR', messages: { signature: ['invalid'] } } },
        },
      });
    const err422 = await adapter.chargeCard(baseChargeInput);
    expect(err422.isErr).toBe(true);
    if (err422.isErr) {
      expect(err422.error.details?.httpStatus).toBe(422);
      expect(String(err422.error.details?.gatewayError)).toContain('INPUT_VALIDATION_ERROR');
    }

    mockHttpClient.get.mockResolvedValueOnce({
      data: { data: { presigned_acceptance: { acceptance_token: 'acc_123' } } },
    });
    mockHttpClient.post
      .mockResolvedValueOnce({ data: { data: { id: 'tok_1' } } })
      .mockRejectedValueOnce({
        isAxiosError: true,
        response: {
          status: 422,
          data: { error: 'Unprocessable entity' },
        },
      });
    const err422String = await adapter.chargeCard(baseChargeInput);
    expect(err422String.isErr && err422String.error.details?.gatewayError).toBe(
      'Unprocessable entity',
    );
  });
});
