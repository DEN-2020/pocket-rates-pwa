export type QuoteType = 'reference' | 'blended' | 'bank' | 'market' | 'custom' | 'mixed';

export type QuoteDomain = 'fiat' | 'crypto';

export interface SourceMetadata {
  domain: QuoteDomain;
  source: string;
  quoteType: QuoteType;
  sourceDate: string;
  fetchedAt: string;
  stale: boolean;
}

export interface QuoteSnapshot {
  reference: string;
  rates: Record<string, string>;
  source: string;
  quoteType: QuoteType;
  sourceDate: string;
  fetchedAt: string;
  domain?: QuoteDomain;
  stale?: boolean;
  fiatMeta?: SourceMetadata;
  cryptoMeta?: SourceMetadata;
  sources?: Record<string, SourceMetadata>;
}
