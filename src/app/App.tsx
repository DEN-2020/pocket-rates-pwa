import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';
import { useEffect, useState } from 'react';
import { ChartsScreen } from '../features/charts/ChartsScreen';
import { ConverterScreen } from '../features/converter/ConverterScreen';
import { CustomRateScreen } from '../features/custom-rates/CustomRateScreen';
import { SettingsScreen } from '../features/settings/SettingsScreen';
import { useI18n } from '../shared/i18n';
import {
  ChartIcon,
  ConverterIcon,
  PencilIcon,
  SettingsIcon
} from '../shared/ui/icons';
import { PwaStatus } from './PwaStatus';
import { applyTheme, readThemePreference } from './theme';

type AppTab = 'converter' | 'charts' | 'custom' | 'settings';

function tabFromHash(): AppTab {
  if (window.location.hash.startsWith('#/charts')) return 'charts';
  if (window.location.hash.startsWith('#/custom-rate')) return 'custom';
  if (window.location.hash.startsWith('#/settings')) return 'settings';
  return 'converter';
}

export function App() {
  const { t } = useI18n();
  const [tab, setTab] = useState<AppTab>(() => tabFromHash());

  useEffect(() => {
    const onHashChange = () => setTab(tabFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: light)');
    const onSystemThemeChange = () => {
      if (readThemePreference() === 'system') {
        applyTheme('system');
      }
    };
    media?.addEventListener?.('change', onSystemThemeChange);
    return () => media?.removeEventListener?.('change', onSystemThemeChange);
  }, []);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    void SplashScreen.hide().catch(() => undefined);

    const listenerPromise = CapacitorApp.addListener('backButton', () => {
      const modalCloseEvent = new CustomEvent('pocketrates:back-request', { cancelable: true });
      const notCanceled = window.dispatchEvent(modalCloseEvent);
      if (!notCanceled) {
        return;
      }

      if (tabFromHash() !== 'converter') {
        window.location.hash = '#/converter';
        setTab('converter');
        return;
      }

      void CapacitorApp.minimizeApp();
    });

    return () => {
      void listenerPromise.then((handle) => handle.remove());
    };
  }, []);

  const navigate = (next: AppTab) => {
    const hash =
      next === 'charts'
        ? '#/charts'
        : next === 'custom'
          ? '#/custom-rate'
          : next === 'settings'
            ? '#/settings'
            : '#/converter';

    if (window.location.hash === hash) {
      setTab(next);
      return;
    }

    window.location.hash = hash;
  };

  return (
    <>
      {tab === 'converter' && <ConverterScreen />}
      {tab === 'charts' && <ChartsScreen />}
      {tab === 'custom' && <CustomRateScreen />}
      {tab === 'settings' && <SettingsScreen />}

      <nav className="bottom-nav glass-surface" aria-label={t.nav.mainAria}>
        <button
          type="button"
          className={tab === 'converter' ? 'is-active' : ''}
          aria-current={tab === 'converter' ? 'page' : undefined}
          onClick={() => navigate('converter')}
        >
          <ConverterIcon />
          <small>{t.nav.converter}</small>
        </button>

        <button
          type="button"
          className={tab === 'charts' ? 'is-active' : ''}
          aria-current={tab === 'charts' ? 'page' : undefined}
          onClick={() => navigate('charts')}
        >
          <ChartIcon />
          <small>{t.nav.charts}</small>
        </button>

        <button
          type="button"
          className={tab === 'custom' ? 'is-active' : ''}
          aria-current={tab === 'custom' ? 'page' : undefined}
          onClick={() => navigate('custom')}
        >
          <PencilIcon />
          <small>{t.nav.customRate}</small>
        </button>

        <button
          type="button"
          className={tab === 'settings' ? 'is-active' : ''}
          aria-current={tab === 'settings' ? 'page' : undefined}
          onClick={() => navigate('settings')}
        >
          <SettingsIcon />
          <small>{t.nav.settings}</small>
        </button>
      </nav>

      <PwaStatus />
    </>
  );
}
