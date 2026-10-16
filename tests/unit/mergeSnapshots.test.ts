import { describe, expect, it } from 'vitest';
import { mergeQuoteSnapshots } from '../../src/domain/conversion/mergeSnapshots';
import type { QuoteSnapshot } from '../../src/domain/conversion/types';

const fiat: QuoteSnapshot = {
  reference: 'USD',
  rates: { EUR: '0.84', EGP: '48.6' },
  source: 'frankfurter',
  domain: 'fiat',
  quoteType: 'reference',
  sourceDate: '2026-09-20',
  fetchedAt: '2026-09-20T12:00:00.000Z',
  stale: false
};

const crypto: QuoteSnapshot = {
  reference: 'USD',
  rates: { BTC: '0.00002' },
  source: 'coingecko-keyless',
  domain: 'crypto',
  quoteType: 'market',
  sourceDate: '2026-09-20T12:01:00.000Z',
  fetchedAt: '2026-09-20T12:01:05.000Z',
  stale: false
};

describe('mergeQuoteSnapshots', () => {
  it('merges rates sharing the same reference and tracks fiat/crypto metadata separately', () => {
    const merged = mergeQuoteSnapshots('USD', [fiat, crypto]);

    expect(merged.rates).toEqual({
      EUR: '0.84',
      EGP: '48.6',
      BTC: '0.00002'
    });
    expect(merged.quoteType).toBe('mixed');
    expect(merged.source).toContain('frankfurter');
    expect(merged.source).toContain('coingecko-keyless');
    expect(merged.fiatMeta).toEqual({
      domain: 'fiat',
      source: 'frankfurter',
      quoteType: 'reference',
      sourceDate: '2026-09-20',
      fetchedAt: '2026-09-20T12:00:00.000Z',
      stale: false
    });
    expect(merged.cryptoMeta).toEqual({
      domain: 'crypto',
      source: 'coingecko-keyless',
      quoteType: 'market',
      sourceDate: '2026-09-20T12:01:00.000Z',
      fetchedAt: '2026-09-20T12:01:05.000Z',
      stale: false
    });
  });

  it('never disguises an older or stale fiat snapshot as fresh when crypto is updated recently', () => {
    const staleFiat: QuoteSnapshot = {
      ...fiat,
      sourceDate: '2026-09-15',
      fetchedAt: '2026-09-15T09:00:00.000Z',
      stale: true
    };

    const freshCrypto: QuoteSnapshot = {
      ...crypto,
      sourceDate: '2026-09-20T18:30:00.000Z',
      fetchedAt: '2026-09-20T18:30:05.000Z',
      stale: false
    };

    const merged = mergeQuoteSnapshots('USD', [staleFiat, freshCrypto]);

    expect(merged.stale).toBe(true);
    expect(merged.sourceDate).toBe('2026-09-15');
    expect(merged.fetchedAt).toBe('2026-09-15T09:00:00.000Z');
    expect(merged.fiatMeta?.sourceDate).toBe('2026-09-15');
    expect(merged.fiatMeta?.stale).toBe(true);
    expect(merged.cryptoMeta?.sourceDate).toBe('2026-09-20T18:30:00.000Z');
    expect(merged.cryptoMeta?.stale).toBe(false);
  });
});
