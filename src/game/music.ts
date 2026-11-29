/**
 * Background music — one original, royalty-free loop per map (composed for this game)
 * plus a menu theme. Gapless Web Audio looping with soft cross-fades.
 */
type TrackId = 'lobby' | 's1' | 's2' | 's3' | 's4' | 's5' | 's6' | 's7';

/** Exact musical loop length of each file (seconds). */
const LOOP_SECS: Record<TrackId, number> = {
  lobby: 38.4,
  s1: 33.6842,
  s2: 43.6364,
  s3: 28.6567,
  s4: 41.7391,
  s5: 32.0,
  s6: 46.8293,
  s7: 41.7391,
};

const VOLUME = 0.36;
const FADE = 1.4;

class MusicPlayer {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private buffers = new Map<TrackId, Promise<AudioBuffer | null>>();
  private current: { id: TrackId; src: AudioBufferSourceNode; gain: GainNode } | null = null;
  private wanted: TrackId | null = null;
  private enabled = true;
  private unlocked = false;

  constructor() {
    if (typeof window === 'undefined') return;
    const unlock = () => {
      this.unlocked = true;
      this.ensure();
      if (this.ctx?.state === 'suspended') void this.ctx.resume();
      void this.apply();
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock);
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) void this.ctx.suspend();
      else if (this.enabled) void this.ctx.resume();
    });
  }

  private ensure(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = VOLUME * this.volume * 1.6;
    this.master.connect(this.ctx.destination);
    return this.ctx;
  }

  private load(id: TrackId): Promise<AudioBuffer | null> {
    let p = this.buffers.get(id);
    if (!p) {
      const ctx = this.ensure();
      p = !ctx
        ? Promise.resolve(null)
        : fetch(`./assets/music/${id}.mp3`)
            .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
            .then((ab) => new Promise<AudioBuffer>((res, rej) => ctx.decodeAudioData(ab, res, rej)))
            .catch(() => null);
      this.buffers.set(id, p);
    }
    return p;
  }

  private volume = 0.6;
  /** Music volume 0..1 (settings slider). */
  setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.master) this.master.gain.value = VOLUME * this.volume * 1.6;
  }

  setEnabled(v: boolean): void {
    this.enabled = v;
    void this.apply();
  }

  /** Ask for a track; null = silence. Safe to call every frame. */
  play(id: TrackId | null): void {
    if (id === this.wanted) return;
    this.wanted = id;
    void this.apply();
  }

  /** Music for the screen the player is on. */
  playFor(inBattle: boolean, season: number): void {
    const s = season >= 8 ? 3 : Math.max(1, Math.min(7, Math.floor(season) || 1));
    this.play(inBattle ? (`s${s}` as TrackId) : 'lobby');
  }

  private fadeOut(): void {
    const cur = this.current;
    if (!cur || !this.ctx) return;
    const t = this.ctx.currentTime;
    cur.gain.gain.cancelScheduledValues(t);
    cur.gain.gain.setValueAtTime(cur.gain.gain.value, t);
    cur.gain.gain.linearRampToValueAtTime(0, t + FADE);
    try {
      cur.src.stop(t + FADE + 0.05);
    } catch {
      /* already stopped */
    }
    this.current = null;
  }

  private async apply(): Promise<void> {
    const id = this.enabled ? this.wanted : null;
    if (!this.unlocked || !this.ensure()) return;
    if (this.current?.id === id) return;
    this.fadeOut();
    if (!id) return;
    const buf = await this.load(id);
    const ctx = this.ctx;
    if (!buf || !ctx || !this.master) return;
    // The wish may have changed while decoding
    if ((this.enabled ? this.wanted : null) !== id || this.current) return;
    if (ctx.state === 'suspended' && !document.hidden) void ctx.resume();
    const src = ctx.createBufferSource();
    src.buffer = buf;
    // Skip the MP3 encoder's leading silence so the loop is seamless
    const data = buf.getChannelData(0);
    let lead = 0;
    while (lead < Math.min(data.length, 8000) && Math.abs(data[lead]) < 1e-4) lead++;
    const start = lead / buf.sampleRate;
    src.loop = true;
    src.loopStart = start;
    src.loopEnd = Math.min(buf.duration, start + LOOP_SECS[id]);
    const gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(gain);
    gain.connect(this.master);
    const t = ctx.currentTime;
    gain.gain.linearRampToValueAtTime(1, t + FADE);
    src.start(t, start);
    this.current = { id, src, gain };
  }
}

export const music = new MusicPlayer();
