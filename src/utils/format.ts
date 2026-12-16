/**
 * Shared number and currency formatting helpers.
 * Always displays thousands separators (e.g. 1,000 and 12,500) while preserving
 * exact numeric balances, prices, point requirements, and scores.
 */

const NUMBER_FORMATTER = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 0,
});

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return NUMBER_FORMATTER.format(Math.round(value));
}

export function formatSignedNumber(value: number): string {
  if (!Number.isFinite(value)) return '+0';
  const rounded = Math.round(value);
  return `${rounded >= 0 ? '+' : '-'}${NUMBER_FORMATTER.format(Math.abs(rounded))}`;
}

export function formatDollar(value: number, options?: { signed?: boolean }): string {
  if (!Number.isFinite(value)) return options?.signed ? '+$0' : '$0';
  const rounded = Math.round(value);
  const abs = NUMBER_FORMATTER.format(Math.abs(rounded));
  if (options?.signed) {
    return `${rounded >= 0 ? '+' : '-'}$${abs}`;
  }
  return rounded < 0 ? `-$${abs}` : `$${abs}`;
}
