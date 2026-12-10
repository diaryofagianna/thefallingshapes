import { useEffect, useState } from 'react';

export interface AdaptiveLayoutMetrics {
  cellSize: number;
  isMobile: boolean;
  isLandscapeMobile: boolean;
}

function computeMetrics(width: number, height: number): AdaptiveLayoutMetrics {
  const isLandscapeMobile = width < 920 && height < 540;
  const isMobile = width < 768 || isLandscapeMobile;

  if (isLandscapeMobile) {
    // Board centered with left controls & right stats strip (header hidden in landscape mobile)
    const byHeight = Math.floor((height - 96) / 20);
    const byWidth = Math.floor((width - 340) / 10);
    const cellSize = Math.max(12, Math.min(18, Math.min(byHeight, byWidth)));
    return { cellSize, isMobile: true, isLandscapeMobile: true };
  }

  if (width < 768) {
    // Portrait mobile: compact header + board + HUD strip + 2-row touch pad
    const byHeight = Math.floor((height - 320) / 20);
    const byWidth = Math.floor((width - 72) / 10);
    const cellSize = Math.max(14, Math.min(22, Math.min(byHeight, byWidth)));
    return { cellSize, isMobile: true, isLandscapeMobile: false };
  }

  // Desktop / Tablet landscape
  const byHeight = Math.floor((height - 190) / 20);
  const byWidth = Math.floor((width - 340) / 10);
  const cellSize = Math.max(18, Math.min(25, Math.min(byHeight, byWidth)));
  return { cellSize, isMobile: false, isLandscapeMobile: false };
}

export function useAdaptiveCellSize(): AdaptiveLayoutMetrics {
  const [metrics, setMetrics] = useState<AdaptiveLayoutMetrics>(() =>
    typeof window !== 'undefined'
      ? computeMetrics(window.innerWidth, window.innerHeight)
      : { cellSize: 24, isMobile: false, isLandscapeMobile: false }
  );

  useEffect(() => {
    const update = () => {
      setMetrics(computeMetrics(window.innerWidth, window.innerHeight));
    };

    const observer = new ResizeObserver(update);
    observer.observe(document.documentElement);
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  return metrics;
}
