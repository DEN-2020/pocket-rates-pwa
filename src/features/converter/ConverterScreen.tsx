import { useEffect, useMemo, useRef, useState } from 'react';
import { CoinGeckoKeylessProvider } from '../../adapters/providers/coingecko';
import { FrankfurterProvider } from '../../adapters/providers/frankfurter';
import { ProviderError } from '../../adapters/providers/types';
import { readPreference, writePreference } from '../../adapters/storage/preferencesDb';
import { readQuoteSnapshot, writeQuoteSnapshot } from '../../adapters/storage/quoteSnapshotsDb';
import { assetCatalog, findAsset, initialAssetIds } from '../../domain/assets/catalog';
import { formatAssetAmount, formatEditableAmount } from '../../domain/assets/format';
import type { Asset } from '../../domain/assets/types';
import {
  CalculatorError,
  MAX_EXPRESSION_LENGTH,
  MAX_NESTING_DEPTH,
  evaluateExpression
} from '../../domain/calculator/evaluateExpression';
import { convertAmount } from '../../domain/conversion/convert';
import { mergeQuoteSnapshots } from '../../domain/conversion/mergeSnapshots';
import type { QuoteSnapshot } from '../../domain/conversion/types';
import {
  formatQuoteTypeLabel,
  getAssetDisplayName,
  useI18n,
  type Translations
} from '../../shared/i18n';
import { AssetIcon } from '../../shared/ui/AssetIcon';
import { ChartIcon, GripIcon, PlusIcon, RefreshIcon } from '../../shared/ui/icons';
import { AssetManagerSheet } from './AssetManagerSheet';
import { CalculatorKeypad } from './CalculatorKeypad';
import { CurrencyReplaceSheet } from './CurrencyReplaceSheet';

const fiatProvider = new FrankfurterProvider();
const cryptoProvider = new CoinGeckoKeylessProvider();
const plainNumberPattern = /^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/;
const binaryOperatorChars = new Set(['+', '-', '−', '*', '×', '/', '÷']);
const layoutPreferenceKey = 'converter-layout-v1';
const quoteCachePrefix = 'frankfurter:USD:';
const longPressMs = 280;
const dragMoveCancelThresholdPx = 10;

interface ConverterLayoutPreference {
  selectedAssetIds: string[];
  activeCode: string;
}

function parsePlainNumber(draft: string): string | null {
  const trimmed = draft.trim();
  if (!plainNumberPattern.test(trimmed)) return null;

  try {
    return evaluateExpression(trimmed).toString();
  } catch {
    return null;
  }
}

function tryEvaluateLiveAmount(draft: string): string | null {
  const trimmed = draft.trim();
  if (!trimmed) return null;

  try {
    return evaluateExpression(trimmed).toString();
  } catch {
    return null;
  }
}

