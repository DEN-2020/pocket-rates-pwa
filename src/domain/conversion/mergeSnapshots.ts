import type { QuoteDomain, QuoteSnapshot, SourceMetadata } from './types';

function inferDomain(snapshot: QuoteSnapshot): QuoteDomain | null {
  if (snapshot.domain) return snapshot.domain;

  const lowerSource = snapshot.source.toLowerCase();
  if (lowerSource === 'usd reference') return null;
  if (lowerSource.includes('coingecko') || snapshot.quoteType === 'market') return 'crypto';
  if (
    lowerSource.includes('frankfurter') ||
    snapshot.quoteType === 'reference' ||
    snapshot.quoteType === 'blended' ||
    snapshot.quoteType === 'bank'
  ) {
    return 'fiat';
  }

  return null;
}

function toTimestampMs(value: string): number | null {
  if (!value) return null;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? null : parsed;
}

function pickOlderDate(current: string, candidate: string): string {
  if (!candidate) return current;
  if (!current) return candidate;

  const currentMs = toTimestampMs(current);
  const candidateMs = toTimestampMs(candidate);

  if (currentMs !== null && candidateMs !== null) {
    return candidateMs < currentMs ? candidate : current;
  }

  return candidate < current ? candidate : current;
}

export function mergeQuoteSnapshots(
  reference: string,
  snapshots: readonly QuoteSnapshot[]
): QuoteSnapshot {
  const normalizedReference = reference.toUpperCase();
  const relevant = snapshots.filter(
    (snapshot) => snapshot.reference.toUpperCase() === normalizedReference
  );

  const rates: Record<string, string> = {};
  const sourceNames = new Set<string>();
  const sourcesMap: Record<string, SourceMetadata> = {};
  let fiatMeta: SourceMetadata | undefined;
  let cryptoMeta: SourceMetadata | undefined;
  let conservativeSourceDate = '';
  let conservativeFetchedAt = '';
  let anyStale = false;

  for (const snapshot of relevant) {
    Object.assign(rates, snapshot.rates);
    sourceNames.add(snapshot.source);

    if (snapshot.sources) {
      Object.assign(sourcesMap, snapshot.sources);
    }
    if (snapshot.fiatMeta) {
      fiatMeta = snapshot.fiatMeta;
    }
    if (snapshot.cryptoMeta) {
      cryptoMeta = snapshot.cryptoMeta;
    }

    const domain = inferDomain(snapshot);
    const isStale = Boolean(snapshot.stale);
    if (isStale) anyStale = true;

    if (domain) {
      const meta: SourceMetadata = {
        domain,
        source: snapshot.source,
        quoteType: snapshot.quoteType,
        sourceDate: snapshot.sourceDate,
        fetchedAt: snapshot.fetchedAt,
        stale: isStale
      };

      sourcesMap[snapshot.source] = meta;
      if (domain === 'fiat') {
        fiatMeta = meta;
      } else if (domain === 'crypto') {
        cryptoMeta = meta;
      }
    }

    // Track conservative (oldest) date at top-level so an older fiat snapshot
    // is never disguised as fresh merely because a crypto quote was fetched recently.
    conservativeSourceDate = pickOlderDate(conservativeSourceDate, snapshot.sourceDate);
    conservativeFetchedAt = pickOlderDate(conservativeFetchedAt, snapshot.fetchedAt);
  }

  if (fiatMeta?.stale || cryptoMeta?.stale) {
    anyStale = true;
  }

  return {
    reference: normalizedReference,
    rates,
    source: [...sourceNames].join(' + '),
    quoteType: relevant.length > 1 ? 'mixed' : relevant[0]?.quoteType ?? 'reference',
    sourceDate: fiatMeta?.sourceDate || conservativeSourceDate,
    fetchedAt: conservativeFetchedAt || new Date().toISOString(),
    stale: anyStale,
    fiatMeta,
    cryptoMeta,
    sources: Object.keys(sourcesMap).length > 0 ? sourcesMap : undefined
  };
}
