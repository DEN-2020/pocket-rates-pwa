# Pocket Rates — PWA & Android Currency/Crypto Converter

Mobile-first fiat and crypto currency converter built with React, TypeScript, Vite, `decimal.js-light`, Workbox PWA, and Capacitor 8 for Android (`com.den2020.pocketrates`).

Main flow: **open -> enter or calculate an amount in any row -> all selected currencies update instantly**.

## Documentation
- [`docs/ARCHITECTURE_PLAN.md`](docs/ARCHITECTURE_PLAN.md) — product & technical architecture
- [`docs/DECISIONS.md`](docs/DECISIONS.md) — architecture decision records (ADR-001..009)
- [`docs/DATA_PROVIDERS.md`](docs/DATA_PROVIDERS.md) — Frankfurter v2 & CoinGecko provider strategy and cache rules
- [`docs/ANDROID.md`](docs/ANDROID.md) — Windows 11 Android build, debugging, APK & release signing guide
- [`docs/STATUS.md`](docs/STATUS.md) — current implementation status
- [`AGENTS.md`](AGENTS.md) — engineering rules and invariants

## Stack
- React 19 + TypeScript 5.9 + Vite 8
- `decimal.js-light` (high-precision decimal math, display-only rounding)
- `lightweight-charts` (lazy-loaded historical fiat charts)
- `vite-plugin-pwa` / Workbox (offline app shell for Web/PWA)
- Capacitor 8 (`@capacitor/core`, `@capacitor/android`, `@capacitor/app`, `@capacitor/status-bar`, `@capacitor/splash-screen`)
- Vitest (unit & regression test suite)

## Local development & verification
Target runtime: Node.js 24 LTS (compatible with Node.js 22.14+ LTS) and npm 11.

```bash
npm ci
npm run typecheck
npm test
npm run build
```

For GitHub Pages preview build:
```bash
# Bash / Zsh:
npm run build -- --mode pages

# Windows PowerShell:
npm run build '--' --mode pages
```

## Android APK build (Windows 11)
See [`docs/ANDROID.md`](docs/ANDROID.md) for full details. Quick commands:
```powershell
npm run build
npx cap sync android
cd android
.\gradlew.bat assembleDebug
```
Debug APK output: `android/app/build/outputs/apk/debug/app-debug.apk`.
