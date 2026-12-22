import { useEffect, useRef } from 'preact/hooks';

/** True while we are popping a history entry ourselves (UI close) so other listeners ignore it. */
let suppress = false;

/**
 * Android hardware back button support without extra plugins.
 * Pushes a history entry while the screen is open; Back pops it and calls `onClose`
 * instead of letting the WebView exit the app. When closed via UI, the entry is removed
 * silently (no other overlay is closed by that programmatic pop).
 */
export function useBackClose(onClose: () => void, enabled = true): void {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!enabled) return;
    let handledByPop = false;
    history.pushState({ asvOverlay: true }, '');

    const onPop = () => {
      if (suppress) return;
      handledByPop = true;
      closeRef.current();
    };
    window.addEventListener('popstate', onPop);

    return () => {
      window.removeEventListener('popstate', onPop);
      if (!handledByPop && history.state && (history.state as { asvOverlay?: boolean }).asvOverlay) {
        suppress = true;
        history.back();
        window.setTimeout(() => {
          suppress = false;
        }, 250);
      }
    };
  }, [enabled]);
}
