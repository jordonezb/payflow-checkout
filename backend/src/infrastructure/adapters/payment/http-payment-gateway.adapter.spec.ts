import axios from 'axios';
import { AppConfigService } from '../../config/app.config';
import { HttpPaymentGatewayAdapter } from './http-payment-gateway.adapter';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('HttpPaymentGatewayAdapter', () => {
  const mockHttpClient = {
    get: jest.fn(),
    post: jest.fn(),
  };

  let config: jest.Mocked<AppConfigService>;
  let adapter: HttpPaymentGatewayAdapter;

  beforeEach(() => {
    jest.clearAllMocks();
    mockedAxios.create.mockReturnValue(mockHttpClient as unknown as ReturnType<typeof axios.create>);
    mockedAxios.isAxiosError.mockImplementation((err: unknown) =>
      Boolean((err as { isAxiosError?: boolean })?.isAxiosError),
    );

    config = {
      getPaymentGatewayUrl: jest.fn().mockReturnValue('https://sandbox.payment-gateway.local/v1'),
      getPaymentPublicKey: jest.fn().mockReturnValue('pub_stagtest_123'),
      getPaymentPrivateKey: jest.fn().mockReturnValue('prv_stagtest_456'),
      getPaymentIntegritySecret: jest.fn().mockReturnValue('stagtest_integrity_789'),
    } as unknown as jest.Mocked<AppConfigService>;

    adapter = new HttpPaymentGatewayAdapter(config);
  });

  it('debería cubrir getAcceptanceToken (éxito, vacío, placeholder y error)', async () => {
    mockHttpClient.get.mockResolvedValueOnce({
      data: { data: { presigned_acceptance: { acceptance_token: 'acc_123' } } },
    });
    const res = await adapter.getAcceptanceToken();
    expect(res.isOk).toBe(true);

    mockHttpClient.get.mockResolvedValueOnce({ data: { data: {} } });
    expect((await adapter.getAcceptanceToken()).isErr).toBe(true);

    config.getPaymentPublicKey.mockReturnValueOnce('pub_stagtest_placeholder');
    expect((await adapter.getAcceptanceToken()).isErr).toBe(true);

    mockHttpClient.get.mockRejectedValueOnce({ isAxiosError: true, response: { status: 503 } });
    expect((await adapter.getAcceptanceToken()).isErr).toBe(true);

    mockHttpClient.get.mockRejectedValueOnce(new Error('unexpected'));
    expect((await adapter.getAcceptanceToken()).isErr).toBe(true);
  });

  it('debería cubrir tokenizeCard (éxito, sin key, vacío y error Axios)', async () => {
    const cardInput = {
      number: '4242424242424242',
      cvc: '123',
      expMonth: '12',
      expYear: '29',
      cardHolder: 'JANE DOE',
    };

    mockHttpClient.post.mockResolvedValueOnce({ data: { data: { id: 'tok_1' } } });
    expect((await adapter.tokenizeCard(cardInput)).isOk).toBe(true);

    config.getPaymentPublicKey.mockReturnValueOnce('');
    expect((await adapter.tokenizeCard(cardInput)).isErr).toBe(true);

    mockHttpClient.post.mockResolvedValueOnce({ data: { data: {} } });
    expect((await adapter.tokenizeCard(cardInput)).isErr).toBe(true);

    mockHttpClient.post.mockRejectedValueOnce({ isAxiosError: true });
    expect((await adapter.tokenizeCard(cardInput)).isErr).toBe(true);
  });

  it('debería cubrir createTransaction y getTransactionStatus con todos los estados y errores', async () => {
    const txInput = {
      reference: 'PF-1',
      amountInCents: 100000,
      currency: 'COP',
      customerEmail: 'a@b.com',
      cardToken: 'tok_1',
      acceptanceToken: 'acc_1',
      installments: 1,
      customer: { fullName: 'Jane', email: 'a@b.com', phone: '3001234567' },
      delivery: { address: 'Calle 1', city: 'Bogota' },
    };

    expect(adapter.generateIntegritySignature('PF-1', 100000, 'COP', 'sec')).toHaveLength(64);

    config.getPaymentPrivateKey.mockReturnValueOnce('prv_stagtest_placeholder');
    expect((await adapter.createTransaction(txInput)).isErr).toBe(true);

    mockHttpClient.post.mockResolvedValueOnce({ data: { data: {} } });
    expect((await adapter.createTransaction(txInput)).isErr).toBe(true);

    mockHttpClient.post.mockRejectedValueOnce({ isAxiosError: true, response: { status: 422 } });
    expect((await adapter.createTransaction(txInput)).isErr).toBe(true);

    for (const [raw, expected] of [
      ['APPROVED', 'APPROVED'],
      ['DECLINED', 'DECLINED'],
      ['VOIDED', 'DECLINED'],
      ['PENDING', 'PENDING'],
      ['UNKNOWN_STATUS', 'ERROR'],
    ]) {
      mockHttpClient.post.mockResolvedValueOnce({
        data: { data: { id: 'ext-1', status: raw } },
      });
      const res = await adapter.createTransaction(txInput);
      expect(res.isOk && res.value.status).toBe(expected);
    }

    mockHttpClient.get.mockResolvedValueOnce({ data: { data: {} } });
    expect((await adapter.getTransactionStatus('ext-1')).isErr).toBe(true);

    mockHttpClient.get.mockRejectedValueOnce({ isAxiosError: true, response: { status: 404 } });
    expect((await adapter.getTransactionStatus('ext-1')).isErr).toBe(true);

    config.getPaymentPrivateKey.mockReturnValueOnce('');
    mockHttpClient.get.mockResolvedValueOnce({
      data: { data: { id: 'ext-1', status: 'APPROVED' } },
    });
    expect((await adapter.getTransactionStatus('ext-1')).isOk).toBe(true);
  });
});
