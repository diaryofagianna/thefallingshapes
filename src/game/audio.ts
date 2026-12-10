export type SoundEffect =
  | 'move'
  | 'rotate'
  | 'hold'
  | 'land'
  | 'clear'
  | 'tetris'
  | 'gameover'
  | 'levelup';

export class AudioEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;
  public volume = 0.75;

  public resume(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        try {
          this.ctx = new AudioCtx();
        } catch {
          this.ctx = null;
        }
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  public play(type: SoundEffect): void {
    if (!this.enabled || this.volume <= 0) return;
    this.resume();
    if (!this.ctx || this.ctx.state !== 'running') return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const volScale = Math.max(0, Math.min(1, this.volume));

    const playTone = (
      freq: number,
      oscType: OscillatorType,
      duration: number,
      baseVolume: number,
      freqEnd?: number,
      offset = 0
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = oscType;
      osc.frequency.setValueAtTime(freq, now + offset);
      if (freqEnd !== undefined && freqEnd > 0) {
        osc.frequency.exponentialRampToValueAtTime(freqEnd, now + offset + duration);
      }
      const peak = Math.max(0.002, baseVolume * volScale);
      gain.gain.setValueAtTime(peak, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + duration);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(now + offset);
      osc.stop(now + offset + duration);
    };

    switch (type) {
      case 'move':
        playTone(200, 'sine', 0.04, 0.04);
        break;
      case 'rotate':
        playTone(320, 'sine', 0.08, 0.06, 430);
        break;
      case 'hold':
        playTone(280, 'sine', 0.09, 0.06, 370);
        break;
      case 'land':
        playTone(120, 'triangle', 0.14, 0.09, 60);
        break;
      case 'clear':
        [523, 659, 784].forEach((freq, idx) => {
          playTone(freq, 'sine', 0.45, 0.08, undefined, idx * 0.06);
        });
        break;
      case 'tetris':
        [523, 659, 784, 1047].forEach((freq, idx) => {
          playTone(freq, 'sine', 0.55, 0.12, undefined, idx * 0.08);
        });
        break;
      case 'gameover':
        [330, 247, 185, 110].forEach((freq, idx) => {
          playTone(freq, 'sawtooth', 0.35, 0.08, undefined, idx * 0.22);
        });
        break;
      case 'levelup':
        [440, 554, 659, 880].forEach((freq, idx) => {
          playTone(freq, 'sine', 0.4, 0.1, undefined, idx * 0.1);
        });
        break;
    }
  }
}
