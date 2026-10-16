# Architecture decisions

## ADR-001 — GitHub is the source of truth
Status: accepted
Date: 2026-09-20

All durable product code and architecture documentation live in this repository. Hosting targets consume the repository; they do not become independent codebases.

## ADR-002 — Static-first MVP
Status: accepted
Date: 2026-09-20

The first version has no custom backend. Browser-side adapters call public providers when their terms and CORS permit it. A backend is added only for a concrete need such as secrets, CORS, shared caching, accounts or payments.

## ADR-003 — React + TypeScript + Vite
Status: accepted
Date: 2026-09-20

Chosen for a mobile-first interactive PWA that must run on static hosting and remain portable across hosts.

## ADR-004 — Decimal arithmetic
Status: accepted
Date: 2026-09-20

Conversion math uses decimal.js-light (`precision: 28`, `toExpNeg: -40`, `toExpPos: 40`). Display formatting is separated from calculation precision so tiny crypto values and large fiat figures never round to zero or lose precision during active row switching.

## ADR-005 — Provider abstraction & separate source metadata
Status: accepted
Date: 2026-09-20 (updated 2026-10-16)

UI code does not know vendor response shapes. Fiat, crypto, history and future bank/market sources are accessed through adapters with explicit quote semantics (`reference`, `market`, `custom`).
When merging fiat and crypto snapshots (`mergeQuoteSnapshots`), fiat and crypto provenance, source dates, and staleness flags (`fiatMeta`, `cryptoMeta`) are tracked independently so a stale/cached fiat snapshot is never disguised as fresh by a recent crypto quote.

## ADR-006 — GitHub Pages is pilot hosting
Status: accepted
Date: 2026-09-20

Pages is used for preview/pilot. It is not assumed to be the final commercial hosting platform.

## ADR-007 — IndexedDB TTL and cache eviction policy
Status: accepted
Date: 2026-10-16

- **Fiat reference snapshots (`quote-snapshots`):** 6-hour freshness threshold (`FIAT_FRESH_TTL_MS`), 30-day maximum retention (`FIAT_MAX_RETENTION_MS`), up to 25 entries with automatic LRU eviction. Offline currency list changes fall back across valid cached USD snapshots so already-cached currencies continue converting offline.
- **Historical series (`history-series`):** 12-hour freshness threshold, 14-day maximum retention, up to 40 entries with automatic eviction and same-pair offline fallback across calendar day rollovers.
- **Crypto market prices (CoinGecko Keyless):** kept in-memory for the active session only and never persisted to IndexedDB in compliance with pilot provider rules.

## ADR-008 — Bilingual RU/EN localization
Status: accepted
Date: 2026-10-16

Added a lightweight, zero-dependency localization layer (`src/shared/i18n/`) supporting Russian (`ru`) and English (`en`) with persistent selection in `localStorage` (`pocket-rates-locale`), locale-aware number/date formatting, and bilingual currency search across codes, Russian names, and English names.

## ADR-009 — Android native packaging via Capacitor 8
Status: accepted
Date: 2026-10-16

- **Decision:** Package the existing React + TypeScript + Vite application into an installable Android app using **Capacitor 8** (`@capacitor/core`, `@capacitor/cli`, `@capacitor/android`, `@capacitor/app`, `@capacitor/status-bar`, `@capacitor/splash-screen`) with application ID `com.den2020.pocketrates`.
- **Reason:** Preserves a single business-logic and UI codebase across Web/PWA and Android without rewriting in Kotlin, Flutter, or React Native.
- **Runtime separation:** Web/PWA builds keep Workbox Service Worker registration and GitHub Pages base path (`--mode pages`). Inside the Capacitor Android runtime (`Capacitor.isNativePlatform()`), assets load locally from `dist/` via `WebViewAssetLoader` (`https://localhost`) and Service Worker registration is disabled to prevent cache conflicts across APK updates.
- **Security & release signing:** `android:usesCleartextTraffic="false"` enforces HTTPS-only API requests; only `android.permission.INTERNET` is requested. Release signing is parameterized in `android/app/build.gradle` via external `keystore.properties` or `POCKET_RATES_*` environment variables so private keys are never committed to Git.

## Change rule
Any intentional deviation from the approved architecture must be recorded here with reason, date, alternatives considered and migration impact.
