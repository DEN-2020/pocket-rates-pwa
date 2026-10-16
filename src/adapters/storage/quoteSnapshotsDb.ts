import type { QuoteSnapshot } from '../../domain/conversion/types';
import { openPocketRatesDb, STORES } from './db';

/**
 * Cache retention & freshness policy for Frankfurter fiat reference snapshots:
 * - Freshness window: 6 hours (reference rates update once per business day).
 * - Maximum retention: 30 days (expired entries are deleted automatically).
 * - Maximum entries: 25 snapshots (oldest evicted first).
 * - CoinGecko crypto prices are intentionally NOT persisted here per provider terms.
 */
export const FIAT_FRESH_TTL_MS = 6 * 60 * 60 * 1000;
export const FIAT_MAX_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
export const MAX_QUOTE_CACHE_ENTRIES = 25;

interface CachedQuoteSnapshot {
  snapshot: QuoteSnapshot;
  cachedAt: string;
}

function parseIsoMs(iso: string | undefined): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? 0 : ms;
}

export function isSnapshotExpired(cachedAt: string, nowMs = Date.now()): boolean {
  const cachedMs = parseIsoMs(cachedAt);
  if (cachedMs === 0) return true;
  return nowMs - cachedMs > FIAT_MAX_RETENTION_MS;
}

export function isSnapshotStale(snapshot: QuoteSnapshot, cachedAt?: string, nowMs = Date.now()): boolean {
  if (snapshot.stale) return true;
  const refMs = parseIsoMs(snapshot.fetchedAt) || parseIsoMs(cachedAt);
  if (refMs === 0) return true;
  return nowMs - refMs > FIAT_FRESH_TTL_MS;
}

export async function readQuoteSnapshot(
  key: string,
  nowMs = Date.now()
): Promise<QuoteSnapshot | undefined> {
  const db = await openPocketRatesDb();

  try {
    return await new Promise<QuoteSnapshot | undefined>((resolve, reject) => {
      const tx = db.transaction(STORES.quoteSnapshots, 'readonly');
      const store = tx.objectStore(STORES.quoteSnapshots);
      const exactReq = store.get(key);

      exactReq.onsuccess = () => {
        const exact = exactReq.result as CachedQuoteSnapshot | undefined;
        if (exact?.snapshot && !isSnapshotExpired(exact.cachedAt, nowMs)) {
          resolve({
            ...exact.snapshot,
            domain: exact.snapshot.domain ?? 'fiat',
            stale: true
          });
          return;
        }

        // Fallback: if exact currency combination key missed (e.g. user reconfigured currencies offline),
        // assemble available rates from non-expired snapshots sharing the same prefix (frankfurter:USD:).
        const prefix = key.split(':').slice(0, 2).join(':') + ':';
        const cursorReq = store.openCursor();
        const candidates: { key: string; entry: CachedQuoteSnapshot }[] = [];

        cursorReq.onsuccess = () => {
          const cursor = cursorReq.result;
          if (cursor) {
            const entryKey = String(cursor.key);
            const val = cursor.value as CachedQuoteSnapshot | undefined;
            if (
              entryKey.startsWith(prefix) &&
              val?.snapshot &&
              !isSnapshotExpired(val.cachedAt, nowMs)
            ) {
              candidates.push({ key: entryKey, entry: val });
            }
            cursor.continue();
            return;
          }

          if (candidates.length === 0) {
            resolve(undefined);
            return;
          }

          // Sort oldest to newest so latest rate for each currency wins
          candidates.sort(
            (a, b) => parseIsoMs(a.entry.cachedAt) - parseIsoMs(b.entry.cachedAt)
          );

          const mergedRates: Record<string, string> = {};
          let oldestSourceDate = '';
          let oldestFetchedAt = '';
          const newest = candidates.at(-1)!.entry.snapshot;

          for (const { entry } of candidates) {
            Object.assign(mergedRates, entry.snapshot.rates);
            if (!oldestSourceDate || (entry.snapshot.sourceDate && entry.snapshot.sourceDate < oldestSourceDate)) {
              oldestSourceDate = entry.snapshot.sourceDate;
            }
            if (!oldestFetchedAt || (entry.snapshot.fetchedAt && entry.snapshot.fetchedAt < oldestFetchedAt)) {
              oldestFetchedAt = entry.snapshot.fetchedAt;
            }
          }

          resolve({
            reference: newest.reference,
            rates: mergedRates,
            source: newest.source,
            domain: newest.domain ?? 'fiat',
            quoteType: newest.quoteType,
            sourceDate: oldestSourceDate || newest.sourceDate,
            fetchedAt: oldestFetchedAt || newest.fetchedAt,
            stale: true
          });
        };

        cursorReq.onerror = () => resolve(undefined);
      };

      exactReq.onerror = () => reject(exactReq.error ?? new Error('Could not read cached rates.'));
    });
  } finally {
    db.close();
  }
}

export async function writeQuoteSnapshot(
  key: string,
  snapshot: QuoteSnapshot,
  nowMs = Date.now()
): Promise<void> {
  // Never persist CoinGecko market data in IndexedDB
  if (snapshot.domain === 'crypto' || snapshot.source.toLowerCase().includes('coingecko')) {
    return;
  }

  const db = await openPocketRatesDb();

  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORES.quoteSnapshots, 'readwrite');
      const store = tx.objectStore(STORES.quoteSnapshots);

      store.put(
        {
          snapshot: {
            ...snapshot,
            domain: snapshot.domain ?? 'fiat'
          },
          cachedAt: new Date(nowMs).toISOString()
        } satisfies CachedQuoteSnapshot,
        key
      );

      // Prune expired and excess entries within the same transaction
      const cursorReq = store.openCursor();
      const retained: { key: IDBValidKey; cachedMs: number }[] = [];

      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (cursor) {
          const val = cursor.value as CachedQuoteSnapshot | undefined;
          if (!val?.cachedAt || isSnapshotExpired(val.cachedAt, nowMs)) {
            cursor.delete();
          } else {
            retained.push({ key: cursor.key, cachedMs: parseIsoMs(val.cachedAt) });
          }
          cursor.continue();
          return;
        }

        if (retained.length > MAX_QUOTE_CACHE_ENTRIES) {
          retained.sort((a, b) => a.cachedMs - b.cachedMs);
          const toDelete = retained.slice(0, retained.length - MAX_QUOTE_CACHE_ENTRIES);
          for (const item of toDelete) {
            store.delete(item.key);
          }
        }
      };

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Could not cache rates.'));
      tx.onabort = () => reject(tx.error ?? new Error('Caching rates was aborted.'));
    });
  } finally {
    db.close();
  }
}
