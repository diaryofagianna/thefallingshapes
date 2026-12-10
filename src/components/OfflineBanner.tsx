import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineBanner() {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-3 left-3 z-40 max-w-[calc(100vw-24px)] rounded-[10px] border border-[#321E14]/35 bg-[#FAF0DC]/95 px-3 py-1.5 text-[11px] text-[#321E14] shadow-lg"
      style={{ fontFamily: 'var(--font-present)' }}
    >
      offline · saved locally
    </div>
  );
}
