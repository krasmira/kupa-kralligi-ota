/**
 * "Ok Atışı" — between-wave archery mini game (replaces the ball-drop board).
 * Drag anywhere to aim the royal bow, release to shoot. Hit moving bullseyes,
 * balloons and treasure chests to earn balls (the card-shop currency).
 * Self-contained: its own state, update, input and drawing.
 */
import { STAGE_H, STAGE_W } from './types';
import { drawPourBackdrop } from './pourArt';

const FONT = '"Titan One", "Baloo 2", system-ui, sans-serif';
const INK = '#0F1618';

export const BOW_X = STAGE_W / 2;
export const BOW_Y = 680;
const ARROW_SPEED = 980;
const TOP_LIMIT = 96;

type TargetKind = 'bullseye' | 'balloon' | 'goldBalloon' | 'chest' | 'skull';

interface Target {
  id: number;
  kind: TargetKind;
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  phase: number;
  hitFlash: number;
  dead: boolean;
  deadT: number;
}

interface Arrow {
  x: number;
  y: number;
  vx: number;
  vy: number;
  hitAny: boolean;
  stuckTo: number | null;
  stuckDx: number;
  stuckDy: number;
  life: number;
  done: boolean;
  hits: Set<number>;
}

interface Pop {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  scale: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

export class ArcheryGame {
  arrowsLeft: number;
  readonly arrowsTotal: number;
  score = 0;
  started = false;
  finished = false;
  private bonusMult: number;
  private targets: Target[] = [];
  private arrows: Arrow[] = [];
  private pops: Pop[] = [];
  private sparks: Spark[] = [];
  private nextId = 1;
  private aimX = BOW_X;
  private aimY = 300;
  private aiming = false;
  private draw = 0; // 0..1 bow draw amount
  private combo = 0;
  private endGrace = 0;
  private spawnTimer = 0;
  private chestTimer = 3.5;
  private time = 0;
  private shake = 0;

  constructor(arrows: number, bonusMult: number, stage: number) {
    this.arrowsLeft = arrows;
    this.arrowsTotal = arrows;
    this.bonusMult = bonusMult;
    const spd = 0.88 + Math.min(0.45, (stage - 1) * 0.04);
    // Three moving bullseyes on different lanes
    this.addTarget('bullseye', 110, 205, 33, 95 * spd);
    this.addTarget('bullseye', 320, 330, 33, -125 * spd);
    this.addTarget('bullseye', 200, 455, 33, 80 * spd);
    // A few balloons already floating
    for (let i = 0; i < 4; i++) this.spawnBalloon(560 - i * 110);
    // One skull to avoid
    this.addTarget('skull', 60, 268, 20, 150 * spd);
  }

  private addTarget(kind: TargetKind, x: number, y: number, r: number, vx: number, vy = 0): Target {
    const t: Target = { id: this.nextId++, kind, x, y, r, vx, vy, phase: Math.random() * 6, hitFlash: 0, dead: false, deadT: 0 };
    this.targets.push(t);
    return t;
  }

  private spawnBalloon(y = STAGE_H - 120): void {
    const gold = Math.random() < 0.14;
    this.addTarget(gold ? 'goldBalloon' : 'balloon', 50 + Math.random() * (STAGE_W - 100), y, 19, 0, -(38 + Math.random() * 26));
  }

  // ── Input ──
  aimAt(x: number, y: number): void {
    if (this.finished) return;
    this.aiming = true;
    this.aimX = x;
    this.aimY = Math.min(y, BOW_Y - 40);
  }

  release(): void {
    if (!this.aiming || this.finished) return;
    this.aiming = false;
    if (this.arrowsLeft <= 0 || this.draw < 0.25) {
      this.draw = 0;
      return;
    }
    const dx = this.aimX - BOW_X;
    const dy = this.aimY - BOW_Y;
    const len = Math.hypot(dx, dy) || 1;
    const power = 0.75 + this.draw * 0.25;
    this.arrows.push({
      x: BOW_X,
      y: BOW_Y - 10,
      vx: (dx / len) * ARROW_SPEED * power,
      vy: (dy / len) * ARROW_SPEED * power,
      hitAny: false,
      stuckTo: null,
      stuckDx: 0,
      stuckDy: 0,
      life: 2.2,
      done: false,
      hits: new Set(),
    });
    this.arrowsLeft -= 1;
    this.started = true;
    this.draw = 0;
  }

