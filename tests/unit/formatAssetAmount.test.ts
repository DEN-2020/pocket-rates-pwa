import { describe, expect, it } from 'vitest';
import { formatAssetAmount, formatEditableAmount } from '../../src/domain/assets/format';
import type { Asset } from '../../src/domain/assets/types';

const eur: Asset = {
  id: 'fiat:eur',
  kind: 'fiat',
  code: 'EUR',
  name: 'Euro',
  displayPrecision: 2
};

const jpy: Asset = {
  id: 'fiat:jpy',
  kind: 'fiat',
  code: 'JPY',
  name: 'Japanese Yen',
  displayPrecision: 0
};

const btc: Asset = {
  id: 'crypto:btc',
  kind: 'crypto',
  code: 'BTC',
  name: 'Bitcoin',
  displayPrecision: 8
};

describe('formatAssetAmount', () => {
  it('uses grouping and configured fiat precision', () => {
    expect(formatAssetAmount('1234.567', eur, 'en-US')).toBe('1,234.57');
  });

  it('supports zero-decimal display currencies', () => {
    expect(formatAssetAmount('1234.9', jpy, 'en-US')).toBe('1,235');
  });

  it('does not leak invalid numeric text into the UI', () => {
    expect(formatAssetAmount('not-a-number', eur, 'en-US')).toBe('—');
  });

  it('never rounds tiny non-zero crypto or fiat values to zero', () => {
    expect(formatAssetAmount('0.00000000228', btc, 'en-US')).toBe('0.00000000228');
    expect(formatAssetAmount('0.00012', eur, 'en-US')).toBe('0.00012');
    expect(formatAssetAmount('0', btc, 'en-US')).toBe('0');
  });

  it('preserves full integer digits for large numbers without 12-digit truncation', () => {
    expect(formatAssetAmount('123456789012345.67', eur, 'en-US')).toBe('123,456,789,012,345.67');
    expect(formatAssetAmount('1234567890123456.78', eur, 'en-US')).toBe('1,234,567,890,123,456.78');
  });

  it('formats editable amounts cleanly without float noise', () => {
    expect(formatEditableAmount('5966.097517253742', eur)).toBe('5966.0975');
    expect(formatEditableAmount('0.000000149700598802', btc)).toBe('0.00000015');
  });
});
