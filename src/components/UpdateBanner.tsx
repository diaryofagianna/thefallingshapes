interface UpdateBannerProps {
  visible: boolean;
  onApply: () => void;
  onDismiss: () => void;
}

export function UpdateBanner({ visible, onApply, onDismiss }: UpdateBannerProps) {
  if (!visible) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Application update available"
      className="fixed bottom-3 right-3 z-40 max-w-[calc(100vw-24px)] flex flex-wrap items-center gap-2 rounded-[12px] border border-[#321E14] bg-[#FAF0DC] px-3 py-2 text-[11px] text-[#321E14] shadow-lg"
      style={{ fontFamily: 'var(--font-present)' }}
    >
      <span>new version ready</span>
      <button
        type="button"
        onClick={onApply}
        className="rounded-[7px] bg-[#F15F57] border border-[#321E14] px-2 py-0.5 text-[10px] font-medium text-[#321E14] hover:bg-[#FAB4B4] transition-colors cursor-pointer"
      >
        refresh
      </button>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss update notification"
        className="rounded-[7px] border border-[#321E14]/30 bg-[#F2E5CB] px-2 py-0.5 text-[10px] text-[#5F493C] hover:text-[#321E14] transition-colors cursor-pointer"
      >
        later
      </button>
    </div>
  );
}
