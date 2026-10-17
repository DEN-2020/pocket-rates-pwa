import Decimal from 'decimal.js-light';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { FrankfurterProvider } from '../../adapters/providers/frankfurter';
import { readHistoricalSeries, writeHistoricalSeries } from '../../adapters/storage/historySeriesDb';
import { assetCatalog } from '../../domain/assets/catalog';
import { historyPeriods, resolveHistoryPeriod, type HistoryPeriod } from '../../domain/history/periods';
import type { HistoricalSeries } from '../../domain/history/types';
import { useI18n } from '../../shared/i18n';
import { AssetIcon } from '../../shared/ui/AssetIcon';
import { RefreshIcon, SwapIcon } from '../../shared/ui/icons';

const RateChart = lazy(() => import('./RateChart'));
const provider = new FrankfurterProvider();
const fiatAssets = assetCatalog.filter((asset) => asset.kind === 'fiat');

function formatRate(value: string | null, formatLocale: string): string {
  if (!value) return '—';

  try {
    const decimal = new Decimal(value);
    const numeric = Number(decimal.toSignificantDigits(8).toString());

    if (!Number.isFinite(numeric)) return decimal.toSignificantDigits(8).toString();

    return new Intl.NumberFormat(formatLocale, {
      maximumFractionDigits: Math.abs(numeric) < 1 ? 6 : 4
    }).format(numeric);
  } catch {
    return '—';
  }
}

function initialPair(): { base: string; quote: string } {
  const query = window.location.hash.split('?')[1] ?? '';
  const params = new URLSearchParams(query);
  const requestedBase = params.get('base')?.toUpperCase();
  const requestedQuote = params.get('quote')?.toUpperCase();
  const validCodes = new Set(fiatAssets.map((asset) => asset.code));

  return {
    base: requestedBase && validCodes.has(requestedBase) ? requestedBase : 'EUR',
    quote: requestedQuote && validCodes.has(requestedQuote) && requestedQuote !== requestedBase
      ? requestedQuote
      : 'EGP'
  };
}