  /** Points earned → balls awarded */
  get balls(): number {
    return Math.round(this.score * this.bonusMult);
  }

  private award(points: number, x: number, y: number, label: string, color: string): void {
    const mult = this.combo >= 5 ? 2 : this.combo >= 3 ? 1.5 : 1;
    const pts = Math.round(points * mult);
    this.score += pts;
    this.pops.push({ x, y, text: `${label} +${pts}`, color, life: 1.1, scale: points >= 6 ? 1.25 : 1 });
  }

  private burst(x: number, y: number, color: string, n: number): void {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 60 + Math.random() * 180;
      this.sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: 0.5 + Math.random() * 0.3, color });
    }
    if (this.sparks.length > 140) this.sparks.splice(0, this.sparks.length - 140);
  }

  // ── Simulation ──
  update(dt: number): void {
    this.time += dt;
    this.shake = Math.max(0, this.shake - dt * 30);
    this.draw = this.aiming ? Math.min(1, this.draw + dt * 3.2) : Math.max(0, this.draw - dt * 6);

    // Targets
    for (const t of this.targets) {
      t.hitFlash = Math.max(0, t.hitFlash - dt * 3);
      if (t.dead) {
        t.deadT += dt;
        continue;
      }
      t.phase += dt;
      if (t.kind === 'balloon' || t.kind === 'goldBalloon') {
        t.y += t.vy * dt;
        t.x += Math.sin(t.phase * 1.6) * 18 * dt;
        if (t.y < TOP_LIMIT - 30) t.dead = true;
      } else {
        t.x += t.vx * dt;
        const m = t.r + 12;
        if (t.x < m) {
          t.x = m;
          t.vx = Math.abs(t.vx);
        } else if (t.x > STAGE_W - m) {
          t.x = STAGE_W - m;
          t.vx = -Math.abs(t.vx);
        }
        if (t.kind === 'skull') t.y += Math.sin(t.phase * 2.4) * 22 * dt;
        if (t.kind === 'chest' && (t.x <= m + 1 || t.x >= STAGE_W - m - 1) && t.phase > 1) t.dead = true;
      }
    }
    this.targets = this.targets.filter((t) => !t.dead || t.deadT < 0.6);

    // Spawning
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = 1.1 + Math.random() * 0.6;
      if (this.targets.filter((t) => !t.dead && (t.kind === 'balloon' || t.kind === 'goldBalloon')).length < 6) this.spawnBalloon();
    }
    this.chestTimer -= dt;
    if (this.chestTimer <= 0) {
      this.chestTimer = 5 + Math.random() * 3;
      if (!this.targets.some((t) => t.kind === 'chest' && !t.dead)) {
        const fromLeft = Math.random() < 0.5;
        const c = this.addTarget('chest', fromLeft ? 40 : STAGE_W - 40, 140, 24, fromLeft ? 165 : -165);
        c.phase = 0;
      }
    }

    // Arrows
    for (const a of this.arrows) {
      if (a.done) continue;
      if (a.stuckTo !== null) {
        const t = this.targets.find((tt) => tt.id === a.stuckTo);
        if (t && !t.dead) {
          a.x = t.x + a.stuckDx;
          a.y = t.y + a.stuckDy;
        }
        a.life -= dt;
        if (a.life <= 0) a.done = true;
        continue;
      }
      const steps = 3;
      for (let s = 0; s < steps && a.stuckTo === null; s++) {
        a.x += (a.vx * dt) / steps;
        a.y += (a.vy * dt) / steps;
        const tipX = a.x;
        const tipY = a.y;
        for (const t of this.targets) {
          if (t.dead || a.hits.has(t.id)) continue;
          const d = Math.hypot(tipX - t.x, tipY - t.y);
          if (d > t.r) continue;
          a.hits.add(t.id);
          if (!a.hitAny) {
            a.hitAny = true;
            this.combo += 1;
          }
          t.hitFlash = 1;
          this.shake = Math.max(this.shake, 4);
          switch (t.kind) {
            case 'bullseye': {
              const ring = d / t.r;
              if (ring < 0.3) {
                this.award(6, t.x, t.y - 36, 'TAM İSABET', '#FDE047');
                this.burst(t.x, t.y, '#FDE047', 16);
                this.shake = 8;
              } else if (ring < 0.65) {
                this.award(3, t.x, t.y - 36, 'İYİ', '#86EFAC');
                this.burst(t.x, t.y, '#86EFAC', 8);
              } else {
                this.award(1, t.x, t.y - 36, 'KENAR', '#E2E8F0');
                this.burst(t.x, t.y, '#E2E8F0', 5);
              }
              a.stuckTo = t.id;
              a.stuckDx = tipX - t.x;
              a.stuckDy = tipY - t.y;
              a.life = 1.4;
              break;
            }
            case 'balloon':
            case 'goldBalloon': {
              const gold = t.kind === 'goldBalloon';
              this.award(gold ? 5 : 2, t.x, t.y - 24, gold ? 'ALTIN' : 'POP', gold ? '#FDE047' : '#F9A8D4');
              this.burst(t.x, t.y, gold ? '#FDE047' : '#F472B6', 10);
              t.dead = true; // arrows pierce balloons and keep flying
              break;
            }
            case 'chest': {
              this.award(10, t.x, t.y - 34, 'HAZİNE', '#FBBF24');
              this.burst(t.x, t.y, '#FBBF24', 22);
              t.dead = true;
              a.stuckTo = null;
              this.shake = 9;
              break;
            }
            case 'skull': {
              this.score = Math.max(0, this.score - 3);
              this.combo = 0;
              this.pops.push({ x: t.x, y: t.y - 28, text: '-3', color: '#F87171', life: 1, scale: 1.1 });
              this.burst(t.x, t.y, '#A855F7', 12);
              a.done = true;
              break;
            }
          }
          if (a.stuckTo !== null || a.done) break;
        }
      }
      if (a.stuckTo === null && (a.y < TOP_LIMIT - 20 || a.x < -30 || a.x > STAGE_W + 30)) {
        a.done = true;
        if (!a.hitAny) this.combo = 0;
      }
    }
    this.arrows = this.arrows.filter((a) => !a.done);

    // FX
    for (const p of this.pops) {
      p.life -= dt;
      p.y -= 34 * dt;
    }
    this.pops = this.pops.filter((p) => p.life > 0);
    for (const s of this.sparks) {
      s.life -= dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 380 * dt;
    }
    this.sparks = this.sparks.filter((s) => s.life > 0);

    // End
    if (this.arrowsLeft <= 0 && this.arrows.every((a) => a.stuckTo !== null)) {
      this.endGrace += dt;
      if (this.endGrace > 1.1) this.finished = true;
    }
  }

  // ── Drawing ──
  render(ctx: CanvasRenderingContext2D): void {
    const time = this.time;
    ctx.save();
    if (this.shake > 0) ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    drawPourBackdrop(ctx, time);

    // Lane rails for moving targets
    for (const y of [205, 330, 455, 140]) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
      ctx.fillRect(18, y + 30, STAGE_W - 36, 5);
      ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
      ctx.fillRect(18, y + 30, STAGE_W - 36, 1.5);
    }

    for (const t of this.targets) this.drawTarget(ctx, t, time);

    // Aim guide
    if (this.aiming && this.arrowsLeft > 0) {
      const dx = this.aimX - BOW_X;
      const dy = this.aimY - BOW_Y;
      const len = Math.hypot(dx, dy) || 1;
      for (let i = 1; i <= 9; i++) {
        const d = i * 38;
        const px = BOW_X + (dx / len) * d;
        const py = BOW_Y - 10 + (dy / len) * d;
        if (py < TOP_LIMIT) break;
        ctx.globalAlpha = (1 - i / 10) * (0.45 + this.draw * 0.55);
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(px, py, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    for (const a of this.arrows) this.drawArrow(ctx, a.x, a.y, Math.atan2(a.vy, a.vx));

    this.drawBow(ctx);

    // Sparks & popups
    for (const s of this.sparks) {
      ctx.globalAlpha = Math.max(0, s.life * 1.6);
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x - 2, s.y - 2, 4, 4);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    for (const p of this.pops) {
      ctx.globalAlpha = Math.min(1, p.life * 2);
      ctx.font = `900 ${Math.round(17 * p.scale)}px ${FONT}`;
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = INK;
      ctx.strokeText(p.text, p.x, p.y);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;

    this.drawHud(ctx);
    ctx.restore();
  }

  private drawTarget(ctx: CanvasRenderingContext2D, t: Target, time: number): void {
    ctx.save();
    ctx.translate(t.x, t.y);
    if (t.dead) {
      ctx.globalAlpha = Math.max(0, 1 - t.deadT / 0.4);
      ctx.scale(1 + t.deadT * 1.2, 1 + t.deadT * 1.2);
    }
    const flash = t.hitFlash > 0.4;
    if (t.kind === 'bullseye') {
      // Post + board
      ctx.fillStyle = '#5b3a1e';
      ctx.fillRect(-3, t.r - 2, 6, 30);
      const rings = ['#f8fafc', '#ef4444', '#f8fafc', '#ef4444', '#facc15'];
      for (let i = 0; i < rings.length; i++) {
        const rr = t.r * (1 - i / rings.length);
        ctx.fillStyle = flash ? '#ffffff' : rings[i];
        ctx.beginPath();
        ctx.arc(0, 0, rr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.lineWidth = 3;
      ctx.strokeStyle = INK;
      ctx.beginPath();
      ctx.arc(0, 0, t.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.ellipse(-t.r * 0.35, -t.r * 0.4, t.r * 0.35, t.r * 0.18, -0.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (t.kind === 'balloon' || t.kind === 'goldBalloon') {
      const gold = t.kind === 'goldBalloon';
      ctx.strokeStyle = 'rgba(226,232,240,0.7)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, t.r);
      ctx.quadraticCurveTo(Math.sin(time * 3 + t.id) * 6, t.r + 16, 0, t.r + 30);
      ctx.stroke();
      const g = ctx.createRadialGradient(-5, -6, 2, 0, 0, t.r * 1.2);
      g.addColorStop(0, gold ? '#fffbeb' : '#fecdd3');
      g.addColorStop(0.5, gold ? '#facc15' : ['#f472b6', '#60a5fa', '#4ade80', '#c084fc'][t.id % 4]);
      g.addColorStop(1, gold ? '#a16207' : '#1e293b');
      ctx.fillStyle = flash ? '#ffffff' : g;
      ctx.beginPath();
      ctx.ellipse(0, 0, t.r * 0.88, t.r, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.moveTo(-3, t.r);
      ctx.lineTo(3, t.r);
      ctx.lineTo(0, t.r + 4);
      ctx.closePath();
      ctx.fill();
      if (gold) {
        ctx.fillStyle = '#78350f';
        ctx.font = `900 13px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('★', 0, 1);
      }
    } else if (t.kind === 'chest') {
      const bob = Math.sin(time * 6) * 2;
      ctx.translate(0, bob);
      ctx.fillStyle = flash ? '#fff' : '#92400e';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect?.(-22, -16, 44, 32, 6);
      if (!ctx.roundRect) ctx.rect(-22, -16, 44, 32);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-21, -3, 42, 5);
      ctx.fillRect(-4, -7, 8, 12);
      // little wings
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      const flap = Math.sin(time * 18) * 5;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(s * 30, -10 + flap * 0.3, 12, 5 + Math.abs(flap) * 0.4, s * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (t.kind === 'skull') {
      ctx.fillStyle = 'rgba(168, 85, 247, 0.28)';
      ctx.beginPath();
      ctx.arc(0, 0, t.r + 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = flash ? '#fff' : '#e5e7eb';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, -2, t.r, Math.PI, 0);
      ctx.lineTo(t.r * 0.7, t.r * 0.8);
      ctx.lineTo(-t.r * 0.7, t.r * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#7c3aed';
      ctx.beginPath();
      ctx.arc(-7, -2, 5, 0, Math.PI * 2);
      ctx.arc(7, -2, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawArrow(ctx: CanvasRenderingContext2D, x: number, y: number, ang: number): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = '#7c4a21';
    ctx.fillRect(-38, -1.6, 36, 3.2);
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(4, 0);
    ctx.lineTo(-5, -5);
    ctx.lineTo(-5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(-30, 0);
    ctx.lineTo(-40, -6);
    ctx.lineTo(-37, 0);
    ctx.lineTo(-40, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawBow(ctx: CanvasRenderingContext2D): void {
    const dx = this.aimX - BOW_X;
    const dy = this.aimY - BOW_Y;
    const ang = this.aiming ? Math.atan2(dy, dx) : -Math.PI / 2;
    ctx.save();
    ctx.translate(BOW_X, BOW_Y);
    // Pedestal
    ctx.fillStyle = '#3f2a14';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 46, 62, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.rotate(ang + Math.PI / 2);
    const pull = 6 + this.draw * 26;
    // Limbs
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-44, 14);
    ctx.quadraticCurveTo(0, -36, 44, 14);
    ctx.stroke();
    const wood = ctx.createLinearGradient(-44, 0, 44, 0);
    wood.addColorStop(0, '#92400e');
    wood.addColorStop(0.5, '#fbbf24');
    wood.addColorStop(1, '#92400e');
    ctx.strokeStyle = wood;
    ctx.lineWidth = 6;
    ctx.stroke();
    // String
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-44, 14);
    ctx.lineTo(0, 14 + pull);
    ctx.lineTo(44, 14);
    ctx.stroke();
    // Nocked arrow
    if (this.arrowsLeft > 0) {
      ctx.rotate(-Math.PI / 2);
      this.drawArrow(ctx, 22 - pull, 0, 0);
    }
    ctx.restore();
  }

  private drawHud(ctx: CanvasRenderingContext2D): void {
    // Quiver: arrows left
    ctx.save();
    const qx = 26;
    const qy = STAGE_H - 92;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect?.(qx, qy, 104, 40, 12);
    if (!ctx.roundRect) ctx.rect(qx, qy, 104, 40);
    ctx.fill();
    ctx.stroke();
    for (let i = 0; i < this.arrowsTotal; i++) {
      const used = i >= this.arrowsLeft;
      ctx.globalAlpha = used ? 0.25 : 1;
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(qx + 10 + i * (84 / Math.max(1, this.arrowsTotal - 1)) - 1.5, qy + 8, 3, 9);
      ctx.fillStyle = '#d6a15a';
      ctx.fillRect(qx + 10 + i * (84 / Math.max(1, this.arrowsTotal - 1)) - 1, qy + 16, 2, 16);
    }
    ctx.globalAlpha = 1;
    // Score
    const sx = STAGE_W - 130;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.beginPath();
    ctx.roundRect?.(sx, qy, 104, 40, 12);
    if (!ctx.roundRect) ctx.rect(sx, qy, 104, 40);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(sx + 20, qy + 20, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `900 20px ${FONT}`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    const txt = `+${this.balls}`;
    ctx.strokeText(txt, sx + 36, qy + 21);
    ctx.fillStyle = '#fde047';
    ctx.fillText(txt, sx + 36, qy + 21);
    // Combo
    if (this.combo >= 3) {
      ctx.textAlign = 'center';
      ctx.font = `900 16px ${FONT}`;
      const ct = `KOMBO x${this.combo >= 5 ? 2 : 1.5}`;
      ctx.strokeText(ct, STAGE_W / 2, STAGE_H - 26);
      ctx.fillStyle = this.combo >= 5 ? '#f472b6' : '#fde047';
      ctx.fillText(ct, STAGE_W / 2, STAGE_H - 26);
    }
    // Hint
    if (!this.started) {
      ctx.textAlign = 'center';
      ctx.font = `900 20px ${FONT}`;
      ctx.lineWidth = 5;
      const h = 'Sürükleyerek nişan al, bırak ve vur!';
      ctx.strokeText(h, STAGE_W / 2, 560);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(h, STAGE_W / 2, 560);
    }
    ctx.restore();
  }
}
