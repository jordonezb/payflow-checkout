import { DomainError, err, ok } from '@domain/common/result';

describe('Result y DomainError (ROP)', () => {
  it('debería encadenar transformaciones exitosas con map y andThen', () => {
    const res = ok<number, DomainError>(10)
      .map((n) => n * 2)
      .andThen((n) => ok(n + 5))
      .mapErr((e) => e);

    expect(res.isOk).toBe(true);
    expect(res.isErr).toBe(false);
    expect(res.match({ ok: (v) => v, err: () => 0 })).toBe(25);
  });

  it('debería propagar el error sin ejecutar map ni andThen', () => {
    const initialErr = DomainError.validation('campo inválido', { field: 'email' });
    const res = err<number, DomainError>(initialErr)
      .map((n) => n * 2)
      .andThen((n) => ok(n + 5))
      .mapErr((e) => DomainError.internal(`wrapped:${e.code}`));

    expect(res.isErr).toBe(true);
    expect(res.isOk).toBe(false);
    expect(res.match({ ok: () => '', err: (e) => e.message })).toBe('wrapped:VALIDATION_ERROR');
  });

  it('debería construir los 6 códigos de DomainError', () => {
    expect(DomainError.notFound('nf').code).toBe('NOT_FOUND');
    expect(DomainError.outOfStock('oos').code).toBe('OUT_OF_STOCK');
    expect(DomainError.invalidState('inv').code).toBe('INVALID_STATE');
    expect(DomainError.paymentFailed('pf').code).toBe('PAYMENT_FAILED');
    expect(DomainError.validation('val').code).toBe('VALIDATION_ERROR');
    expect(DomainError.internal('int').code).toBe('INTERNAL_ERROR');
  });
});
