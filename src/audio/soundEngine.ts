class SoundEngine {
  private ctx: AudioContext | null = null;
  private out: AudioNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private lastBallClickAt = 0;
  private lastCushionAt = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();

      // Compressor stops the break shot from clipping
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -12;
      comp.ratio.value = 5;
      comp.attack.value = 0.002;
      comp.release.value = 0.12;
      comp.connect(this.ctx.destination);
      this.out = comp;

      const length = Math.floor(this.ctx.sampleRate * 0.5);
      this.noiseBuffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /** A decaying pitched ring. */
  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    volume: number,
    delay = 0,
    type: OscillatorType = 'sine'
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.out) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    osc.frequency.exponentialRampToValueAtTime(endFreq, start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), start + 0.001);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(this.out);
    osc.start(start);
    osc.stop(start + duration + 0.01);
  }

  /** A filtered noise burst: gives impacts their physical "contact" texture. */
  private noise(
    filterType: BiquadFilterType,
    freq: number,
    duration: number,
    volume: number,
    delay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.out || !this.noiseBuffer) return;
    const start = ctx.currentTime + delay;
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    source.buffer = this.noiseBuffer;
    filter.type = filterType;
    filter.frequency.value = freq;
    filter.Q.value = 0.9;
    gain.gain.setValueAtTime(Math.max(0.001, volume), start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.out);
    source.start(start, Math.random() * 0.2);
    source.stop(start + duration + 0.01);
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public playCueStrike(powerRatio: number): void {
    const p = Math.max(0, Math.min(1, powerRatio));
    const vol = 0.18 + p * 0.6;
    this.noise('bandpass', 1800 + p * 1200, 0.018, vol * 0.8); // leather tip
    this.tone(1250, 1100, 0.035, vol * 0.35); // ball ring
    this.tone(210 + p * 60, 90, 0.07, vol * 0.6, 0, 'triangle'); // cue body
  }

  public playBallHit(speed: number): void {
    const perfNow = performance.now();
    if (perfNow - this.lastBallClickAt < 9) return;
    this.lastBallClickAt = perfNow;

    const norm = Math.max(0.03, Math.min(1, speed / 1900));
    const vol = Math.pow(norm, 0.65) * 0.7;
    const pitch = 0.95 + Math.random() * 0.1; // no two clicks identical

    this.noise('highpass', 3500, 0.006, vol * 0.9);
    this.tone(2350 * pitch, 2300 * pitch, 0.04, vol * 0.5);
    this.tone(4150 * pitch, 4050 * pitch, 0.022, vol * 0.3 * (0.4 + norm));
    this.tone(6400 * pitch, 6300 * pitch, 0.012, vol * 0.2 * norm);
  }

  public playCushionHit(speed: number): void {
    const perfNow = performance.now();
    if (perfNow - this.lastCushionAt < 30) return;
    this.lastCushionAt = perfNow;

    const norm = Math.max(0.04, Math.min(1, speed / 1700));
    const vol = Math.pow(norm, 0.7) * 0.6;

    this.noise('lowpass', 500 + norm * 700, 0.05, vol); // rubber slap
    this.tone(130 + norm * 40, 65, 0.1, vol * 0.8); // wooden rail
  }

  public playPocketDrop(): void {
    this.noise('lowpass', 900, 0.07, 0.35); // leather catch
    this.tone(165, 70, 0.13, 0.4);
    // Ball settling in the pocket
    [0.09, 0.15, 0.19].forEach((delay, i) => {
      const vol = 0.18 / (i + 1);
      this.noise('bandpass', 1400, 0.015, vol, delay);
      this.tone(240, 150, 0.045, vol, delay);
    });
    this.noise('lowpass', 260, 0.3, 0.12, 0.2); // roll down the return
  }

  public playFoul(): void {
    this.tone(233, 220, 0.14, 0.2, 0, 'triangle');
    this.tone(175, 165, 0.22, 0.2, 0.13, 'triangle');
  }

  public playWin(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      this.tone(freq, freq, 0.35, 0.16, i * 0.09, 'triangle');
      this.tone(freq * 2, freq * 2, 0.2, 0.04, i * 0.09);
    });
  }

  public playUiTap(): void {
    this.tone(620, 380, 0.03, 0.08);
  }

  public playTimerTick(urgent = false): void {
    this.tone(urgent ? 880 : 720, 520, 0.04, urgent ? 0.11 : 0.07);
  }
}

export const soundEngine = new SoundEngine();