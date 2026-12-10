import { useMemo } from 'react';

interface AtmosphereProps {
  levelFlashKey: number;
}

export function Atmosphere({ levelFlashKey }: AtmosphereProps) {
  const motes = useMemo(
    () =>
      Array.from({ length: 18 }, (_, idx) => ({
        id: idx,
        left: `${((idx * 37 + 11) % 96) + 2}%`,
        delay: `${(idx * 1.7) % 20}s`,
        duration: `${15 + ((idx * 3.1) % 12)}s`,
      })),
    []
  );

  return (
    <div className="fixed inset-0 pointer-events-none z-[1]" aria-hidden="true">
      <div className="grain-layer" />
      <div className="vignette-layer" />
      <div className="light-wash-layer" />
      {levelFlashKey > 0 && <div key={levelFlashKey} className="level-flash active" />}
      <div className="absolute inset-0 overflow-hidden">
        {motes.map((mote) => (
          <div
            key={mote.id}
            className="mote"
            style={{
              left: mote.left,
              animationDelay: mote.delay,
              animationDuration: mote.duration,
            }}
          />
        ))}
      </div>
    </div>
  );
}
