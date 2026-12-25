import { useEffect, useState } from 'react';
import { WifiOff, Download, RefreshCw, X } from 'lucide-react';
import { useNestStore } from '@/lib/nest-store';
import { en } from '@/locales/en';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export default function PwaStatusBar() {
  const offline = useNestStore((s) => s.offline);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showInstallHint, setShowInstallHint] = useState(false);
  const [updateReady, setUpdateReady] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setShowInstallHint(true);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => {
          reg.addEventListener('updatefound', () => {
            const installing = reg.installing;
            if (!installing) return;
            installing.addEventListener('statechange', () => {
              if (installing.state === 'installed' && navigator.serviceWorker.controller) {
                setUpdateReady(true);
              }
            });
          });
        })
        .catch(() => {});
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  }, []);

  async function handleInstall() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    setShowInstallHint(false);
  }

  return (
    <>
      {offline && (
        <div
          role="status"
          className="bg-warning/20 border-b border-warning/40 text-foreground px-4 py-2.5 text-xs sm:text-sm"
        >
          <div className="max-w-7xl mx-auto flex items-center gap-2.5">
            <WifiOff size={16} className="text-accent shrink-0" />
            <p>
              <strong className="font-semibold">{en.offline.bannerTitle}:</strong> {en.offline.bannerBody}
            </p>
          </div>
        </div>
      )}

      {updateReady && (
        <div
          role="status"
          className="bg-primary text-primary-foreground px-4 py-2 text-xs sm:text-sm"
        >
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <RefreshCw size={14} /> {en.pwa.updateAvailable}
            </span>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-3 py-1 rounded-lg bg-white text-primary font-semibold text-xs min-h-[32px]"
            >
              Reload now
            </button>
          </div>
        </div>
      )}

      {showInstallHint && (
        <div className="md:hidden bg-primary/10 border-b border-primary/20 px-4 py-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="text-xs">
              <p className="font-semibold text-foreground">{en.pwa.installTitle}</p>
              <p className="text-muted-foreground">{en.pwa.installBody}</p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleInstall}
                className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold flex items-center gap-1 min-h-[36px]"
              >
                <Download size={13} /> {en.pwa.installCta}
              </button>
              <button
                type="button"
                aria-label="Dismiss install banner"
                onClick={() => setShowInstallHint(false)}
                className="p-1.5 text-muted-foreground hover:text-foreground min-h-[36px] min-w-[36px] flex items-center justify-center"
              >
                <X size={15} />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
