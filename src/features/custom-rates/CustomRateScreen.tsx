import Decimal from 'decimal.js-light';
import { useEffect, useMemo, useState } from 'react';
import { readPreference, writePreference } from '../../adapters/storage/preferencesDb';
import { assetCatalog } from '../../domain/assets/catalog';
import { convertWithCustomRate } from '../../domain/customRates/convertCustomRate';
import { useI18n } from '../../shared/i18n';
import { AssetIcon } from '../../shared/ui/AssetIcon';
import { SwapIcon } from '../../shared/ui/icons';

Decimal.set({ precision: 28, toExpNeg: -40, toExpPos: 40 });

const fiatAssets = assetCatalog.filter((asset) => asset.kind === 'fiat');
const validFiatCodes = new Set(fiatAssets.map((asset) => asset.code));
const preferenceKey = 'custom-rate-v1';

interface SavedCustomRate {
  base: string;
  quote: string;
  rate: string;
  amount: string;
}

function sanitizeNumber(value: string): string {
  return value.replace(',', '.').replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1').slice(0, 32);
}

function formatManualNumber(
  value: string | null,
  formatLocale: string,
  maximumFractionDigits = 6
): string {
  if (!value) return '—';

  try {
    const decimal = new Decimal(value);
    if (decimal.isZero()) return '0';

    const rounded = decimal.toDecimalPlaces(maximumFractionDigits, Decimal.ROUND_HALF_UP);
    const effective = rounded.isZero()
      ? decimal.toSignificantDigits(6, Decimal.ROUND_HALF_UP)
      : rounded;

    if (effective.abs().greaterThanOrEqualTo('1000000000000000')) {
      return effective.toString();
    }

    const numeric = Number(effective.toString());
    if (!Number.isFinite(numeric)) return effective.toString();

    const [, frac = ''] = effective.abs().toString().split('.');

    return new Intl.NumberFormat(formatLocale, {
      useGrouping: true,
      maximumFractionDigits: Math.max(maximumFractionDigits, Math.min(frac.length, 10))
    }).format(numeric);
  } catch {
    return '—';
  }
}

export function CustomRateScreen() {
  const { formatLocale, t } = useI18n();
  const [base, setBase] = useState('EUR');
  const [quote, setQuote] = useState('EGP');
  const [rate, setRate] = useState('52.5');
  const [amount, setAmount] = useState('100');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;

    void readPreference<SavedCustomRate>(preferenceKey)
      .then((saved) => {
        if (!alive || !saved) return;
        const nextBase = typeof saved.base === 'string' && validFiatCodes.has(saved.base) ? saved.base : 'EUR';
        const nextQuote =
          typeof saved.quote === 'string' && validFiatCodes.has(saved.quote) && saved.quote !== nextBase
            ? saved.quote
            : nextBase === 'EGP'
              ? 'EUR'
              : 'EGP';

        setBase(nextBase);
        setQuote(nextQuote);
        if (typeof saved.rate === 'string') setRate(sanitizeNumber(saved.rate) || '52.5');
        if (typeof saved.amount === 'string') setAmount(sanitizeNumber(saved.amount) || '100');
      })
      .catch((error: unknown) => {
        console.warn('Could not restore custom rate preferences.', error);
      })
      .finally(() => {
        if (alive) setLoaded(true);
      });

    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!loaded) return;

    void writePreference<SavedCustomRate>(preferenceKey, {
      base,
      quote,
      rate,
      amount
    }).catch((error: unknown) => {
      console.warn('Could not persist custom rate preferences.', error);
    });
  }, [amount, base, loaded, quote, rate]);

  const result = useMemo(() => {
    try {
      if (!amount || !rate) return null;
      return convertWithCustomRate(amount, 'base-to-quote', rate).toSignificantDigits(16).toString();
    } catch {
      return null;
    }
  }, [amount, rate]);

  const reverse = useMemo(() => {
    try {
      if (!rate) return null;
      return convertWithCustomRate('1', 'quote-to-base', rate).toSignificantDigits(10).toString();
    } catch {
      return null;
    }
  }, [rate]);

  const swap = () => {
    const nextBase = quote;
    const nextQuote = base;

    if (reverse) {
      setRate(reverse);
    }

    setBase(nextBase);
    setQuote(nextQuote);
  };

  const changeBase = (next: string) => {
    if (next === quote) setQuote(base);
    setBase(next);
  };

  const changeQuote = (next: string) => {
    if (next === base) setBase(quote);
    setQuote(next);
  };

  const baseAsset = fiatAssets.find((asset) => asset.code === base) ?? fiatAssets[0];
  const quoteAsset = fiatAssets.find((asset) => asset.code === quote) ?? fiatAssets[1];

  return (
    <main className="screen custom-rate-screen">
      <header className="topbar">
        <div>
          <small>Pocket Rates</small>
          <h1>{t.customRate.title}</h1>
        </div>
      </header>

      <section className="custom-rate-card">
        <div className="custom-pair-row">
          <label>
            <span>{t.customRate.from}</span>
            <div className="pair-select-box">
              {baseAsset && <AssetIcon asset={baseAsset} className="is-compact" />}
              <select value={base} onChange={(event) => changeBase(event.target.value)}>
                {fiatAssets.map((asset) => (
                  <option key={asset.id} value={asset.code}>
                    {asset.code}
                  </option>
                ))}
              </select>
            </div>
          </label>

          <button className="swap-button" type="button" onClick={swap} aria-label={t.customRate.swapAria}>
            <SwapIcon />
          </button>

          <label>
            <span>{t.customRate.to}</span>
            <div className="pair-select-box">
              {quoteAsset && <AssetIcon asset={quoteAsset} className="is-compact" />}
              <select value={quote} onChange={(event) => changeQuote(event.target.value)}>
                {fiatAssets.map((asset) => (
                  <option key={asset.id} value={asset.code}>
                    {asset.code}
                  </option>
                ))}
              </select>
            </div>
          </label>
        </div>

        <label className="custom-rate-field">
          <span>{t.customRate.rateLabel}</span>
          <div className="rate-input-shell">
            <small>1 {base} =</small>
            <input
              inputMode="decimal"
              value={rate}
              onChange={(event) => setRate(sanitizeNumber(event.target.value))}
              aria-label={t.customRate.rateAria(base, quote)}
            />
            <strong>{quote}</strong>
          </div>
        </label>

        <div className="custom-divider" />

        <label className="custom-rate-field">
          <span>{t.customRate.amountLabel}</span>
          <div className="rate-input-shell amount-input">
            <input
              inputMode="decimal"
              value={amount}
              onChange={(event) => setAmount(sanitizeNumber(event.target.value))}
              aria-label={t.customRate.amountAria(base)}
            />
            <strong>{base}</strong>
          </div>
        </label>

        <div className="custom-result">
          <small>{t.customRate.resultLabel}</small>
          <strong>{formatManualNumber(result, formatLocale, 6)} {quote}</strong>
          <span>
            {reverse
              ? `1 ${quote} = ${formatManualNumber(reverse, formatLocale, 8)} ${base}`
              : t.customRate.enterValidRate}
          </span>
        </div>
      </section>

      <p className="custom-rate-note">
        {t.customRate.note}
      </p>
    </main>
  );
}
