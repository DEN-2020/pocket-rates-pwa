import { useEffect, useMemo, useState } from 'react';
import { assetCatalog } from '../../domain/assets/catalog';
import type { Asset } from '../../domain/assets/types';
import { getAssetDisplayName, matchesAssetQuery, useI18n } from '../../shared/i18n';
import { AssetIcon } from '../../shared/ui/AssetIcon';
import { CloseIcon } from '../../shared/ui/icons';

interface CurrencyReplaceSheetProps {
  currentAsset: Asset;
  selectedAssets: readonly Asset[];
  onClose: () => void;
  onChoose: (asset: Asset) => void;
}

export function CurrencyReplaceSheet({
  currentAsset,
  selectedAssets,
  onClose,
  onChoose
}: CurrencyReplaceSheetProps) {
  const { locale, t } = useI18n();
  const [query, setQuery] = useState('');
  const selectedIds = useMemo(
    () => new Set(selectedAssets.map((asset) => asset.id)),
    [selectedAssets]
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const options = useMemo(() => {
    return assetCatalog.filter((asset) => {
      if (asset.id !== currentAsset.id && selectedIds.has(asset.id)) return false;
      return matchesAssetQuery(asset, query);
    });
  }, [currentAsset.id, query, selectedIds]);

  return (
    <div
      className="sheet-backdrop"
      role="presentation"
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="asset-sheet replace-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="replace-currency-title"
      >
        <header className="sheet-header">
          <div>
            <small>{t.converter.replace.subtitle(currentAsset.code)}</small>
            <h2 id="replace-currency-title">{t.converter.replace.title}</h2>
          </div>

          <button className="icon-button" type="button" onClick={onClose} aria-label={t.converter.replace.closeAria}>
            <CloseIcon />
          </button>
        </header>

        <label className="search-field">
          <span className="sr-only">{t.converter.replace.searchLabel}</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t.converter.replace.searchPlaceholder}
            autoComplete="off"
            inputMode="search"
          />
        </label>

        <div className="available-assets replace-options" aria-label={t.converter.replace.choicesAria}>
          {options.map((asset) => (
            <button
              className={`available-asset-row ${asset.id === currentAsset.id ? 'is-current' : ''}`}
              type="button"
              key={asset.id}
              onClick={() => onChoose(asset)}
            >
              <AssetIcon asset={asset} />
              <span className="asset-label">
                <strong>{asset.code}</strong>
                <small>{getAssetDisplayName(asset, locale)}</small>
              </span>
              {asset.id === currentAsset.id && <span className="current-label">{t.converter.replace.currentBadge}</span>}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
