import { useEffect, useMemo, useState } from 'react';
import { assetCatalog } from '../../domain/assets/catalog';
import type { Asset } from '../../domain/assets/types';
import { getAssetDisplayName, matchesAssetQuery, useI18n } from '../../shared/i18n';
import {
  ChevronDownIcon,
  ChevronUpIcon,
  CloseIcon,
  PlusIcon,
  TrashIcon
} from '../../shared/ui/icons';

interface AssetManagerSheetProps {
  selectedAssets: readonly Asset[];
  onClose: () => void;
  onAdd: (asset: Asset) => void;
  onRemove: (assetId: string) => void;
  onMove: (assetId: string, direction: -1 | 1) => void;
}

export function AssetManagerSheet({
  selectedAssets,
  onClose,
  onAdd,
  onRemove,
  onMove
}: AssetManagerSheetProps) {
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

  const available = useMemo(() => {
    return assetCatalog.filter((asset) => {
      if (selectedIds.has(asset.id)) return false;
      return matchesAssetQuery(asset, query);
    });
  }, [query, selectedIds]);

  return (
    <div
      className="sheet-backdrop"
      role="presentation"
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="asset-sheet" role="dialog" aria-modal="true" aria-labelledby="asset-sheet-title">
        <header className="sheet-header">
          <div>
            <small>{t.converter.manager.subtitle}</small>
            <h2 id="asset-sheet-title">{t.converter.manager.title}</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label={t.converter.manager.closeAria}>
            <CloseIcon />
          </button>
        </header>

        <div className="selected-assets" aria-label={t.converter.manager.selectedAria}>
          {selectedAssets.map((asset, index) => (
            <div className="selected-asset-row" key={asset.id}>
              <span className="flag" aria-hidden="true">{asset.flag}</span>
              <span className="asset-label">
                <strong>{asset.code}</strong>
                <small>{getAssetDisplayName(asset, locale)}</small>
              </span>

              <div className="asset-actions">
                <button
                  type="button"
                  className="mini-button"
                  onClick={() => onMove(asset.id, -1)}
                  disabled={index === 0}
                  aria-label={t.converter.manager.moveUpAria(asset.code)}
                >
                  <ChevronUpIcon />
                </button>
                <button
                  type="button"
                  className="mini-button"
                  onClick={() => onMove(asset.id, 1)}
                  disabled={index === selectedAssets.length - 1}
                  aria-label={t.converter.manager.moveDownAria(asset.code)}
                >
                  <ChevronDownIcon />
                </button>
                <button
                  type="button"
                  className="mini-button danger-button"
                  onClick={() => onRemove(asset.id)}
                  disabled={selectedAssets.length <= 2}
                  aria-label={t.converter.manager.removeAria(asset.code)}
                >
                  <TrashIcon />
                </button>
              </div>
            </div>
          ))}
        </div>

        <label className="search-field">
          <span className="sr-only">{t.converter.manager.searchLabel}</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t.converter.manager.searchPlaceholder}
            autoComplete="off"
            inputMode="search"
          />
        </label>

        <div className="available-assets" aria-label={t.converter.manager.availableAria}>
          {available.map((asset) => (
            <button
              className="available-asset-row"
              type="button"
              key={asset.id}
              onClick={() => onAdd(asset)}
            >
              <span className="flag" aria-hidden="true">{asset.flag}</span>
              <span className="asset-label">
                <strong>{asset.code}</strong>
                <small>{getAssetDisplayName(asset, locale)}</small>
              </span>
              <span className="add-glyph" aria-hidden="true"><PlusIcon /></span>
            </button>
          ))}

          {available.length === 0 && <p className="empty-state">{t.converter.manager.emptyState}</p>}
        </div>
      </section>
    </div>
  );
}
