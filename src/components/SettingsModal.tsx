import { useRef } from 'react';
import type { GameSettings } from '../game/types';
import { useAccessibleDialog } from '../hooks/useAccessibleDialog';

interface SettingsModalProps {
  open: boolean;
  settings: GameSettings;
  onUpdate: (next: GameSettings) => void;
  onClose: () => void;
}

export function SettingsModal({
  open,
  settings,
  onUpdate,
  onClose,
}: SettingsModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useAccessibleDialog(open, onClose, dialogRef);

  if (!open) return null;

  const toggle = (key: keyof GameSettings) => {
    const val = settings[key];
    if (typeof val === 'boolean') {
      onUpdate({ ...settings, [key]: !val });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#321E14]/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-[380px] rounded-[26px] bg-[#FAF0DC] border-[1.5px] border-[#321E14] p-[6px] shadow-2xl"
      >
        <div className="rounded-[20px] bg-[#FAF0DC] p-5 border border-[#321E14]/20 max-h-[85vh] overflow-y-auto">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div
                className="text-[13px]"
                style={{
                  fontFamily: 'var(--font-whisper)',
                  color: 'var(--reading-ink-muted)',
                }}
              >
                préférences
              </div>
              <h2
                id="settings-modal-title"
                className="text-[24px] font-light text-[#321E14] leading-none"
                style={{ fontFamily: 'var(--font-archive)' }}
              >
                settings
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close settings"
              className="px-3 py-1 rounded-[8px] border border-[#321E14]/30 text-[12px] text-[#321E14] bg-[#F2E5CB] hover:bg-[#FAB4B4]/45 cursor-pointer transition-colors"
              style={{ fontFamily: 'var(--font-voice)' }}
            >
              done
            </button>
          </div>

          <div className="flex flex-col gap-3">
            {/* Sound Toggle */}
            <div className="flex items-center justify-between py-2 border-b border-[#321E14]/15">
              <div>
                <div id="setting-sound-label" className="text-[14px] text-[#321E14]">
                  sound chimes
                </div>
                <div className="text-[11px] italic text-[#5F493C]">
                  gentle synthesized tones
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-labelledby="setting-sound-label"
                aria-checked={settings.soundEnabled}
                onClick={() => toggle('soundEnabled')}
                className={`px-3 py-1 rounded-[8px] text-[11px] cursor-pointer transition-colors ${
                  settings.soundEnabled
                    ? 'bg-[#F15F57] text-[#321E14] border border-[#321E14] font-medium'
                    : 'bg-[#F2E5CB] text-[#5F493C] border border-[#321E14]/25'
                }`}
                style={{ fontFamily: 'var(--font-present)' }}
              >
                {settings.soundEnabled ? 'on' : 'off'}
              </button>
            </div>

            {/* Volume */}
            <div className="py-2 border-b border-[#321E14]/15">
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="volume-slider" className="text-[14px] text-[#321E14]">
                  volume
                </label>
                <span
                  className="text-[11px] tabular-nums text-[#321E14]"
                  style={{ fontFamily: 'var(--font-present)' }}
                >
                  {Math.round(settings.volume * 100)}%
                </span>
              </div>
              <input
                id="volume-slider"
                type="range"
                min={0}
                max={100}
                value={Math.round(settings.volume * 100)}
                aria-valuetext={`${Math.round(settings.volume * 100)}%`}
                onChange={(e) =>
                  onUpdate({ ...settings, volume: Number(e.target.value) / 100 })
                }
                className="w-full accent-[#F15F57] cursor-pointer"
              />
            </div>

            {/* Starting Pace */}
            <div className="flex items-center justify-between py-2 border-b border-[#321E14]/15">
              <div>
                <div id="setting-pace-label" className="text-[14px] text-[#321E14]">
                  starting pace
                </div>
                <div className="text-[11px] italic text-[#5F493C]">
                  applies on new game
                </div>
              </div>
              <div role="group" aria-labelledby="setting-pace-label" className="flex gap-1">
                {[1, 2, 3, 4, 5].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    aria-pressed={settings.startLevel === lvl}
                    aria-label={`Starting pace ${lvl}`}
                    onClick={() => onUpdate({ ...settings, startLevel: lvl })}
                    className={`w-7 h-7 rounded-[7px] text-[11px] tabular-nums cursor-pointer transition-colors ${
                      settings.startLevel === lvl
                        ? 'bg-[#F15F57] text-[#321E14] border border-[#321E14] font-medium'
                        : 'bg-[#F2E5CB] text-[#5F493C] border border-[#321E14]/20 hover:text-[#321E14]'
                    }`}
                    style={{ fontFamily: 'var(--font-present)' }}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            {/* Next Queue Length */}
            <div className="flex items-center justify-between py-2 border-b border-[#321E14]/15">
              <div>
                <div id="setting-next-label" className="text-[14px] text-[#321E14]">
                  next queue
                </div>
                <div className="text-[11px] italic text-[#5F493C]">
                  upcoming shapes shown
                </div>
              </div>
              <div role="group" aria-labelledby="setting-next-label" className="flex gap-1">
                {([1, 3] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    aria-pressed={settings.nextCount === cnt}
                    aria-label={`Show ${cnt} upcoming ${cnt === 1 ? 'shape' : 'shapes'}`}
                    onClick={() => onUpdate({ ...settings, nextCount: cnt })}
                    className={`px-3 py-1 rounded-[7px] text-[11px] tabular-nums cursor-pointer transition-colors ${
                      settings.nextCount === cnt
                        ? 'bg-[#F15F57] text-[#321E14] border border-[#321E14] font-medium'
                        : 'bg-[#F2E5CB] text-[#5F493C] border border-[#321E14]/20 hover:text-[#321E14]'
                    }`}
                    style={{ fontFamily: 'var(--font-present)' }}
                  >
                    {cnt}
                  </button>
                ))}
              </div>
            </div>

            {/* Ghost Piece */}
            <div className="flex items-center justify-between py-2 border-b border-[#321E14]/15">
              <div>
                <div id="setting-ghost-label" className="text-[14px] text-[#321E14]">
                  landing shadow
                </div>
                <div className="text-[11px] italic text-[#5F493C]">
                  show ghost silhouette
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-labelledby="setting-ghost-label"
                aria-checked={settings.ghostEnabled}
                onClick={() => toggle('ghostEnabled')}
                className={`px-3 py-1 rounded-[8px] text-[11px] cursor-pointer transition-colors ${
                  settings.ghostEnabled
                    ? 'bg-[#F15F57] text-[#321E14] border border-[#321E14] font-medium'
                    : 'bg-[#F2E5CB] text-[#5F493C] border border-[#321E14]/25'
                }`}
                style={{ fontFamily: 'var(--font-present)' }}
              >
                {settings.ghostEnabled ? 'on' : 'off'}
              </button>
            </div>

            {/* Shape Symbols */}
            <div className="flex items-center justify-between py-2 border-b border-[#321E14]/15">
              <div>
                <div id="setting-symbols-label" className="text-[14px] text-[#321E14]">
                  shape symbols
                </div>
                <div className="text-[11px] italic text-[#5F493C]">
                  distinct marks for accessibility
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-labelledby="setting-symbols-label"
                aria-checked={settings.patternOverlay}
                onClick={() => toggle('patternOverlay')}
                className={`px-3 py-1 rounded-[8px] text-[11px] cursor-pointer transition-colors ${
                  settings.patternOverlay
                    ? 'bg-[#F15F57] text-[#321E14] border border-[#321E14] font-medium'
                    : 'bg-[#F2E5CB] text-[#5F493C] border border-[#321E14]/25'
                }`}
                style={{ fontFamily: 'var(--font-present)' }}
              >
                {settings.patternOverlay ? 'on' : 'off'}
              </button>
            </div>

            {/* Reduce Motion */}
            <div className="flex items-center justify-between py-2 border-b border-[#321E14]/15">
              <div>
                <div id="setting-motion-label" className="text-[14px] text-[#321E14]">
                  reduce motion
                </div>
                <div className="text-[11px] italic text-[#5F493C]">
                  calm particles &amp; flashes
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-labelledby="setting-motion-label"
                aria-checked={settings.reduceMotion}
                onClick={() => toggle('reduceMotion')}
                className={`px-3 py-1 rounded-[8px] text-[11px] cursor-pointer transition-colors ${
                  settings.reduceMotion
                    ? 'bg-[#F15F57] text-[#321E14] border border-[#321E14] font-medium'
                    : 'bg-[#F2E5CB] text-[#5F493C] border border-[#321E14]/25'
                }`}
                style={{ fontFamily: 'var(--font-present)' }}
              >
                {settings.reduceMotion ? 'on' : 'off'}
              </button>
            </div>

            {/* Auto Pause */}
            <div className="flex items-center justify-between py-2">
              <div>
                <div id="setting-autopause-label" className="text-[14px] text-[#321E14]">
                  auto-pause on tab switch
                </div>
                <div className="text-[11px] italic text-[#5F493C]">
                  pause quietly when leaving tab
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-labelledby="setting-autopause-label"
                aria-checked={settings.autoPauseOnTabSwitch}
                onClick={() => toggle('autoPauseOnTabSwitch')}
                className={`px-3 py-1 rounded-[8px] text-[11px] cursor-pointer transition-colors ${
                  settings.autoPauseOnTabSwitch
                    ? 'bg-[#F15F57] text-[#321E14] border border-[#321E14] font-medium'
                    : 'bg-[#F2E5CB] text-[#5F493C] border border-[#321E14]/25'
                }`}
                style={{ fontFamily: 'var(--font-present)' }}
              >
                {settings.autoPauseOnTabSwitch ? 'on' : 'off'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
