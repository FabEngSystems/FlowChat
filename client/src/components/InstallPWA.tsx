import { useState, useEffect, useCallback } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function useInstallPWA() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstallable, setIsInstallable] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    // Check if already in standalone mode (already installed)
    if (window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as any).standalone === true) {
      setIsInstalled(true);
      return;
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setIsInstallable(true);
    };

    const handleInstalled = () => {
      setIsInstalled(true);
      setIsInstallable(false);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const install = useCallback(async () => {
    if (!deferredPrompt) return;

    setInstalling(true);
    try {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;

      if (outcome === 'accepted') {
        setIsInstalled(true);
        setIsInstallable(false);
        setDeferredPrompt(null);
      }
    } catch {
      // User dismissed or error
    } finally {
      setInstalling(false);
    }
  }, [deferredPrompt]);

  return {
    isInstallable,
    isInstalled,
    installing,
    install,
  };
}

import { useTranslation } from 'react-i18next';

export default function InstallPWA() {
  const { isInstallable, isInstalled, installing, install } = useInstallPWA();
  const [dismissed, setDismissed] = useState(() => localStorage.getItem('flowchat_pwa_dismissed') === 'true');
  const { t } = useTranslation();

  const handleDismiss = () => {
    localStorage.setItem('flowchat_pwa_dismissed', 'true');
    setDismissed(true);
  };

  if (!isInstallable || isInstalled || dismissed) return null;

  return (
    <div className="install-pwa-banner" role="alert" aria-label={t('pwa.installTitle')}>
      <div className="install-pwa-content">
        <div className="install-pwa-icon" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
        </div>
        <div className="install-pwa-text">
          <strong>{t('pwa.installTitle')}</strong>
          <span>{t('pwa.installDesc')}</span>
        </div>
      </div>
      <button
        className="install-pwa-btn"
        onClick={install}
        disabled={installing}
      >
        {installing ? t('pwa.installing') : t('pwa.install')}
      </button>
      <button className="install-pwa-close" onClick={handleDismiss} aria-label={t('pwa.dismiss')} title={t('pwa.dismiss')}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
    </div>
  );
}
