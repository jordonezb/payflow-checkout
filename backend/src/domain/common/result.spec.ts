import { err, ok } from './result';

describe('Result (ROP)', () => {
  it('debería encadenar transformaciones exitosas con map y andThen', () => {
    const res = ok<number, string>(10)
      .map((n) => n * 2)
      .andThen((n) => ok(n + 5));

    expect(res.isOk).toBe(true);
    expect(res.isErr).toBe(false);
    expect(res.match({ ok: (v) => v, err: () => 0 })).toBe(25);
  });

  it('debería propagar el error sin ejecutar map ni andThen', () => {
    const res = err<number, string>('fallo')
      .map((n) => n * 2)
      .andThen((n) => ok(n + 5))
      .mapErr((e) => `error:${e}`);

    expect(res.isErr).toBe(true);
    expect(res.isOk).toBe(false);
    expect(res.match({ ok: () => '', err: (e) => e })).toBe('error:fallo');
  });
});
