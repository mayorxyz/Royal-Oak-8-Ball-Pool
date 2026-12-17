class SoundEngine {
  private ctx: AudioContext | null = null;
  private out: AudioNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private backgrounded = false;
  private lastBallClickAt = 0;
  private lastCushionAt = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted || this.backgrounded || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();

      // Compressor prevents clipping on hard break shots and glues the sounds together
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -12;
      comp.ratio.value = 6;
      comp.attack.value = 0.002;
      comp.release.value = 0.1;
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
    filter.Q.value = 1.5; // Tighter Q for a crisp "pop" rather than a wide hiss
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
    if (muted && this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    } else if (!muted && !this.backgrounded && this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public suspendForBackground(): void {
    this.backgrounded = true;
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  public resumeFromBackground(): void {
    this.backgrounded = false;
    if (!this.muted && this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public playCueStrike(powerRatio: number): void {
    const p = Math.max(0, Math.min(1, powerRatio));
    const vol = 0.2 + p * 0.5;
    
    // Leather tip on hard resin: a sharp, crisp mid-range crack
    this.noise('bandpass', 2500 + p * 1000, 0.012, vol * 0.6); 
    
    // Subtle wood body resonance of the cue
    this.tone(180, 140, 0.04, vol * 0.3, 0, 'triangle'); 
  }

  public playBallHit(speed: number): void {
    const perfNow = performance.now();
    // Debounce to prevent machine-gun effect on rapid multi-ball breaks
    if (perfNow - this.lastBallClickAt < 10) return;
    this.lastBallClickAt = perfNow;

    const norm = Math.max(0.05, Math.min(1, speed / 1800));
    const vol = Math.pow(norm, 0.65) * 0.8;
    const pitch = 0.98 + Math.random() * 0.04; // Subtle organic variation

    // 1. The Initial "Crack" (Transient)
    // Very short, sharp bandpass noise. This is the physical impact of hard resin.
    this.noise('bandpass', 3200 * pitch, 0.006, vol * 0.7, 0);

    // 2. The "Clack" Resonance (Body)
    // The true sound of phenolic resin: mid-high frequency, decaying very fast.
    // Triangle wave gives it a slightly hollow, hard-plastic character without being metallic.
    this.tone(2100 * pitch, 1700 * pitch, 0.035, vol * 0.65, 0, 'triangle');

    // 3. The "Ping" (High-end hardness)
    // Only on medium-to-hard hits. Adds the perception of extreme density/hardness.
    if (norm > 0.3) {
      this.tone(4200 * pitch, 3800 * pitch, 0.018, vol * 0.25, 0, 'sine');
    }
  }

  public playCushionHit(speed: number): void {
    const perfNow = performance.now();
    if (perfNow - this.lastCushionAt < 25) return;
    this.lastCushionAt = perfNow;

    const norm = Math.max(0.05, Math.min(1, speed / 1600));
    const vol = Math.pow(norm, 0.7) * 0.65;

    // Rubber cushion: needs to sound like a tight "thwack", not a dull thud.
    this.noise('bandpass', 600 + norm * 400, 0.035, vol * 0.7); 
    
    // Wooden rail resonance behind the rubber
    this.tone(180 + norm * 40, 120, 0.08, vol * 0.5, 0, 'sine'); 
  }

  public playPocketDrop(): void {
    // Initial felt/leather catch (crisp, not muddy)
    this.noise('bandpass', 1200, 0.04, 0.35); 
    this.tone(220, 140, 0.1, 0.4, 0, 'sine');
    
    // Ball clunking against the wood/metal of the pocket mechanism
    [0.08, 0.14, 0.19].forEach((delay, i) => {
      const vol = 0.25 / (i + 1);
      this.noise('bandpass', 1500, 0.015, vol, delay);
      this.tone(350, 250, 0.04, vol, delay, 'triangle');
    });
    
    // Roll down the return (deeper, rumbly)
    this.noise('lowpass', 250, 0.25, 0.15, 0.2); 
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