import { useEffect, useState } from 'react';
import {
  applyTheme,
  readThemePreference,
  saveThemePreference,
  type ThemePreference
} from '../../app/theme';
import { useI18n, type Locale } from '../../shared/i18n';

const themeIds: readonly ThemePreference[] = ['system', 'dark', 'light'];
const localeIds: readonly Locale[] = ['ru', 'en'];

export function SettingsScreen() {
  const { locale, setLocale, t } = useI18n();
  const [theme, setTheme] = useState<ThemePreference>(() => readThemePreference());
  const [online, setOnline] = useState(() => navigator.onLine);

  useEffect(() => {
    applyTheme(theme);

    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [theme]);

  const chooseTheme = (next: ThemePreference) => {
    setTheme(next);
    saveThemePreference(next);
  };

  return (
    <main className="screen settings-screen">
      <header className="topbar">
        <div>
          <small>Pocket Rates</small>
          <h1>{t.settings.title}</h1>
        </div>
      </header>

      <section className="settings-card">
        <div className="settings-section-heading">
          <small>{t.settings.appearanceSmall}</small>
          <strong>{t.settings.themeHeading}</strong>
        </div>

        <div className="theme-options">
          {themeIds.map((id) => {
            const option = t.settings.themes[id];
            return (
              <button
                type="button"
                key={id}
                className={theme === id ? 'is-selected' : ''}
                aria-pressed={theme === id}
                onClick={() => chooseTheme(id)}
              >
                <span>{option.label}</span>
                <small>{option.description}</small>
              </button>
            );
          })}
        </div>
      </section>

      <section className="settings-card">
        <div className="settings-section-heading">
          <small>{t.settings.languageSmall}</small>
          <strong>{t.settings.languageHeading}</strong>
        </div>

        <div className="theme-options language-options">
          {localeIds.map((id) => {
            const option = t.settings.languages[id];
            return (
              <button
                type="button"
                key={id}
                className={locale === id ? 'is-selected' : ''}
                aria-pressed={locale === id}
                onClick={() => setLocale(id)}
              >
                <span>{option.label}</span>
                <small>{option.description}</small>
              </button>
            );
          })}
        </div>
      </section>

      <section className="settings-card">
        <div className="settings-section-heading">
          <small>{t.settings.statusSmall}</small>
          <strong>{t.settings.statusHeading}</strong>
        </div>

        <dl className="settings-list">
          <div>
            <dt>{t.settings.connectionLabel}</dt>
            <dd>{online ? t.settings.online : t.settings.offline}</dd>
          </div>
          <div>
            <dt>{t.settings.preferencesLabel}</dt>
            <dd>{t.settings.preferencesValue}</dd>
          </div>
          <div>
            <dt>{t.settings.ratesLabel}</dt>
            <dd>{t.settings.ratesValue}</dd>
          </div>
          <div>
            <dt>{t.settings.cachePolicyLabel}</dt>
            <dd>{t.settings.cachePolicyValue}</dd>
          </div>
        </dl>
      </section>

      <section className="settings-card">
        <div className="settings-section-heading">
          <small>{t.settings.dataSmall}</small>
          <strong>{t.settings.sourcesHeading}</strong>
        </div>

        <div className="source-links">
          <a href="https://frankfurter.dev/" target="_blank" rel="noreferrer">
            <span>{t.settings.fiatSourceDesc}</span>
            <strong>Frankfurter</strong>
          </a>
          <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">
            <span>{t.settings.cryptoSourceDesc}</span>
            <strong>Powered by CoinGecko</strong>
          </a>
        </div>
      </section>

      <p className="settings-note">
        {t.settings.note}
      </p>
    </main>
  );
}
