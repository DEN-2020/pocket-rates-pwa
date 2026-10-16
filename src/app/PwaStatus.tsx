import { Capacitor } from '@capacitor/core';
import { useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useI18n } from '../shared/i18n';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

function WebPwaStatus() {
  const { t } = useI18n();
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(
    () => window.matchMedia('(display-mode: standalone)').matches
  );
  const [installDismissed, setInstallDismissed] = useState(false);

  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker
  } = useRegisterSW({
    onRegisterError(error) {
      console.warn('Service worker registration failed.', error);
    }
  });

  useEffect(() => {
    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
      setInstallDismissed(false);
    };

    const onInstalled = () => {
      setInstalled(true);
      setInstallPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const dismissStatus = () => {
    setOfflineReady(false);
    setNeedRefresh(false);
    setInstallDismissed(true);
  };

  const install = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const showInstall = Boolean(installPrompt && !installed && !installDismissed);

  if (!offlineReady && !needRefresh && !showInstall) return null;

  return (
    <aside className="pwa-toast" aria-live="polite">
      <div className="pwa-toast-copy">
        <strong>
          {needRefresh
            ? t.pwa.updateTitle
            : offlineReady
              ? t.pwa.readyOfflineTitle
              : t.pwa.installTitle}
        </strong>
        <span>
          {needRefresh
            ? t.pwa.updateDesc
            : offlineReady
              ? t.pwa.readyOfflineDesc
              : t.pwa.installDesc}
        </span>
      </div>

      <div className="pwa-toast-actions">
        {needRefresh && (
          <button type="button" className="pwa-primary" onClick={() => void updateServiceWorker(true)}>
            {t.pwa.updateAction}
          </button>
        )}
        {!needRefresh && showInstall && (
          <button type="button" className="pwa-primary" onClick={() => void install()}>
            {t.pwa.installAction}
          </button>
        )}
        <button type="button" onClick={dismissStatus}>
          {t.pwa.closeAction}
        </button>
      </div>
    </aside>
  );
}

export function PwaStatus() {
  useEffect(() => {
    if (Capacitor.isNativePlatform() && 'serviceWorker' in navigator) {
      void navigator.serviceWorker.getRegistrations().then((registrations) => {
        for (const registration of registrations) {
          void registration.unregister();
        }
      });
    }
  }, []);

  if (Capacitor.isNativePlatform()) {
    return null;
  }

  return <WebPwaStatus />;
}