export function ChartsScreen() {
  const { formatLocale, t } = useI18n();
  const initial = initialPair();
  const [base, setBase] = useState(initial.base);
  const [quote, setQuote] = useState(initial.quote);
  const [period, setPeriod] = useState<HistoryPeriod>('1y');
  const [series, setSeries] = useState<HistoricalSeries | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'stale' | 'error'>('loading');
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let alive = true;
    const resolved = resolveHistoryPeriod(period);
    const cacheKey = `frankfurter:${base}:${quote}:${resolved.from}:${resolved.to}:${resolved.grouping}`;

    setSeries(null);
    setStatus('loading');

    void (async () => {
      let cached: HistoricalSeries | undefined;

      try {
        cached = await readHistoricalSeries(cacheKey);
        if (alive && cached) {
          setSeries(cached);
          setStatus('stale');
        }
      } catch (error) {
        console.warn('Could not read cached chart history.', error);
      }

      try {
        const next = await provider.getHistory(
          {
            base,
            quote,
            from: resolved.from,
            to: resolved.to,
            grouping: resolved.grouping
          },
          controller.signal
        );

        if (!alive) return;

        setSeries(next);
        setStatus('ready');

        void writeHistoricalSeries(cacheKey, next).catch((error: unknown) => {
          console.warn('Could not cache chart history.', error);
        });
      } catch (error) {
        if (!controller.signal.aborted && alive) {
          console.warn('Chart history network fetch failed.', error);
          setStatus(cached ? 'stale' : 'error');
        }
      }
    })();

    return () => {
      alive = false;
      controller.abort();
    };
  }, [base, period, quote, refreshVersion]);

  const stats = useMemo(() => {
    if (!series || series.points.length === 0) {
      return { current: null, min: null, max: null, change: null };
    }

    let min = new Decimal(series.points[0]?.value ?? '0');
    let max = min;
    const first = min;
    let last = min;

    for (const point of series.points) {
      const value = new Decimal(point.value);
      if (value.lessThan(min)) min = value;
      if (value.greaterThan(max)) max = value;
      last = value;
    }

    const change = first.isZero()
      ? null
      : last.minus(first).div(first).mul(100);

    return {
      current: last.toString(),
      min: min.toString(),
      max: max.toString(),
      change: change?.toDecimalPlaces(2).toString() ?? null
    };
  }, [series]);

  const swapPair = () => {
    setBase(quote);
    setQuote(base);
  };

  const changeBase = (next: string) => {
    if (next === quote) {
      setQuote(base);
    }
    setBase(next);
  };

  const changeQuote = (next: string) => {
    if (next === base) {
      setBase(quote);
    }
    setQuote(next);
  };

  const baseAsset = fiatAssets.find((asset) => asset.code === base) ?? fiatAssets[0];
  const quoteAsset = fiatAssets.find((asset) => asset.code === quote) ?? fiatAssets[1];

  return (
    <main className="screen chart-screen compact-data-screen">
      <header className="topbar">
        <div>
          <small>Pocket Rates</small>
          <h1>{t.charts.title}</h1>
        </div>
        <div className="topbar-actions">
          <span className={`status status-${status}`} role="status" aria-label={`Chart data ${status}`} />
          <button
            className="icon-button refresh-button"
            type="button"
            onClick={() => setRefreshVersion((current) => current + 1)}
            aria-label={t.charts.refreshAria}
            disabled={status === 'loading'}
          >
            <RefreshIcon />
          </button>
        </div>
      </header>

      <section className="pair-card" aria-label={t.charts.pairAria}>
        <label>
          <span>{t.charts.from}</span>
          <div className="pair-select-box">
            {baseAsset && <AssetIcon asset={baseAsset} className="is-compact" />}
            <select value={base} onChange={(event) => changeBase(event.target.value)}>
              {fiatAssets.map((asset) => (
                <option value={asset.code} key={asset.id}>
                  {asset.code}
                </option>
              ))}
            </select>
          </div>
        </label>

        <button className="swap-button" type="button" onClick={swapPair} aria-label={t.charts.swapAria}>
          <SwapIcon />
        </button>

        <label>
          <span>{t.charts.to}</span>
          <div className="pair-select-box">
            {quoteAsset && <AssetIcon asset={quoteAsset} className="is-compact" />}
            <select value={quote} onChange={(event) => changeQuote(event.target.value)}>
              {fiatAssets.map((asset) => (
                <option value={asset.code} key={asset.id}>
                  {asset.code}
                </option>
              ))}
            </select>
          </div>
        </label>
      </section>

      <div className="period-strip" aria-label={t.charts.periodAria}>
        {historyPeriods.map((candidate) => (
          <button
            type="button"
            key={candidate}
            className={candidate === period ? 'is-selected' : ''}
            onClick={() => setPeriod(candidate)}
          >
            {t.charts.periodLabels[candidate] ?? candidate.toUpperCase()}
          </button>
        ))}
      </div>

      <section className="chart-card">
        <div className="chart-heading">
          <div>
            <small>1 {base}</small>
            <strong>{formatRate(stats.current, formatLocale)} {quote}</strong>
          </div>
          {stats.change !== null && (
            <span className={new Decimal(stats.change).isNegative() ? 'change-negative' : 'change-positive'}>
              {new Decimal(stats.change).isPositive() ? '+' : ''}{stats.change}%
            </span>
          )}
        </div>

        {status === 'loading' && !series && <div className="chart-placeholder">{t.charts.loading}</div>}
        {status === 'error' && <div className="chart-placeholder">{t.charts.error}</div>}
        {(status === 'ready' || status === 'stale') && series && series.points.length === 0 && (
          <div className="chart-placeholder">{t.charts.empty}</div>
        )}
        {(status === 'ready' || status === 'stale') && series && series.points.length > 0 && (
          <>
            {status === 'stale' && <div className="cached-banner">{t.charts.cachedBanner}</div>}
            <Suspense fallback={<div className="chart-placeholder">{t.charts.loadingChart}</div>}>
              <RateChart points={series.points} ariaLabel={t.charts.chartAria} />
            </Suspense>
          </>
        )}

        <div className="chart-stats">
          <div><small>{t.charts.low}</small><strong>{formatRate(stats.min, formatLocale)}</strong></div>
          <div><small>{t.charts.high}</small><strong>{formatRate(stats.max, formatLocale)}</strong></div>
          <div><small>{t.charts.points}</small><strong>{series?.points.length ?? '—'}</strong></div>
        </div>

        <p className="chart-meta">
          {series?.actualFrom && series.actualTo
            ? `${series.actualFrom} → ${series.actualTo} · ${t.charts.groupingLabels[series.grouping] ?? series.grouping} · Frankfurter`
            : t.charts.defaultMeta}
        </p>
        <p className="chart-attribution">
          {t.charts.attributionPrefix} <a href="https://www.tradingview.com/" target="_blank" rel="noreferrer">TradingView</a>.
        </p>
      </section>
    </main>
  );
}
