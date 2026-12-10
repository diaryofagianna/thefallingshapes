interface PoeticFooterProps {
  showOnMobile?: boolean;
}

export function PoeticFooter({ showOnMobile = false }: PoeticFooterProps) {
  return (
    <footer
      className={`text-center mt-5 pb-3 relative z-[2] ${
        showOnMobile ? 'max-md:mt-3' : 'max-md:hidden'
      }`}
    >
      <div
        className="text-[10px] tracking-[0.03em]"
        style={{
          fontFamily: 'var(--font-present)',
          color: 'var(--reading-ink-muted)',
        }}
      >
        © 2026 diaryofagianna. All rights reserved.
      </div>
    </footer>
  );
}
