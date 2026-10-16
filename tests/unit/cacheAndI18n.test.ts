import { describe, expect, it } from 'vitest';
import {
  FIAT_FRESH_TTL_MS,
  FIAT_MAX_RETENTION_MS,
  isSnapshotExpired,
  isSnapshotStale
} from '../../src/adapters/storage/quoteSnapshotsDb';
import { HISTORY_MAX_RETENTION_MS, isHistoryExpired } from '../../src/adapters/storage/historySeriesDb';
import { assetCatalog } from '../../src/domain/assets/catalog';
import type { QuoteSnapshot } from '../../src/domain/conversion/types';
import {
  formatQuoteTypeLabel,
  getAssetDisplayName,
  matchesAssetQuery
} from '../../src/shared/i18n';

describe('Cache TTL and freshness policies', () => {
  const baseMs = Date.parse('2026-10-16T10:00:00.000Z');

  it('marks fiat snapshots stale after FIAT_FRESH_TTL_MS and expired after FIAT_MAX_RETENTION_MS', () => {
    const freshSnapshot: QuoteSnapshot = {
      reference: 'USD',
      rates: { EUR: '0.89' },
      source: 'frankfurter',
      quoteType: 'reference',
      sourceDate: '2026-10-16',
      fetchedAt: new Date(baseMs).toISOString(),
      stale: false
    };

    expect(isSnapshotStale(freshSnapshot, freshSnapshot.fetchedAt, baseMs + 1000)).toBe(false);
    expect(
      isSnapshotStale(freshSnapshot, freshSnapshot.fetchedAt, baseMs + FIAT_FRESH_TTL_MS + 1)
    ).toBe(true);

    expect(isSnapshotExpired(freshSnapshot.fetchedAt, baseMs + FIAT_MAX_RETENTION_MS - 1000)).toBe(false);
    expect(isSnapshotExpired(freshSnapshot.fetchedAt, baseMs + FIAT_MAX_RETENTION_MS + 1000)).toBe(true);
  });

  it('expires cached historical series after HISTORY_MAX_RETENTION_MS', () => {
    const cachedAt = new Date(baseMs).toISOString();
    expect(isHistoryExpired(cachedAt, baseMs + HISTORY_MAX_RETENTION_MS - 1000)).toBe(false);
    expect(isHistoryExpired(cachedAt, baseMs + HISTORY_MAX_RETENTION_MS + 1000)).toBe(true);
  });
});

describe('Localization and bilingual search', () => {
  it('provides natural Russian and English asset names and matches queries in both languages', () => {
    const rub = assetCatalog.find((a) => a.code === 'RUB')!;
    const egp = assetCatalog.find((a) => a.code === 'EGP')!;

    expect(getAssetDisplayName(rub, 'ru')).toBe('Российский рубль');
    expect(getAssetDisplayName(rub, 'en')).toBe('Russian Ruble');

    expect(matchesAssetQuery(rub, 'рубль')).toBe(true);
    expect(matchesAssetQuery(rub, 'ruble')).toBe(true);
    expect(matchesAssetQuery(egp, 'египет')).toBe(true);
    expect(matchesAssetQuery(egp, 'pound')).toBe(true);
  });

  it('distinguishes reference, market, and manual rate semantics', () => {
    expect(formatQuoteTypeLabel('reference', 'ru')).toBe('справочный');
    expect(formatQuoteTypeLabel('market', 'ru')).toBe('рыночный');
    expect(formatQuoteTypeLabel('custom', 'ru')).toBe('ручной');

    expect(formatQuoteTypeLabel('reference', 'en')).toBe('reference');
    expect(formatQuoteTypeLabel('market', 'en')).toBe('market');
    expect(formatQuoteTypeLabel('custom', 'en')).toBe('manual');
  });
});
