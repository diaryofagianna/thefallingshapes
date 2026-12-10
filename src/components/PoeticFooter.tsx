export function PoeticFooter() {
  return (
    <footer className="text-center mt-5 pb-3 relative z-[2] max-md:hidden">
      <div
        className="text-[13px] italic"
        style={{ fontFamily: 'var(--font-voice)', color: 'var(--reading-ink-muted)' }}
      >
        &ldquo;pour les moments qui restent.&rdquo;
      </div>
      <div
        className="text-[17px] mt-1"
        style={{
          fontFamily: 'var(--font-memory)',
          color: 'var(--reading-ink)',
        }}
      >
        — the little gianna <span style={{ color: 'var(--brand-coral)' }}>✿</span>
      </div>
    </footer>
  );
}
