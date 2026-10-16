import { describe, expect, it } from 'vitest';
import { convertAmount, MissingRateError } from '../../src/domain/conversion/convert';
import type { QuoteSnapshot } from '../../src/domain/conversion/types';

const snapshot: QuoteSnapshot = {
  reference: 'USD',
  rates: {
    EUR: '0.84',
    EGP: '48.6',
    RUB: '83.5',
    BTC: '0.0000125',
    ETH: '0.0004',
    USDT: '1.0002'
  },
  source: 'test',
  quoteType: 'mixed',
  sourceDate: '2026-09-20',
  fetchedAt: '2026-09-20T12:00:00.000Z'
};

describe('convertAmount', () => {
  it('converts from the reference asset (fiat -> fiat)', () => {
    expect(convertAmount('100', 'USD', 'EGP', snapshot).toString()).toBe('4860');
  });

  it('converts cross-rates without display rounding', () => {
    expect(convertAmount('100', 'EUR', 'EGP', snapshot).toSignificantDigits(16).toString())
      .toBe('5785.714285714286');
  });

  it('converts fiat -> crypto, crypto -> fiat, and crypto -> crypto accurately', () => {
    // 1000 USD -> BTC (0.0125 BTC)
    expect(convertAmount('1000', 'USD', 'BTC', snapshot).toString()).toBe('0.0125');
    // 1 BTC -> USD (80,000 USD)
    expect(convertAmount('1', 'BTC', 'USD', snapshot).toString()).toBe('80000');
    // 1 BTC -> ETH (32 ETH)
    expect(convertAmount('1', 'BTC', 'ETH', snapshot).toString()).toBe('32');
    // 1 RUB -> BTC (tiny crypto value without exponential notation)
    const rubToBtc = convertAmount('1', 'RUB', 'BTC', snapshot).toSignificantDigits(12).toString();
    expect(rubToBtc).toBe('0.000000149700598802');
    expect(rubToBtc).not.toContain('e');
  });

  it('keeps same-asset values unchanged and handles zero and negative values', () => {
    expect(convertAmount('123.4500', 'EUR', 'EUR', snapshot).toString()).toBe('123.45');
    expect(convertAmount('0', 'EUR', 'BTC', snapshot).toString()).toBe('0');
    expect(convertAmount('-50', 'USD', 'EUR', snapshot).toString()).toBe('-42');
  });

  it('throws for a missing or invalid rate', () => {
    expect(() => convertAmount('1', 'GBP', 'EUR', snapshot)).toThrow(MissingRateError);
    const badSnapshot: QuoteSnapshot = {
      ...snapshot,
      rates: { ...snapshot.rates, BAD: '0' }
    };
    expect(() => convertAmount('1', 'BAD', 'EUR', badSnapshot)).toThrow(MissingRateError);
  });
});
