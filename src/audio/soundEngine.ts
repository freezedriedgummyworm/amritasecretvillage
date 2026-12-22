// Procedural Web Audio API synthesizer (0 KB bundled audio files)
class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  constructor() {
    try {
      this.muted = localStorage.getItem('asv_sound_muted') === '1';
    } catch {
      // storage unavailable
    }
  }

  unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    try {
      localStorage.setItem('asv_sound_muted', muted ? '1' : '0');
    } catch {
      // ignore
    }
  }

  /** Public synth blip for game SFX: freq Hz, duration s, wave, volume, optional glide target, delay s */
  blip(freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.07, endFreq?: number, delay = 0): void {
    this.tone(freq, duration, type, volume, endFreq, delay);
  }

  /** Rising pop for merge combos (combo >= 1) */
  combo(n: number): void {
    const base = 440 * Math.pow(1.122, Math.min(10, Math.max(0, n)));
    this.tone(base, 0.09, 'triangle', 0.07, base * 1.5);
    this.tone(base * 1.5, 0.12, 'sine', 0.05, undefined, 0.05);
  }

  thud(): void {
    this.tone(150, 0.1, 'sine', 0.09, 70);
  }

  isMuted(): boolean {
    return this.muted;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    endFreq?: number,
    delay = 0
  ): void {
    if (this.muted || !this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    const start = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), start + duration);
    }

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  tap(): void {
    this.tone(560, 0.055, 'triangle', 0.06, 420);
  }

  pop(): void {
    this.tone(380, 0.08, 'sine', 0.08, 690);
  }

  select(): void {
    this.tone(523.25, 0.07, 'sine', 0.065);
    this.tone(659.25, 0.09, 'sine', 0.055, undefined, 0.045);
  }

  locked(): void {
    this.tone(210, 0.09, 'sawtooth', 0.045, 165);
    this.tone(175, 0.11, 'sawtooth', 0.035, 140, 0.07);
  }

  claimFanfare(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.tone(n, 0.16, 'triangle', 0.075, undefined, i * 0.075);
    });
  }

  coin(): void {
    this.tone(987.77, 0.08, 'sine', 0.06);
    this.tone(1318.51, 0.18, 'sine', 0.065, undefined, 0.06);
  }

  paperPlane(): void {
    this.tone(320, 0.18, 'triangle', 0.055, 880);
  }
}

export const sound = new SoundEngine();
