import Decimal from 'decimal.js-light';
import type { Asset } from './types';

Decimal.set({ precision: 28, toExpNeg: -40, toExpPos: 40 });

function formatLargeDecimalString(rounded: Decimal, locale?: string): string {
  const raw = rounded.toString();
  const isNegative = raw.startsWith('-');
  const unsigned = isNegative ? raw.slice(1) : raw;
  const [intPart = '0', fracPart] = unsigned.split('.');

  const parts = new Intl.NumberFormat(locale).formatToParts(1234.5);
  const groupSep = parts.find((part) => part.type === 'group')?.value ?? ',';
  const decimalSep = parts.find((part) => part.type === 'decimal')?.value ?? '.';

  const groupedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, groupSep);
  const signPrefix = isNegative ? '-' : '';

  return fracPart ? `${signPrefix}${groupedInt}${decimalSep}${fracPart}` : `${signPrefix}${groupedInt}`;
}

export function formatAssetAmount(value: string, asset: Asset, locale?: string): string {
  let decimal: Decimal;
  try {
    decimal = new Decimal(value);
  } catch {
    return '—';
  }

  if (decimal.isZero()) {
    return '0';
  }

  const absolute = decimal.abs();
  let maxFractionDigits =
    asset.kind === 'crypto'
      ? absolute.greaterThanOrEqualTo(1)
        ? Math.max(asset.displayPrecision, 4)
        : 8
      : asset.displayPrecision;

  let rounded = decimal.toDecimalPlaces(maxFractionDigits, Decimal.ROUND_HALF_UP);

  // If a non-zero amount rounds to zero at standard display precision (e.g. tiny crypto/fiat values),
  // preserve significant digits up to 14 decimal places so non-zero values never masquerade as 0.
  if (rounded.isZero()) {
    const sigDigits = asset.kind === 'crypto' ? 6 : 4;
    const sigRounded = decimal.toSignificantDigits(sigDigits, Decimal.ROUND_HALF_UP);
    const [, frac = ''] = sigRounded.abs().toString().split('.');
    if (frac.length > 0 && frac.length <= 14) {
      maxFractionDigits = frac.length;
      rounded = sigRounded;
    } else {
      return sigRounded.toString();
    }
  } else if (asset.kind === 'crypto' && absolute.lessThan(0.001)) {
    // Ensure small crypto values like 0.0000001234 retain at least 4 significant digits
    const sigRounded = decimal.toSignificantDigits(6, Decimal.ROUND_HALF_UP);
    const [, frac = ''] = sigRounded.abs().toString().split('.');
    if (frac.length > maxFractionDigits && frac.length <= 12) {
      maxFractionDigits = frac.length;
      rounded = sigRounded;
    }
  }

  // Avoid IEEE-754 Number precision loss for large numbers (>= 1e15)
  if (absolute.greaterThanOrEqualTo('1000000000000000')) {
    return formatLargeDecimalString(rounded, locale);
  }

  const numeric = Number(rounded.toString());
  if (!Number.isFinite(numeric)) return rounded.toString();

  return new Intl.NumberFormat(locale, {
    useGrouping: true,
    maximumFractionDigits: maxFractionDigits
  }).format(numeric);
}

export function formatEditableAmount(value: string, asset: Asset): string {
  try {
    const decimal = new Decimal(value);
    if (decimal.isZero()) return '0';

    const abs = decimal.abs();
    const decimals =
      asset.kind === 'crypto'
        ? abs.greaterThanOrEqualTo(1)
          ? 6
          : 8
        : asset.displayPrecision === 0
          ? 2
          : 4;

    const rounded = decimal.toDecimalPlaces(decimals, Decimal.ROUND_HALF_UP);
    if (!rounded.isZero()) {
      return rounded.toString();
    }

    return decimal.toSignificantDigits(6, Decimal.ROUND_HALF_UP).toString();
  } catch {
    return value;
  }
}
