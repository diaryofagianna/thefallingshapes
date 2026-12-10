import { useEffect, useState } from 'react';

export interface AdaptiveLayoutMetrics {
  cellSize: number;
  isMobile: boolean;
  isLandscapeMobile: boolean;
  isCompactHeight: boolean;
  isCompactWidth: boolean;
}

export const HARD_MIN_CELL_SIZE = 6;
export const BOARD_COLS = 10;
export const BOARD_ROWS = 20;

export function getChromeAllowances(
  width: number,
  height: number
): { verticalChrome: number; horizontalChrome: number; maxCellSize: number } {
  const isLandscapeMobile = width > height && width < 1024 && height < 540;
  const isCompactHeight = height < 640;
  const isCompactWidth = width < (isLandscapeMobile ? 640 : 360);

  if (isLandscapeMobile) {
    return {
      verticalChrome: 88,
      horizontalChrome: isCompactWidth ? 280 : 320,
      maxCellSize: 18,
    };
  }

  if (width < 768) {
    return {
      verticalChrome: isCompactHeight ? 278 : 300,
      horizontalChrome: isCompactWidth ? 84 : 92,
      maxCellSize: 22,
    };
  }

  return {
    verticalChrome: isCompactHeight ? 176 : 268,
    horizontalChrome: 312,
    maxCellSize: 25,
  };
}

export function computeAdaptiveLayoutMetrics(
  width: number,
  height: number
): AdaptiveLayoutMetrics {
  const safeW = Math.max(160, Number.isFinite(width) ? width : 1024);
  const safeH = Math.max(200, Number.isFinite(height) ? height : 768);

  const isLandscapeMobile = safeW > safeH && safeW < 1024 && safeH < 540;
  const isMobile = safeW < 768 || isLandscapeMobile;
  const isCompactHeight = safeH < 640;
  const isCompactWidth = safeW < (isLandscapeMobile ? 640 : 360);

  const { verticalChrome, horizontalChrome, maxCellSize } = getChromeAllowances(
    safeW,
    safeH
  );

  const byHeight = Math.floor((safeH - verticalChrome) / BOARD_ROWS);
  const byWidth = Math.floor((safeW - horizontalChrome) / BOARD_COLS);
  const fit = Math.min(byHeight, byWidth);
  const cellSize = Math.max(HARD_MIN_CELL_SIZE, Math.min(maxCellSize, fit));

  return {
    cellSize,
    isMobile,
    isLandscapeMobile,
    isCompactHeight,
    isCompactWidth,
  };
}

export function useAdaptiveCellSize(): AdaptiveLayoutMetrics {
  const [metrics, setMetrics] = useState<AdaptiveLayoutMetrics>(() =>
    typeof window !== 'undefined'
      ? computeAdaptiveLayoutMetrics(window.innerWidth, window.innerHeight)
      : {
          cellSize: 24,
          isMobile: false,
          isLandscapeMobile: false,
          isCompactHeight: false,
          isCompactWidth: false,
        }
  );

  useEffect(() => {
    const update = () => {
      setMetrics(computeAdaptiveLayoutMetrics(window.innerWidth, window.innerHeight));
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
