class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  playKick(power = 0.6): void {
    try {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const pitchJitter = 0.92 + Math.random() * 0.16;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime((135 + power * 45) * pitchJitter, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.13);

      gain.gain.setValueAtTime(0.28 + power * 0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    } catch {
      // Ignore blocked browser audio
    }
  }

  playCrossbar(): void {
    try {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const freqs = [520, 785, 1140];
      for (const f of freqs) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.46);
      }
    } catch {
      // Ignore blocked browser audio
    }
  }

  playSkillWhoosh(): void {
    try {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.18);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.22);
    } catch {
      // Ignore blocked browser audio
    }
  }

  playTackle(): void {
    try {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.18);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.2);
    } catch {
      // Ignore blocked browser audio
    }
  }

  playGoalCheer(): void {
    try {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime;

      const notes = [330, 415.3, 493.88, 659.25];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.045);
        gain.gain.setValueAtTime(0.001, now + i * 0.045);
        gain.gain.linearRampToValueAtTime(0.12, now + i * 0.045 + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.045);
        osc.stop(now + 0.8);
      });

      const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * 0.8));
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.45));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 900;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.14, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);
    } catch {
      // Ignore blocked browser audio
    }
  }

  playWhistle(): void {
    try {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(2650, now);
      lfo.frequency.setValueAtTime(38, now);
      lfoGain.gain.setValueAtTime(95, now);

      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.03);
      gain.gain.setValueAtTime(0.12, now + 0.25);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

      osc.connect(gain);
      gain.connect(ctx.destination);
      lfo.start(now);
      osc.start(now);
      lfo.stop(now + 0.39);
      osc.stop(now + 0.39);
    } catch {
      // Ignore blocked browser audio
    }
  }

  playGymRepTick(completed = false): void {
    try {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const freqs = completed ? [523.25, 659.25, 783.99] : [440, 554.37];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + idx * 0.055);
        gain.gain.setValueAtTime(0.001, now + idx * 0.055);
        gain.gain.linearRampToValueAtTime(0.11, now + idx * 0.055 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.24);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.055);
        osc.stop(now + idx * 0.055 + 0.25);
      });
    } catch {
      // Ignore blocked browser audio
    }
  }

  private anthemTimerId: number | null = null;

  stopAnthemOrchestra(): void {
    if (this.anthemTimerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.anthemTimerId);
      this.anthemTimerId = null;
    }
  }

  startAnthemOrchestra(
    onSectionChange?: (section: 'heroic' | 'interlude' | 'sad') => void,
  ): void {
    this.stopAnthemOrchestra();
    if (this.muted || typeof window === 'undefined') return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    // March-like solemn Egyptian anthem progression -> lyrical interlude -> melancholic minor strings
    const heroicBar = [261.63, 293.66, 329.63, 392.0, 349.23, 329.63, 293.66, 261.63];
    const interludeBar = [293.66, 329.63, 392.0, 440.0];
    const sadBar = [220.0, 261.63, 329.63, 293.66, 261.63, 246.94, 220.0, 196.0];

    let step = 0;
    const playStep = () => {
      if (this.muted) return;
      try {
        const c = this.ensureCtx();
        if (!c) return;
        const now = c.currentTime;
        const section: 'heroic' | 'interlude' | 'sad' =
          step < 16 ? 'heroic' : step < 20 ? 'interlude' : 'sad';
        onSectionChange?.(section);

        const freq =
          section === 'heroic'
            ? heroicBar[step % heroicBar.length]
            : section === 'interlude'
              ? interludeBar[(step - 16) % interludeBar.length]
              : sadBar[(step - 20) % sadBar.length];

        const pad = c.createOscillator();
        const padGain = c.createGain();
        pad.type = section === 'heroic' ? 'sawtooth' : 'sine';
        pad.frequency.setValueAtTime(freq * 0.5, now);

        const filter = c.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = section === 'heroic' ? 880 : 540;

        padGain.gain.setValueAtTime(0.001, now);
        padGain.gain.linearRampToValueAtTime(section === 'heroic' ? 0.055 : 0.045, now + 0.08);
        padGain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);

        pad.connect(filter);
        filter.connect(padGain);
        padGain.connect(c.destination);
        pad.start(now);
        pad.stop(now + 0.75);

        step = (step + 1) % 32;
      } catch {
        // Ignore audio scheduling error
      }
    };

    playStep();
    this.anthemTimerId = window.setInterval(playStep, 780);
  }

  playWalkoutReveal(isShapeshifter = false): void {
    try {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const chord = isShapeshifter
        ? [261.63, 329.63, 392.0, 523.25, 659.25, 783.99]
        : [293.66, 369.99, 440.0, 587.33];

      chord.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = isShapeshifter && idx % 2 === 0 ? 'sawtooth' : 'triangle';
        const t0 = now + idx * 0.08;
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(0.001, t0);
        gain.gain.linearRampToValueAtTime(isShapeshifter ? 0.12 : 0.09, t0 + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.9);

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = isShapeshifter ? 2400 : 1600;

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 0.95);
      });
    } catch {
      // Ignore blocked browser audio
    }
  }

  private introVoiceEl: HTMLAudioElement | null = null;

  stopIntroAudio(): void {
    if (this.introVoiceEl) {
      try {
        this.introVoiceEl.pause();
        this.introVoiceEl.currentTime = 0;
      } catch {
        // Ignore stop errors
      }
      this.introVoiceEl = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }

  /**
   * Unlocks Web Audio inside a user gesture and returns whether audio is active.
   */
  unlockAudio(): boolean {
    const ctx = this.ensureCtx();
    return Boolean(ctx && ctx.state === 'running');
  }

  /**
   * Deep cinematic stadium intro sting (sub-bass swell + electric chord) matching the 7-frame launch reveal.
   */
  playFcIntroSting(): void {
    try {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime;

      // Sub-bass rising swell
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(52, now);
      sub.frequency.exponentialRampToValueAtTime(36, now + 1.45);
      subGain.gain.setValueAtTime(0.001, now);
      subGain.gain.linearRampToValueAtTime(0.32, now + 0.14);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.6);
      sub.connect(subGain);
      subGain.connect(ctx.destination);
      sub.start(now);
      sub.stop(now + 1.65);

      // Electric blue stadium pad chord (D minor / power fifth tension -> bright shimmer)
      const padNotes = [146.83, 220.0, 293.66, 440.0];
      padNotes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = i % 2 === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(280, now);
        filter.frequency.exponentialRampToValueAtTime(2400, now + 0.9);
        filter.frequency.exponentialRampToValueAtTime(520, now + 2.2);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.045, now + 0.25);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 2.3);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 2.35);
      });
    } catch {
      // Ignore blocked browser audio
    }
  }

  /**
   * Dramatic bass boom + electric sweep synced with the Zoom-In impact frame (Frame 4).
   */
  playFcIntroImpact(): void {
    try {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime;

      const boom = ctx.createOscillator();
      const boomGain = ctx.createGain();
      boom.type = 'sine';
      boom.frequency.setValueAtTime(128, now);
      boom.frequency.exponentialRampToValueAtTime(28, now + 0.45);
      boomGain.gain.setValueAtTime(0.38, now);
      boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      boom.connect(boomGain);
      boomGain.connect(ctx.destination);
      boom.start(now);
      boom.stop(now + 0.52);

      // High-energy filtered noise burst (shockwave whoosh)
      const len = Math.max(1, Math.floor(ctx.sampleRate * 0.35));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.11));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(400, now);
      bp.frequency.exponentialRampToValueAtTime(2800, now + 0.25);
      bp.Q.value = 1.4;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.18, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      noise.connect(bp);
      bp.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);
    } catch {
      // Ignore blocked browser audio
    }
  }

  /**
   * Subtle crisp confirmation chord when loading finishes at 100% (Frame 7).
   */
  playFcIntroReady(): void {
    try {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const freqs = [293.66, 440.0, 587.33, 880.0];
      freqs.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const t = now + i * 0.04;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.065, t + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.72);
      });
    } catch {
      // Ignore blocked browser audio
    }
  }

  /**
   * Plays a base64 WAV/audio voice clip, resolving to 'played' or 'blocked'.
   */
  async playVoiceBase64(
    base64Audio: string,
    mimeType = 'audio/wav',
  ): Promise<'played' | 'blocked'> {
    if (this.muted || typeof window === 'undefined') return 'blocked';
    try {
      this.stopIntroAudio();
      const el = new Audio(`data:${mimeType};base64,${base64Audio}`);
      el.volume = 1;
      el.preload = 'auto';
      this.introVoiceEl = el;
      await el.play();
      return 'played';
    } catch {
      return 'blocked';
    }
  }

  /**
   * Lightweight browser speech fallback if the TTS endpoint is unavailable.
   */
  playIntroSpeechFallback(phrase = 'Simsom Sports! خش وشوف اللي جوه الجيم!'): boolean {
    if (this.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return false;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(phrase);
      utter.lang = /[\u0600-\u06FF]/.test(phrase) ? 'ar-EG' : 'en-US';
      utter.rate = 0.94;
      utter.pitch = 0.68;
      utter.volume = 1;
      const voices = window.speechSynthesis.getVoices();
      const matchVoice =
        voices.find((v) => /^ar/i.test(v.lang)) ||
        voices.find((v) => /en/i.test(v.lang) && /male|david|mark|alex|daniel/i.test(v.name)) ||
        voices.find((v) => /^en[-_]/i.test(v.lang));
      if (matchVoice) utter.voice = matchVoice;
      window.speechSynthesis.speak(utter);
      return true;
    } catch {
      return false;
    }
  }
}

export const soundEngine = new SoundEngine();

