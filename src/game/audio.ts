// Tactile Plinko / Multiplier Pop + Anime Fantasy Combat Web Audio Engine
class CupAudioEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private lastPegAt = 0;
  private lastMulAt = 0;
  private mulPitchStep = 0;

  private master: GainNode | null = null;
  private volume = 0.8;

  setEnabled(v: boolean): void {
    this.enabled = v;
  }

  /** Sound-effects volume 0..1 (settings slider). */
  setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.master) this.master.gain.value = this.volume;
  }

  private out(ctx: AudioContext): AudioNode {
    if (!this.master) {
      this.master = ctx.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(ctx.destination);
    }
    return this.master;
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  unlock(): void {
    this.ensure();
  }

  resetPourPitch(): void {
    this.mulPitchStep = 0;
  }

  private ensure(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  playPegPing(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastPegAt < 38) return;
    this.lastPegAt = nowMs;
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    const f = 680 + Math.random() * 240;
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.exponentialRampToValueAtTime(f * 1.15, now + 0.035);
    g.gain.setValueAtTime(0.04, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(g);
    g.connect(this.out(ctx));
    osc.start(now);
    osc.stop(now + 0.05);
  }

  playGateMultiply(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastMulAt < 45) return;
    this.lastMulAt = nowMs;
    const ctx = this.ensure();
    if (!ctx) return;
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98];
    const freq = scale[this.mulPitchStep % scale.length];
    this.mulPitchStep = Math.min(scale.length - 1, this.mulPitchStep + 1);

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + 0.08);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(g);
    g.connect(this.out(ctx));
    osc.start(now);
    osc.stop(now + 0.12);
  }

  playCollectBall(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(1320, now + 0.05);
    g.gain.setValueAtTime(0.05, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(g);
    g.connect(this.out(ctx));
    osc.start(now);
    osc.stop(now + 0.065);
  }

  playAttack(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.065);
    g.gain.setValueAtTime(0.07, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(g);
    g.connect(this.out(ctx));
    osc.start(now);
    osc.stop(now + 0.075);
  }

  playBuyCard(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 1046.5].forEach((f, i) => {
      const t = now + i * 0.04;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(g);
      g.connect(this.out(ctx));
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  playFanfare(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
      const t = now + i * 0.065;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(g);
      g.connect(this.out(ctx));
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }
}

export const audio = new CupAudioEngine();
