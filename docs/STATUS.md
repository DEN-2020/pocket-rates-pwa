# Implementation status

Updated: 2026-10-16

## Completed

### Architecture / repository
- GitHub repository is the source of truth.
- Approved architecture is stored in `docs/ARCHITECTURE_PLAN.md` and `docs/DECISIONS.md`.
- Android build & release guide is stored in `docs/ANDROID.md`.
- Architecture rules for agents are stored in `AGENTS.md`.
- CI runs typecheck, unit tests, Web/PWA production build, and Android Gradle `assembleDebug` verification.

### Core calculations & precision
- Decimal conversion kernel via `decimal.js-light` configured with `precision: 28, toExpNeg: -40, toExpPos: 40`.
- Safe arithmetic expression parser without `eval` (precedence, parentheses, unary signs, calculator-style percentages, scientific notation support, division-by-zero protection).
- Live evaluation of valid arithmetic expressions while typing so all visible currencies update immediately.
- Drift-free active currency switching: full precision is retained internally while presenting a clean human-editable decimal in the active row.
- Display formatting preserves full integer precision for large numbers (`>= 10^15`) and expands significant digits for tiny non-zero crypto/fiat values so non-zero conversions never round to `0`.

### Fiat & crypto providers and metadata separation
- Frankfurter v2 adapter (`reference` quote semantics) and CoinGecko Keyless adapter (`market` quote semantics).
- `mergeQuoteSnapshots` tracks `fiatMeta` and `cryptoMeta` separately.
- Older or cached fiat rates keep their actual fiat date and `cached`/`stale` indicator even when crypto prices are freshly fetched.
- When CoinGecko fails or hits rate limits (HTTP 429), fiat conversion continues uninterrupted while crypto rows display `—` with explicit status metadata and CoinGecko attribution.

### Storage, TTL & offline resilience
- IndexedDB stores (`preferences`, `quote-snapshots`, `history-series`) with safe error handling and schema preservation across app updates.
- Documented TTL & LRU pruning policy:
  - Fiat snapshots: 6h freshness TTL, 30d max retention, max 25 snapshots, plus cross-snapshot offline fallback when currency selection changes offline.
  - Historical chart series: 12h freshness TTL, 14d max retention, max 40 series, plus pair/grouping fallback across UTC day rollovers when offline.
  - CoinGecko crypto prices: session-only in memory (never persisted to IndexedDB).

### Mobile UX & RU/EN localization
- Bounded mobile workspace (`100dvh`/`100svh`) where only the currency list scrolls; calculator and bottom navigation remain docked.
- Long-press drag reorder with movement threshold and `contextmenu` suppression, plus accessible up/down reorder buttons in the currency manager sheet.
- Full Russian (`ru`) and English (`en`) localization with persistent user preference in Settings, natural fintech terminology, locale-aware number/date formatting, and bilingual currency search.
- Dark, light, and system themes with dynamic status-bar and `theme-color` synchronization.

### Android application (Capacitor 8)
- Native Android project (`android/`, application ID `com.den2020.pocketrates`) powered by Capacitor 8 (`8.5.3`).
- Strict Web/PWA vs Native separation: Service Worker is disabled inside the native Capacitor WebView while preserved for Web/GitHub Pages.
- Hardware/gesture Android Back button closes open modal sheets first, returns from secondary tabs (`Charts`, `My rate`, `Settings`) to `Converter`, and minimizes the app from the root screen.
- Adaptive launcher icons, dark launch splash screen, edge-to-edge system bar & IME window insets (`adjustResize`), and HTTPS-only network policy (`usesCleartextTraffic="false"`).
- Parameterized release signing (`keystore.properties` / `POCKET_RATES_*` env vars) ready for future signed APK/AAB distribution without storing secrets in Git.

## Next (Pre-production / Store publication)
1. Generate and securely store a private production release keystore outside the repository to build signed Release AAB/APK artifacts.
2. Replace CoinGecko Keyless Public API with a licensed commercial crypto data plan (or backend proxy) before high-traffic store release or monetization.
3. Complete Google Play Console listing assets (store screenshots, privacy policy URL, data safety form).
