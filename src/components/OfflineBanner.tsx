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
      className="fixed bottom-4 left-4 z-40 rounded-[10px] border border-[#321E14]/35 bg-[#FAF0DC]/95 px-3 py-1.5 text-[11px] text-[#321E14] shadow-lg"
      style={{ fontFamily: 'var(--font-present)' }}
    >
      offline · saved locally
    </div>
  );
}
