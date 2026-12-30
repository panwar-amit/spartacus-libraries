/** An amount in the smallest unit of its currency, for example 1999 for 19.99 USD and 1000 for 1000 JPY. */
export function minor(value: number | undefined, currency: string): number {
  if (!value || !currency) {
    return 0;
  }
  const digits = new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2;
  return Math.round(value * 10 ** digits);
}
