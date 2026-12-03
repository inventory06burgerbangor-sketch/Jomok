class CombatSoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoise(duration: number, filterFreq: number, gainPeak: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  playMenuClick() {
    this.playTone(540, 720, 0.06, 'triangle', 0.08);
  }

  playWhiff() {
    this.playNoise(0.08, 900, 0.07);
    this.playTone(220, 90, 0.07, 'sine', 0.04);
  }

  playLightHit() {
    this.playNoise(0.09, 1800, 0.16);
    this.playTone(170, 55, 0.11, 'triangle', 0.2);
  }

  playHeavyHit() {
    this.playNoise(0.16, 1200, 0.25);
    this.playTone(130, 34, 0.18, 'sawtooth', 0.22);
    this.playTone(260, 65, 0.12, 'square', 0.12);
  }

  playBlock() {
    this.playTone(760, 420, 0.08, 'square', 0.11);
    this.playNoise(0.05, 2400, 0.08);
  }

  playJump() {
    this.playTone(180, 420, 0.12, 'sine', 0.08);
  }

  playRageActivate() {
    this.playTone(220, 880, 0.28, 'sawtooth', 0.16);
    this.playTone(330, 1320, 0.3, 'triangle', 0.12);
  }

  playBerserk() {
    this.playNoise(0.24, 1500, 0.22);
    this.playTone(150, 620, 0.34, 'sawtooth', 0.2);
    setTimeout(() => this.playTone(440, 880, 0.25, 'triangle', 0.16), 90);
  }

  playRoundStart() {
    this.playTone(240, 180, 0.35, 'triangle', 0.16);
    setTimeout(() => this.playTone(440, 440, 0.22, 'square', 0.1), 160);
  }

  playKO() {
    this.playNoise(0.38, 700, 0.28);
    this.playTone(110, 28, 0.45, 'sawtooth', 0.28);
    setTimeout(() => this.playTone(90, 32, 0.35, 'triangle', 0.2), 90);
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      setTimeout(() => {
        this.playTone(freq, freq * 1.01, 0.24, 'triangle', 0.12);
      }, idx * 110);
    });
  }

  playEvents(events: import('./types').SoundEventName[]) {
    for (const ev of events) {
      switch (ev) {
        case 'whiff':
          this.playWhiff();
          break;
        case 'light_hit':
          this.playLightHit();
          break;
        case 'heavy_hit':
          this.playHeavyHit();
          break;
        case 'block':
          this.playBlock();
          break;
        case 'jump':
          this.playJump();
          break;
        case 'rage':
          this.playRageActivate();
          break;
        case 'berserk':
          this.playBerserk();
          break;
        case 'round_start':
          this.playRoundStart();
          break;
        case 'ko':
          this.playKO();
          break;
        case 'victory':
          this.playVictory();
          break;
      }
    }
  }
}

export const soundEngine = new CombatSoundEngine();
