import type { CapacitorConfig } from '@capacitor/cli';

declare const process: { env: Record<string, string | undefined> };

const isLiveReload = process.env.CAP_LIVE_RELOAD === 'true';
const devServerUrl = process.env.CAP_DEV_SERVER_URL ?? 'http://127.0.0.1:5173';

const config: CapacitorConfig = {
  appId: 'com.den2020.pocketrates',
  appName: 'Pocket Rates',
  webDir: 'dist',
  backgroundColor: '#080b10',
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: isLiveReload
  },
  server: isLiveReload
    ? {
        url: devServerUrl,
        cleartext: true,
        androidScheme: 'https'
      }
    : {
        androidScheme: 'https'
      },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      launchAutoHide: true,
      backgroundColor: '#080b10',
      showSpinner: false,
      androidScaleType: 'CENTER_CROP',
      splashFullScreen: false,
      splashImmersive: false
    },
    StatusBar: {
      overlaysWebView: false,
      style: 'DARK',
      backgroundColor: '#080b10'
    }
  }
};

export default config;
