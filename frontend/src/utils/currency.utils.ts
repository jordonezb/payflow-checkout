/**
 * Formatea montos en centavos a pesos colombianos (COP) legibles (ej. "$ 249.000 COP").
 */
export function formatCopFromCents(amountInCents: number, currency = 'COP'): string {
  const amount = Math.round(amountInCents / 100);
  const formatted = new Intl.NumberFormat('es-CO', {
    maximumFractionDigits: 0,
  }).format(amount);
  return `$ ${formatted} ${currency}`;
}
