import type { HistoricalSeries } from '../../domain/history/types';
import { openPocketRatesDb, STORES } from './db';

/**
 * Cache retention & freshness policy for Frankfurter historical series:
 * - Freshness window: 12 hours.
 * - Maximum retention: 14 days (expired entries are deleted automatically).
 * - Maximum entries: 40 series (oldest evicted first).
 */
export const HISTORY_FRESH_TTL_MS = 12 * 60 * 60 * 1000;
export const HISTORY_MAX_RETENTION_MS = 14 * 24 * 60 * 60 * 1000;
export const MAX_HISTORY_CACHE_ENTRIES = 40;

interface CachedHistoricalSeries {
  series: HistoricalSeries;
  cachedAt: string;
}

function parseIsoMs(iso: string | undefined): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? 0 : ms;
}

export function isHistoryExpired(cachedAt: string, nowMs = Date.now()): boolean {
  const cachedMs = parseIsoMs(cachedAt);
  if (cachedMs === 0) return true;
  return nowMs - cachedMs > HISTORY_MAX_RETENTION_MS;
}

export async function readHistoricalSeries(
  key: string,
  nowMs = Date.now()
): Promise<HistoricalSeries | undefined> {
  const db = await openPocketRatesDb();

  try {
    return await new Promise<HistoricalSeries | undefined>((resolve, reject) => {
      const tx = db.transaction(STORES.historySeries, 'readonly');
      const store = tx.objectStore(STORES.historySeries);
      const request = store.get(key);

      request.onsuccess = () => {
        const cached = request.result as CachedHistoricalSeries | undefined;
        if (cached?.series && !isHistoryExpired(cached.cachedAt, nowMs)) {
          resolve(cached.series);
          return;
        }

        // Fallback if calendar date rolled over while offline: match same provider:base:quote and grouping
        const parts = key.split(':');
        if (parts.length < 6) {
          resolve(undefined);
          return;
        }
        const pairPrefix = `${parts[0]}:${parts[1]}:${parts[2]}:`;
        const groupingSuffix = `:${parts.at(-1)}`;
        const cursorReq = store.openCursor();
        let bestMatch: CachedHistoricalSeries | undefined;

        cursorReq.onsuccess = () => {
          const cursor = cursorReq.result;
          if (cursor) {
            const k = String(cursor.key);
            const val = cursor.value as CachedHistoricalSeries | undefined;
            if (
              k.startsWith(pairPrefix) &&
              k.endsWith(groupingSuffix) &&
              val?.series &&
              !isHistoryExpired(val.cachedAt, nowMs)
            ) {
              if (!bestMatch || parseIsoMs(val.cachedAt) > parseIsoMs(bestMatch.cachedAt)) {
                bestMatch = val;
              }
            }
            cursor.continue();
            return;
          }

          resolve(bestMatch?.series);
        };

        cursorReq.onerror = () => resolve(undefined);
      };
      request.onerror = () => reject(request.error ?? new Error('Could not read chart cache.'));
    });
  } finally {
    db.close();
  }
}

export async function writeHistoricalSeries(
  key: string,
  series: HistoricalSeries,
  nowMs = Date.now()
): Promise<void> {
  const db = await openPocketRatesDb();

  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORES.historySeries, 'readwrite');
      const store = tx.objectStore(STORES.historySeries);

      store.put(
        {
          series,
          cachedAt: new Date(nowMs).toISOString()
        } satisfies CachedHistoricalSeries,
        key
      );

      // Prune expired and excess entries within the same transaction
      const cursorReq = store.openCursor();
      const retained: { key: IDBValidKey; cachedMs: number }[] = [];

      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (cursor) {
          const val = cursor.value as CachedHistoricalSeries | undefined;
          if (!val?.cachedAt || isHistoryExpired(val.cachedAt, nowMs)) {
            cursor.delete();
          } else {
            retained.push({ key: cursor.key, cachedMs: parseIsoMs(val.cachedAt) });
          }
          cursor.continue();
          return;
        }

        if (retained.length > MAX_HISTORY_CACHE_ENTRIES) {
          retained.sort((a, b) => a.cachedMs - b.cachedMs);
          const toDelete = retained.slice(0, retained.length - MAX_HISTORY_CACHE_ENTRIES);
          for (const item of toDelete) {
            store.delete(item.key);
          }
        }
      };

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Could not cache chart history.'));
      tx.onabort = () => reject(tx.error ?? new Error('Caching chart history was aborted.'));
    });
  } finally {
    db.close();
  }
}
