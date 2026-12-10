import { useCallback, useEffect, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';
import type { GameStatus } from '../game/types';
import { shouldShowUpdatePrompt } from '../utils/pwaUpdatePolicy';

export function usePWAUpdate(status: GameStatus) {
  const [needsRefresh, setNeedsRefresh] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const updateSWRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }

    const updateSW = registerSW({
      immediate: false,
      onNeedRefresh() {
        setNeedsRefresh(true);
        setDismissed(false);
      },
    });
    updateSWRef.current = updateSW;
  }, []);

  const applyUpdate = useCallback(() => {
    if (updateSWRef.current) {
      void updateSWRef.current(true);
    }
  }, []);

  const dismissUpdate = useCallback(() => {
    setDismissed(true);
  }, []);

  const showPrompt = shouldShowUpdatePrompt(status, needsRefresh, dismissed);

  return {
    needsRefresh,
    showPrompt,
    applyUpdate,
    dismissUpdate,
  };
}
