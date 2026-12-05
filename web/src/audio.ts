/** Original synthesized SFX — no sampled game audio. */

export class MeadowAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  muted = false;

  unlock(): void {
    this.safe(() => {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      if (!this.ctx) {
        this.ctx = new Ctor();
        this.master = this.ctx.createGain();
        this.master.connect(this.ctx.destination);
        this.applyMute();
      }
      if (this.ctx.state === "suspended") void this.ctx.resume();
    });
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.safe(() => this.applyMute());
  }

  resume(): void {
    if (this.ctx?.state === "suspended") void this.ctx.resume();
  }

  hop(): void {
    this.safe(() => {
      this.tone(196, 0.09, "triangle", 0.07, 1.6);
      this.tone(294, 0.07, "sine", 0.04, 1, 0.02);
    });
  }

  gust(): void {
    this.safe(() => {
      this.noise(0.16, 0.045, 380, "bandpass");
      this.tone(440, 0.1, "sine", 0.03, 1.3);
    });
  }

  jar(): void {
    this.safe(() => {
      this.tone(660, 0.08, "sine", 0.05, 1);
      this.tone(880, 0.14, "triangle", 0.04, 1, 0.05);
      this.tone(1320, 0.18, "sine", 0.025, 1, 0.1);
    });
  }

  cling(): void {
    this.safe(() => this.tone(160, 0.07, "sine", 0.05, 0.6));
  }

  kick(): void {
    this.safe(() => {
      this.tone(240, 0.06, "triangle", 0.08, 1.5);
      this.tone(360, 0.1, "sine", 0.04, 1.2, 0.03);
    });
  }

  vine(): void {
    this.safe(() => this.sweep(180, 70, 0.28, 0.1));
  }

  fall(): void {
    this.safe(() => this.sweep(220, 55, 0.34, 0.11));
  }

  ui(): void {
    this.safe(() => this.tone(520, 0.06, "sine", 0.045, 1));
  }

  coin(): void {
    this.safe(() => {
      this.tone(740, 0.055, "sine", 0.05, 1);
      this.tone(980, 0.08, "triangle", 0.03, 1, 0.03);
    });
  }

  pull(): void {
    this.safe(() => {
      this.noise(0.14, 0.035, 260, "bandpass");
      this.tone(310, 0.12, "sine", 0.03, 1.2);
    });
  }

  private safe(fn: () => void): void {
    try {
      fn();
    } catch {
      /* WebView audio must never stop the climb */
    }
  }

  private applyMute(): void {
    if (!this.master || !this.ctx) return;
    this.master.gain.setTargetAtTime(this.muted ? 0 : 1, this.ctx.currentTime, 0.03);
  }

  private tone(freq: number, dur: number, type: OscillatorType, gain: number, wobble = 1, delay = 0): void {
    if (!this.ctx || !this.master || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    const detune = 1 + (Math.random() * 2 - 1) * 0.05 * wobble;
    osc.frequency.setValueAtTime(freq * detune, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
    osc.onended = () => {
      osc.disconnect();
      g.disconnect();
    };
  }

  private sweep(from: number, to: number, dur: number, gain: number): void {
    if (!this.ctx || !this.master || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  private noise(dur: number, gain: number, freq: number, type: BiquadFilterType): void {
    if (!this.ctx || !this.master || this.muted) return;
    const buffer = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * dur), this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    src.buffer = buffer;
    filter.type = type;
    filter.frequency.value = freq;
    g.gain.setValueAtTime(gain, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start();
    src.onended = () => {
      src.disconnect();
      filter.disconnect();
      g.disconnect();
    };
  }
}
