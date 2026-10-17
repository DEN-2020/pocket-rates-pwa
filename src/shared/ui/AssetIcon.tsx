import type { ReactNode } from 'react';
import type { Asset } from '../../domain/assets/types';

interface AssetIconProps {
  asset: Pick<Asset, 'code' | 'kind'>;
  className?: string;
}

function renderFlagArt(code: string): ReactNode | null {
  switch (code) {
    case 'EUR':
      return (
        <>
          <rect width="28" height="28" fill="#003399" />
          <g fill="#FFCC00">
            <circle cx="14" cy="5.5" r="1.15" />
            <circle cx="18.25" cy="6.64" r="1.15" />
            <circle cx="21.36" cy="9.75" r="1.15" />
            <circle cx="22.5" cy="14" r="1.15" />
            <circle cx="21.36" cy="18.25" r="1.15" />
            <circle cx="18.25" cy="21.36" r="1.15" />
            <circle cx="14" cy="22.5" r="1.15" />
            <circle cx="9.75" cy="21.36" r="1.15" />
            <circle cx="6.64" cy="18.25" r="1.15" />
            <circle cx="5.5" cy="14" r="1.15" />
            <circle cx="6.64" cy="9.75" r="1.15" />
            <circle cx="9.75" cy="6.64" r="1.15" />
          </g>
        </>
      );

    case 'USD':
      return (
        <>
          <rect width="28" height="28" fill="#FFFFFF" />
          <g fill="#B22234">
            <rect y="0" width="28" height="2.15" />
            <rect y="4.3" width="28" height="2.15" />
            <rect y="8.6" width="28" height="2.15" />
            <rect y="12.9" width="28" height="2.15" />
            <rect y="17.2" width="28" height="2.15" />
            <rect y="21.5" width="28" height="2.15" />
            <rect y="25.8" width="28" height="2.2" />
          </g>
          <rect width="15" height="15.05" fill="#3C3B6E" />
          <g fill="#FFFFFF">
            <circle cx="3.8" cy="3.6" r="0.9" />
            <circle cx="7.5" cy="3.6" r="0.9" />
            <circle cx="11.2" cy="3.6" r="0.9" />
            <circle cx="5.6" cy="6.2" r="0.9" />
            <circle cx="9.4" cy="6.2" r="0.9" />
            <circle cx="3.8" cy="8.8" r="0.9" />
            <circle cx="7.5" cy="8.8" r="0.9" />
            <circle cx="11.2" cy="8.8" r="0.9" />
            <circle cx="5.6" cy="11.4" r="0.9" />
            <circle cx="9.4" cy="11.4" r="0.9" />
          </g>
        </>
      );

    case 'EGP':
      return (
        <>
          <rect width="28" height="9.34" fill="#CE1126" />
          <rect y="9.33" width="28" height="9.34" fill="#FFFFFF" />
          <rect y="18.66" width="28" height="9.34" fill="#000000" />
          <path
            d="M14 10.7 15.2 12.6H16.8L15.9 15.8H12.1L11.2 12.6H12.8L14 10.7Z"
            fill="#C09300"
          />
          <rect x="12.2" y="15.8" width="3.6" height="1.2" rx="0.4" fill="#C09300" />
        </>
      );

    case 'RUB':
      return (
        <>
          <rect width="28" height="9.34" fill="#FFFFFF" />
          <rect y="9.33" width="28" height="9.34" fill="#0039A6" />
          <rect y="18.66" width="28" height="9.34" fill="#D52B1E" />
        </>
      );

    case 'TRY':
      return (
        <>
          <rect width="28" height="28" fill="#E30A17" />
          <circle cx="12.2" cy="14" r="6" fill="#FFFFFF" />
          <circle cx="13.7" cy="14" r="4.8" fill="#E30A17" />
          <polygon
            points="19.6,14 16.5,15.05 18.4,12.4 18.4,15.6 16.5,12.95"
            fill="#FFFFFF"
          />
        </>
      );

    case 'CNY':
      return (
        <>
          <rect width="28" height="28" fill="#EE1C25" />
          <polygon
            points="8.2,6.2 9.15,9.1 12.2,9.1 9.75,10.9 10.68,13.8 8.2,12 5.72,13.8 6.65,10.9 4.2,9.1 7.25,9.1"
            fill="#FFFF00"
          />
          <g fill="#FFFF00">
            <circle cx="14.5" cy="5.8" r="1.05" />
            <circle cx="16.8" cy="8.2" r="1.05" />
            <circle cx="16.8" cy="11.5" r="1.05" />
            <circle cx="14.5" cy="13.9" r="1.05" />
          </g>
        </>
      );

    case 'GBP':
      return (
        <>
          <rect width="28" height="28" fill="#012169" />
          <path d="M0 0L28 28M28 0L0 28" stroke="#FFFFFF" strokeWidth="5.4" />
          <path d="M0 0L28 28M28 0L0 28" stroke="#C8102E" strokeWidth="2.8" />
          <path d="M14 0V28M0 14H28" stroke="#FFFFFF" strokeWidth="8.2" />
          <path d="M14 0V28M0 14H28" stroke="#C8102E" strokeWidth="4.8" />
        </>
      );

    case 'AED':
      return (
        <>
          <rect x="8.5" y="0" width="19.5" height="9.34" fill="#00732F" />
          <rect x="8.5" y="9.33" width="19.5" height="9.34" fill="#FFFFFF" />
          <rect x="8.5" y="18.66" width="19.5" height="9.34" fill="#000000" />
          <rect x="0" y="0" width="8.6" height="28" fill="#FF0000" />
        </>
      );

    case 'SAR':
      return (
        <>
          <rect width="28" height="28" fill="#006C35" />
          <rect x="6.5" y="10.2" width="15" height="1.9" rx="0.95" fill="#FFFFFF" />
          <rect x="8.2" y="13.2" width="11.6" height="1.5" rx="0.75" fill="#FFFFFF" opacity="0.9" />
          <path d="M8 18.2H18.5L20.5 17.2L18.5 19.6H8V18.2Z" fill="#FFFFFF" />
          <circle cx="8.2" cy="18.9" r="1.2" fill="#FFFFFF" />
        </>
      );

    case 'CHF':
      return (
        <>
          <rect width="28" height="28" fill="#D52B1E" />
          <rect x="11.4" y="6.2" width="5.2" height="15.6" rx="0.8" fill="#FFFFFF" />
          <rect x="6.2" y="11.4" width="15.6" height="5.2" rx="0.8" fill="#FFFFFF" />
        </>
      );

    case 'JPY':
      return (
        <>
          <rect width="28" height="28" fill="#FFFFFF" />
          <circle cx="14" cy="14" r="6.6" fill="#BC002D" />
        </>
      );

    case 'SEK':
      return (
        <>
          <rect width="28" height="28" fill="#006AA7" />
          <rect x="8.2" y="0" width="4.4" height="28" fill="#FECC02" />
          <rect x="0" y="11.8" width="28" height="4.4" fill="#FECC02" />
        </>
      );

    case 'NOK':
      return (
        <>
          <rect width="28" height="28" fill="#BA0C2F" />
          <rect x="7.4" y="0" width="6" height="28" fill="#FFFFFF" />
          <rect x="0" y="11" width="28" height="6" fill="#FFFFFF" />
          <rect x="8.9" y="0" width="3" height="28" fill="#00205B" />
          <rect x="0" y="12.5" width="28" height="3" fill="#00205B" />
        </>
      );

    case 'DKK':
      return (
        <>
          <rect width="28" height="28" fill="#C60C30" />
          <rect x="8.2" y="0" width="4.2" height="28" fill="#FFFFFF" />
          <rect x="0" y="11.9" width="28" height="4.2" fill="#FFFFFF" />
        </>
      );

    case 'PLN':
      return (
        <>
          <rect width="28" height="14" fill="#FFFFFF" />
          <rect y="14" width="28" height="14" fill="#DC143C" />
        </>
      );

    case 'CAD':
      return (
        <>
          <rect width="28" height="28" fill="#FFFFFF" />
          <rect x="0" y="0" width="6.8" height="28" fill="#D80621" />
          <rect x="21.2" y="0" width="6.8" height="28" fill="#D80621" />
          <path
            d="M14 6.8L15.3 9.9L18.2 9.4L16.8 12.2L19.4 13.7L15.6 15.8L16.1 17.8H14.6V20.8H13.4V17.8H11.9L12.4 15.8L8.6 13.7L11.2 12.2L9.8 9.4L12.7 9.9L14 6.8Z"
            fill="#D80621"
          />
        </>
      );

    case 'AUD':
      return (
        <>
          <rect width="28" height="28" fill="#00008B" />
          <g>
            <path d="M0 0L14 14M14 0L0 14" stroke="#FFFFFF" strokeWidth="2.8" />
            <path d="M0 0L14 14M14 0L0 14" stroke="#C8102E" strokeWidth="1.4" />
            <path d="M7 0V14M0 7H14" stroke="#FFFFFF" strokeWidth="4.2" />
            <path d="M7 0V14M0 7H14" stroke="#C8102E" strokeWidth="2.4" />
          </g>
          <g fill="#FFFFFF">
            <circle cx="7" cy="20.4" r="2.1" />
            <circle cx="20.8" cy="7.2" r="1.2" />
            <circle cx="23.6" cy="11.5" r="1.2" />
            <circle cx="20.8" cy="15.2" r="1.2" />
            <circle cx="17.8" cy="12" r="1.2" />
            <circle cx="20.8" cy="21.6" r="1.4" />
          </g>
        </>
      );

    case 'BTC':
      return (
        <>
          <rect width="28" height="28" fill="#F7931A" />
          <path
            d="M18.6 12.3C18.8 10.6 17.5 9.7 15.6 9.1L16.2 6.7L14.7 6.3L14.1 8.6C13.7 8.5 13.3 8.4 12.9 8.3L13.5 6L12 5.6L11.4 8C11.1 7.9 10.8 7.8 10.5 7.7L8.4 7.2L8 8.8C8 8.8 9.1 9.1 9.1 9.1C9.7 9.3 9.8 9.7 9.8 10.1L8.2 16.4C8.1 16.7 7.8 16.9 7.3 16.8L6.2 16.5L5.6 18.3L7.6 18.8C8 18.9 8.3 19 8.7 19.1L8.1 21.5L9.6 21.9L10.2 19.5C10.6 19.6 11 19.7 11.4 19.8L10.8 22.2L12.3 22.6L12.9 20.2C15.5 20.7 17.4 20.5 18.2 18.1C18.9 16.2 18.2 15.1 16.8 14.4C17.8 14.1 18.5 13.5 18.6 12.3ZM15.3 17C14.8 19 11.5 17.9 10.4 17.6L11.3 14.1C12.4 14.4 15.8 15 15.3 17ZM15.8 12.2C15.4 14 12.6 13.1 11.7 12.9L12.5 9.7C13.4 9.9 16.3 10.4 15.8 12.2Z"
            fill="#FFFFFF"
          />
        </>
      );

    case 'ETH':
      return (
        <>
          <rect width="28" height="28" fill="#627EEA" />
          <polygon points="14,4.8 14,11.6 19.8,14.2" fill="#FFFFFF" fillOpacity="0.65" />
          <polygon points="14,4.8 8.2,14.2 14,11.6" fill="#FFFFFF" />
          <polygon points="14,18.6 14,23.2 19.8,15.3" fill="#FFFFFF" fillOpacity="0.65" />
          <polygon points="14,23.2 14,18.6 8.2,15.3" fill="#FFFFFF" />
          <polygon points="14,17.4 19.8,14.2 14,11.6" fill="#FFFFFF" fillOpacity="0.35" />
          <polygon points="8.2,14.2 14,17.4 14,11.6" fill="#FFFFFF" fillOpacity="0.8" />
        </>
      );

    case 'USDT':
      return (
        <>
          <rect width="28" height="28" fill="#26A17B" />
          <path
            d="M15.4 12.4V10.6H19.6V7.8H8.4V10.6H12.6V12.4C9.2 12.6 6.7 13.3 6.7 14.2C6.7 15.1 9.2 15.8 12.6 16V21.2H15.4V16C18.8 15.8 21.3 15.1 21.3 14.2C21.3 13.3 18.8 12.6 15.4 12.4ZM14 15.2C10.9 15.2 8.4 14.7 8.4 14.1C8.4 13.6 10.4 13.2 12.6 13.1V14.6C13.1 14.6 13.5 14.6 14 14.6C14.5 14.6 14.9 14.6 15.4 14.6V13.1C17.6 13.2 19.6 13.6 19.6 14.1C19.6 14.7 17.1 15.2 14 15.2Z"
            fill="#FFFFFF"
          />
        </>
      );

    default:
      return null;
  }
}

export function AssetIcon({ asset, className = '' }: AssetIconProps) {
  const code = asset.code.toUpperCase();
  const art = renderFlagArt(code);

  return (
    <span
      className={`asset-icon ${asset.kind === 'crypto' ? 'is-crypto' : 'is-fiat'} ${className}`.trim()}
      aria-hidden="true"
    >
      {art ? (
        <svg viewBox="0 0 28 28" width="28" height="28" focusable="false" aria-hidden="true">
          {art}
        </svg>
      ) : (
        <span className="asset-icon-fallback">{code.slice(0, 3)}</span>
      )}
    </span>
  );
}