function formatSourceDate(value: string, formatLocale: string): string {
  if (!value) return '';
  if (!value.includes('T')) {
    const parts = value.split('-');
    if (parts.length === 3) {
      const date = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
      if (!Number.isNaN(date.getTime())) {
        return new Intl.DateTimeFormat(formatLocale, {
          month: 'short',
          day: 'numeric',
          timeZone: 'UTC'
        }).format(date);
      }
    }
    return value;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat(formatLocale, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date);
}

function messageForCalculatorError(error: unknown, t: Translations): string {
  if (!(error instanceof CalculatorError)) return t.converter.calc.errGeneric;

  switch (error.code) {
    case 'DIVISION_BY_ZERO':
      return t.converter.calc.errDivZero;
    case 'MISSING_PARENTHESIS':
      return t.converter.calc.errParens;
    case 'TOO_LONG':
      return t.converter.calc.errTooLong(MAX_EXPRESSION_LENGTH);
    case 'TOO_DEEP':
      return t.converter.calc.errTooDeep(MAX_NESTING_DEPTH);
    default:
      return t.converter.calc.errSyntax;
  }
}

function normalizeSelectedIds(ids: readonly string[]): string[] {
  const valid = new Set(assetCatalog.map((asset) => asset.id));
  const unique = [...new Set(ids)].filter((id) => valid.has(id));
  return unique.length >= 2 ? unique : [...initialAssetIds];
}

export function ConverterScreen() {
  const { locale, formatLocale, t } = useI18n();
  const [selectedAssetIds, setSelectedAssetIds] = useState<string[]>([...initialAssetIds]);
  const [activeCode, setActiveCode] = useState('EUR');
  const [amount, setAmount] = useState('100');
  const [expression, setExpression] = useState('100');
  const [calculatorError, setCalculatorError] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<QuoteSnapshot | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'stale' | 'error'>('loading');
  const [cryptoIssue, setCryptoIssue] = useState<'none' | 'unavailable' | 'rate-limit'>('none');
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);
  const [managerOpen, setManagerOpen] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [replacingAssetId, setReplacingAssetId] = useState<string | null>(null);
  const [calculatorCollapsed, setCalculatorCollapsed] = useState(false);

  const longPressTimerRef = useRef<number | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);

  const selectedAssets = useMemo(
    () => selectedAssetIds.map(findAsset).filter((asset): asset is Asset => Boolean(asset)),
    [selectedAssetIds]
  );

  const quoteCodesKey = useMemo(
    () => selectedAssets.map((asset) => asset.id).sort().join(','),
    [selectedAssets]
  );

  const hasCrypto = selectedAssets.some((asset) => asset.kind === 'crypto');
  const hasFiat = selectedAssets.some((asset) => asset.kind === 'fiat');

  useEffect(() => {
    const onBackRequest = (event: Event) => {
      if (replacingAssetId !== null) {
        event.preventDefault();
        setReplacingAssetId(null);
        return;
      }
      if (managerOpen) {
        event.preventDefault();
        setManagerOpen(false);
      }
    };

    window.addEventListener('pocketrates:back-request', onBackRequest);
    return () => window.removeEventListener('pocketrates:back-request', onBackRequest);
  }, [managerOpen, replacingAssetId]);

  useEffect(() => {
    let alive = true;

    void readPreference<ConverterLayoutPreference>(layoutPreferenceKey)
      .then((saved) => {
        if (!alive || !saved) return;

        const normalizedIds = normalizeSelectedIds(saved.selectedAssetIds ?? []);
        setSelectedAssetIds(normalizedIds);

        const normalizedAssets = normalizedIds
          .map(findAsset)
          .filter((asset): asset is Asset => Boolean(asset));

        const requestedActive = normalizedAssets.find((asset) => asset.code === saved.activeCode);
        setActiveCode(requestedActive?.code ?? normalizedAssets[0]?.code ?? 'EUR');
      })
      .catch((error: unknown) => {
        console.warn('Could not restore converter preferences.', error);
      })
      .finally(() => {
        if (alive) setPreferencesLoaded(true);
      });

    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!preferencesLoaded) return;

    void writePreference<ConverterLayoutPreference>(layoutPreferenceKey, {
      selectedAssetIds,
      activeCode
    }).catch((error: unknown) => {
      console.warn('Could not persist converter preferences.', error);
    });
  }, [activeCode, preferencesLoaded, selectedAssetIds]);

  useEffect(() => {
    const controller = new AbortController();
    let alive = true;

    // Reconstruct from the sorted key so changing only visual row order does not hit providers again.
    const requestAssets = quoteCodesKey
      .split(',')
      .map(findAsset)
      .filter((asset): asset is Asset => Boolean(asset));

    const fiatAssets = requestAssets.filter((asset) => asset.kind === 'fiat');
    const cryptoAssets = requestAssets.filter((asset) => asset.kind === 'crypto');
    const fiatCodes = fiatAssets.map((asset) => asset.code).sort();
    const fiatNonBaseCodes = fiatCodes.filter((code) => code !== 'USD');
    const fiatCacheKey = `${quoteCachePrefix}${fiatCodes.join(',')}`;

    setStatus('loading');
    setCryptoIssue('none');

    void (async () => {
      let cachedFiat: QuoteSnapshot | undefined;

      if (fiatNonBaseCodes.length > 0) {
        try {
          cachedFiat = await readQuoteSnapshot(fiatCacheKey);

          if (alive && cachedFiat) {
            setSnapshot(mergeQuoteSnapshots('USD', [{ ...cachedFiat, stale: true }]));
            setStatus('stale');
          }
        } catch (error) {
          console.warn('Could not read cached fiat rates.', error);
        }
      }

      const referenceOnly: QuoteSnapshot = {
        reference: 'USD',
        rates: {},
        source: 'USD reference',
        quoteType: 'reference',
        sourceDate: '',
        fetchedAt: new Date().toISOString(),
        stale: false
      };

      const fiatPromise = fiatNonBaseCodes.length > 0
        ? fiatProvider.getLatest('USD', fiatCodes, controller.signal)
        : Promise.resolve(referenceOnly);

      const cryptoPromise = cryptoAssets.length > 0
        ? cryptoProvider.getLatest(cryptoAssets, controller.signal)
        : Promise.resolve<QuoteSnapshot | null>(null);

      const [fiatResult, cryptoResult] = await Promise.allSettled([fiatPromise, cryptoPromise]);

      if (!alive || controller.signal.aborted) return;

      let usedFallback = false;
      let effectiveFiat: QuoteSnapshot | undefined;

      if (fiatResult.status === 'fulfilled') {
        effectiveFiat = { ...fiatResult.value, stale: false };

        if (fiatNonBaseCodes.length > 0) {
          void writeQuoteSnapshot(fiatCacheKey, effectiveFiat).catch((error: unknown) => {
            console.warn('Could not cache fiat rates.', error);
          });
        }
      } else if (cachedFiat) {
        effectiveFiat = { ...cachedFiat, stale: true };
        usedFallback = true;
      } else {
        console.warn('Fiat rate request failed with no cache fallback.', fiatResult.reason);
      }

      let effectiveCrypto: QuoteSnapshot | null = null;

      if (cryptoResult.status === 'fulfilled') {
        effectiveCrypto = cryptoResult.value;
      } else if (cryptoAssets.length > 0) {
        console.warn('Crypto rate request failed.', cryptoResult.reason);
        usedFallback = true;
        const reason = cryptoResult.reason;
        if (reason instanceof ProviderError && reason.status === 429) {
          setCryptoIssue('rate-limit');
        } else {
          setCryptoIssue('unavailable');
        }
      }

      const available = [effectiveFiat, effectiveCrypto].filter(
        (candidate): candidate is QuoteSnapshot => Boolean(candidate)
      );

      if (available.length === 0) {
        setSnapshot(null);
        setStatus('error');
        return;
      }

      const merged = mergeQuoteSnapshots('USD', available);
      setSnapshot(merged);

      const expectedProvidersSucceeded =
        fiatResult.status === 'fulfilled' &&
        (cryptoAssets.length === 0 || cryptoResult.status === 'fulfilled');

      setStatus(expectedProvidersSucceeded && !usedFallback && !merged.stale ? 'ready' : 'stale');
    })();

    return () => {
      alive = false;
      controller.abort();
    };
  }, [quoteCodesKey, refreshVersion]);

  useEffect(() => {
    const refreshWhenOnline = () => setRefreshVersion((current) => current + 1);
    window.addEventListener('online', refreshWhenOnline);
    return () => window.removeEventListener('online', refreshWhenOnline);
  }, []);

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current !== null) {
        window.clearTimeout(longPressTimerRef.current);
      }
    };
  }, []);

  const rows = useMemo(() => {
    return selectedAssets.map((asset) => {
      if (!snapshot) {
        return {
          asset,
          rawValue: asset.code === activeCode ? amount : null,
          displayValue: asset.code === activeCode ? formatAssetAmount(amount, asset, formatLocale) : '—'
        };
      }

      try {
        const rawValue = convertAmount(amount || '0', activeCode, asset.code, snapshot)
          .toSignificantDigits(18)
          .toString();

        return {
          asset,
          rawValue,
          displayValue: formatAssetAmount(rawValue, asset, formatLocale)
        };
      } catch {
        return {
          asset,
          rawValue: asset.code === activeCode ? amount : null,
          displayValue: asset.code === activeCode ? formatAssetAmount(amount, asset, formatLocale) : '—'
        };
      }
    });
  }, [activeCode, amount, formatLocale, selectedAssets, snapshot]);

  const applyUserExpression = (nextExpression: string) => {
    setExpression(nextExpression);
    const live = tryEvaluateLiveAmount(nextExpression);
    if (live !== null) {
      setAmount(live);
    }
  };

  const activateAsset = (asset: Asset, rawValue: string | null) => {
    if (draggingId) return;

    setCalculatorError(null);
    setCalculatorCollapsed(false);

    if (asset.code === activeCode) {
      return;
    }

    setActiveCode(asset.code);

    if (rawValue !== null) {
      // Preserve full internal precision in `amount` so switching active rows does not cause rounding drift,
      // while presenting a clean human-editable decimal in `expression`.
      setAmount(rawValue);
      setExpression(formatEditableAmount(rawValue, asset));
    }
  };

  const replaceAsset = (replacement: Asset) => {
    if (!replacingAssetId) return;

    const previous = findAsset(replacingAssetId);

    setSelectedAssetIds((current) =>
      current.map((id) => (id === replacingAssetId ? replacement.id : id))
    );

    if (previous?.code === activeCode) {
      setActiveCode(replacement.code);
    }

    setReplacingAssetId(null);
  };

  const openAssetChart = (asset: Asset) => {
    const activeAsset = selectedAssets.find((candidate) => candidate.code === activeCode);
    if (!activeAsset || activeAsset.kind !== 'fiat' || asset.kind !== 'fiat') return;

    const quote =
      asset.code !== activeCode
        ? asset.code
        : selectedAssets.find((candidate) => candidate.kind === 'fiat' && candidate.code !== activeCode)?.code;

    if (!quote) return;

    window.location.hash = `#/charts?base=${encodeURIComponent(activeCode)}&quote=${encodeURIComponent(quote)}`;
  };

  const appendToken = (token: string) => {
    setCalculatorError(null);

    const computeNext = (current: string): string => {
      if (current.length >= MAX_EXPRESSION_LENGTH) return current;

      if (current === '0' && /^\d$/.test(token)) {
        return token;
      }

      if (token === '.') {
        // Prevent multiple decimal points in the same number segment
        const tailNumber = current.split(/[+\-−*×/÷()%]/).at(-1) ?? '';
        if (tailNumber.includes('.') || tailNumber.includes(',')) {
          return current;
        }
        if (tailNumber === '') {
          return `${current}0.`.slice(0, MAX_EXPRESSION_LENGTH);
        }
      }

      if (binaryOperatorChars.has(token)) {
        const lastChar = current.slice(-1);
        if (binaryOperatorChars.has(lastChar)) {
          // Replace trailing operator instead of stacking invalid binary operators
          if (current.length === 1 && (lastChar === '-' || lastChar === '−')) {
            return current;
          }
          return `${current.slice(0, -1)}${token}`;
        }
      }

      return `${current}${token}`.slice(0, MAX_EXPRESSION_LENGTH);
    };

    const next = computeNext(expression);
    applyUserExpression(next);
  };

  const calculate = () => {
    try {
      const result = evaluateExpression(expression).toString();
      const activeAsset = selectedAssets.find((a) => a.code === activeCode);
      setAmount(result);
      setExpression(activeAsset ? formatEditableAmount(result, activeAsset) : result);
      setCalculatorError(null);
    } catch (error) {
      setCalculatorError(messageForCalculatorError(error, t));
    }
  };

  const toggleSign = () => {
    setCalculatorError(null);
    const trimmed = expression.trim();

    if (!trimmed || trimmed === '0') return;

    const numeric = parsePlainNumber(trimmed);
    if (numeric !== null) {
      const next = trimmed.startsWith('-') ? trimmed.slice(1) || '0' : `-${trimmed}`;
      applyUserExpression(next);
      return;
    }

    const next = `-(${trimmed})`.slice(0, MAX_EXPRESSION_LENGTH);
    applyUserExpression(next);
  };

  const addAsset = (asset: Asset) => {
    setSelectedAssetIds((current) => (current.includes(asset.id) ? current : [...current, asset.id]));
  };

  const removeAsset = (assetId: string) => {
    setSelectedAssetIds((current) => {
      if (current.length <= 2) return current;

      const removedAsset = findAsset(assetId);
      const next = current.filter((id) => id !== assetId);

      if (removedAsset?.code === activeCode) {
        const first = next.map(findAsset).find((asset): asset is Asset => Boolean(asset));
        const firstRow = rows.find((row) => row.asset.id === first?.id);

        if (first && firstRow?.rawValue !== null && firstRow?.rawValue !== undefined) {
          setActiveCode(first.code);
          setAmount(firstRow.rawValue);
          setExpression(formatEditableAmount(firstRow.rawValue, first));
        } else if (first) {
          setActiveCode(first.code);
        }
      }

      return next;
    });
  };

  const moveAsset = (assetId: string, direction: -1 | 1) => {
    setSelectedAssetIds((current) => {
      const index = current.indexOf(assetId);
      const nextIndex = index + direction;
      if (index < 0 || nextIndex < 0 || nextIndex >= current.length) return current;

      const next = [...current];
      const currentItem = next[index];
      const targetItem = next[nextIndex];
      if (currentItem === undefined || targetItem === undefined) return current;

      next[index] = targetItem;
      next[nextIndex] = currentItem;
      return next;
    });
  };

  const moveAssetTo = (assetId: string, targetId: string) => {
    if (assetId === targetId) return;

    setSelectedAssetIds((current) => {
      const from = current.indexOf(assetId);
      const to = current.indexOf(targetId);
      if (from < 0 || to < 0 || from === to) return current;

      const next = [...current];
      const [moved] = next.splice(from, 1);
      if (!moved) return current;
      next.splice(to, 0, moved);
      return next;
    });
  };

  const clearLongPressTimer = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handleGripPointerDown = (assetId: string, event: React.PointerEvent<HTMLButtonElement>) => {
    clearLongPressTimer();
    pointerIdRef.current = event.pointerId;
    pointerStartRef.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);

    longPressTimerRef.current = window.setTimeout(() => {
      setDraggingId(assetId);
      navigator.vibrate?.(12);
      longPressTimerRef.current = null;
    }, longPressMs);
  };

  const handleGripPointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (pointerIdRef.current !== event.pointerId) return;

    if (!draggingId) {
      if (pointerStartRef.current && longPressTimerRef.current !== null) {
        const dx = Math.abs(event.clientX - pointerStartRef.current.x);
        const dy = Math.abs(event.clientY - pointerStartRef.current.y);
        if (dx > dragMoveCancelThresholdPx || dy > dragMoveCancelThresholdPx) {
          clearLongPressTimer();
        }
      }
      return;
    }

    event.preventDefault();
    const hit = document.elementFromPoint(event.clientX, event.clientY);
    const row = hit?.closest<HTMLElement>('[data-asset-id]');
    const targetId = row?.dataset.assetId;

    if (targetId) moveAssetTo(draggingId, targetId);
  };

  const stopGripInteraction = (event: React.PointerEvent<HTMLButtonElement>) => {
    clearLongPressTimer();

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    pointerIdRef.current = null;
    pointerStartRef.current = null;
    setDraggingId(null);
  };

  const renderMetadataLine = () => {
    if (!snapshot) {
      return status === 'error' ? t.converter.ratesUnavailable : t.converter.loadingRates;
    }

    const segments: string[] = [];

    if (hasFiat && snapshot.fiatMeta) {
      const fiatMeta = snapshot.fiatMeta;
      const dateStr = fiatMeta.sourceDate ? ` · ${formatSourceDate(fiatMeta.sourceDate, formatLocale)}` : '';
      const staleStr = fiatMeta.stale ? ` · ${t.converter.cachedTag}` : '';
      segments.push(
        `Frankfurter (${formatQuoteTypeLabel(fiatMeta.quoteType, locale)}${dateStr}${staleStr})`
      );
    } else if (hasFiat) {
      segments.push('USD');
    }

    if (hasCrypto && snapshot.cryptoMeta) {
      const cryptoMeta = snapshot.cryptoMeta;
      const dateStr = cryptoMeta.sourceDate ? ` · ${formatSourceDate(cryptoMeta.sourceDate, formatLocale)}` : '';
      const staleStr = cryptoMeta.stale ? ` · ${t.converter.cachedTag}` : '';
      segments.push(
        `CoinGecko (${formatQuoteTypeLabel(cryptoMeta.quoteType, locale)}${dateStr}${staleStr})`
      );
    } else if (hasCrypto && status !== 'loading') {
      segments.push(
        cryptoIssue === 'rate-limit' ? t.converter.cryptoRateLimited : t.converter.cryptoUnavailable
      );
    }

    return segments.join(' · ');
  };

  return (
    <main className="screen converter-screen">
      <header className="topbar compact-topbar">
        <div className="title-block">
          <small>Pocket Rates</small>
          <h1>{t.converter.title}</h1>
        </div>

        <div className="topbar-actions">
          <span className={`status status-${status}`} role="status" aria-label={`Rates ${status}`} />
          <button
            className="icon-button refresh-button"
            type="button"
            onClick={() => setRefreshVersion((current) => current + 1)}
            aria-label={t.converter.refreshAria}
            disabled={status === 'loading'}
          >
            <RefreshIcon />
          </button>
          <button
            className="icon-button"
            type="button"
            onClick={() => setManagerOpen(true)}
            aria-label={t.converter.manageAria}
          >
            <PlusIcon />
          </button>
        </div>
      </header>

      <p className="meta converter-meta">
        <span>{renderMetadataLine()}</span>
        {hasCrypto && (
          <>
            {' · '}
            <a className="provider-attribution" href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">
              Powered by CoinGecko
            </a>
          </>
        )}
      </p>

      <section className="currency-viewport" aria-label={t.converter.currenciesAria}>
        <div className="currency-list glass-surface">
          {rows.map(({ asset, rawValue, displayValue }) => {
            const active = asset.code === activeCode;
            const dragging = draggingId === asset.id;
            const localizedName = getAssetDisplayName(asset, locale);

            return (
              <div
                className={`currency-row ${active ? 'is-active' : ''} ${dragging ? 'is-dragging' : ''}`}
                key={asset.id}
                data-asset-id={asset.id}
              >
                <button
                  className="currency-drag-handle"
                  type="button"
                  aria-label={t.converter.reorderAria(asset.code)}
                  onContextMenu={(event) => event.preventDefault()}
                  onPointerDown={(event) => handleGripPointerDown(asset.id, event)}
                  onPointerMove={handleGripPointerMove}
                  onPointerUp={stopGripInteraction}
                  onPointerCancel={stopGripInteraction}
                >
                  <GripIcon />
                </button>

                <button
                  className="currency-select"
                  type="button"
                  onClick={() => setReplacingAssetId(asset.id)}
                  title={t.converter.changeCurrencyAria(asset.code)}
                >
                  <AssetIcon asset={asset} />
                  <span className="currency-select-text">
                    <strong>{asset.code}</strong>
                    <small>{localizedName}</small>
                  </span>
                </button>

                {active ? (
                  <button
                    className="editable-amount"
                    type="button"
                    onClick={() => {
                      setCalculatorCollapsed(false);
                      activateAsset(asset, rawValue);
                    }}
                    aria-label={t.converter.editAmountAria(asset.code, expression)}
                  >
                    <span className="editable-value-wrap">
                      <span className="editable-value">{expression}</span>
                      <span className="editable-caret" aria-hidden="true" />
                    </span>
                  </button>
                ) : (
                  <button
                    className="currency-amount-button"
                    type="button"
                    onClick={() => activateAsset(asset, rawValue)}
                    aria-label={t.converter.useAmountAsInputAria(displayValue, asset.code)}
                    title={rawValue ?? undefined}
                  >
                    {displayValue}
                  </button>
                )}

                <button
                  className="row-chart-button"
                  type="button"
                  onClick={() => openAssetChart(asset)}
                  disabled={
                    asset.kind !== 'fiat' ||
                    selectedAssets.find((candidate) => candidate.code === activeCode)?.kind !== 'fiat'
                  }
                  aria-label={t.converter.openChartAria(asset.code)}
                >
                  <ChartIcon />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <section className="calculator-dock">
        {calculatorError && (
          <div className="calculator-feedback has-error" aria-live="polite">
            {calculatorError}
          </div>
        )}

        <CalculatorKeypad
          collapsed={calculatorCollapsed}
          onToggleCollapsed={() => setCalculatorCollapsed((current) => !current)}
          onToken={appendToken}
          onClear={() => {
            setExpression('0');
            setAmount('0');
            setCalculatorError(null);
          }}
          onBackspace={() => {
            setCalculatorError(null);
            const next = expression.length <= 1 ? '0' : expression.slice(0, -1);
            applyUserExpression(next);
          }}
          onToggleSign={toggleSign}
          onEquals={calculate}
        />
      </section>

      {replacingAssetId && findAsset(replacingAssetId) && (
        <CurrencyReplaceSheet
          currentAsset={findAsset(replacingAssetId) as Asset}
          selectedAssets={selectedAssets}
          onClose={() => setReplacingAssetId(null)}
          onChoose={replaceAsset}
        />
      )}

      {managerOpen && (
        <AssetManagerSheet
          selectedAssets={selectedAssets}
          onClose={() => setManagerOpen(false)}
          onAdd={addAsset}
          onRemove={removeAsset}
          onMove={moveAsset}
        />
      )}
    </main>
  );
}
