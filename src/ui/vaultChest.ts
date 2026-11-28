/**
 * Pixel-Art Royal Treasure Sanctum & Stone Pedestal Renderer for Kupa Krallığı.
 * Matches Legacy-Fantasy High Forest 2.3 + SHADOW Series + Base-01 pixel aesthetic!
 */
const royalChestHdImg = new Image();
royalChestHdImg.src = './assets/ui/royal-chest-hd.png';

const goldChestImg = new Image();
goldChestImg.src = './assets/ui/base01/chest-gold.png';

const silverChestImg = new Image();
silverChestImg.src = './assets/ui/base01/chest-silver.png';

/**
 * Draws a crisp Pixel-Art Stone & Moss Pedestal directly on canvas beneath heroes/chests
 * (Replaces the tacky neon-green CSS .pedestal-ring oval!)
 */
export function drawPixelStonePedestal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  accentColor = '#FACC15',
): void {
  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // Ambient floor shadow
  ctx.fillStyle = 'rgba(8, 6, 12, 0.55)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 10, rx * 1.06, rx * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();

  // Stepped pixel stone base (3 tiers)
  const tiers = [
    { w: rx * 1.9, h: 10, dy: 2, bg: '#2B2533', border: '#141019', top: '#433A4F' },
    { w: rx * 1.66, h: 9, dy: -5, bg: '#3B3345', border: '#141019', top: '#584D66' },
    { w: rx * 1.4, h: 7, dy: -11, bg: '#4E445B', border: '#141019', top: '#736685' },
  ];

  for (const t of tiers) {
    const x0 = Math.round(cx - t.w / 2);
    const y0 = Math.round(cy + t.dy);
    const tw = Math.round(t.w);
    ctx.fillStyle = t.border;
    ctx.fillRect(x0 - 2, y0 - 2, tw + 4, t.h + 4);
    ctx.fillStyle = t.bg;
    ctx.fillRect(x0, y0, tw, t.h);
    ctx.fillStyle = t.top;
    ctx.fillRect(x0, y0, tw, 3);
  }

  // Subtle glowing runic line along top altar slab
  ctx.fillStyle = accentColor;
  ctx.globalAlpha = 0.72;
  ctx.fillRect(Math.round(cx - rx * 0.52), Math.round(cy - 9), Math.round(rx * 1.04), 2);
  ctx.restore();
}

export function draw3DVaultChest(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  timeSec: number,
  burstAmount: number,
): void {
  ctx.clearRect(0, 0, w, h);
  const cx = Math.round(w * 0.5);
  const baseY = Math.round(h * 0.88);
  const fit = Math.min(1, h / 145);

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // 1. Warm Radiant Golden Spotlight Aura behind the HD Royal Chest
  const auraR = (108 + Math.sin(timeSec * 2.4) * 7 + burstAmount * 40) * fit;
  const aura = ctx.createRadialGradient(cx, baseY - 52 * fit, 10, cx, baseY - 52 * fit, auraR);
  aura.addColorStop(0, `rgba(254, 240, 138, ${(0.55 + burstAmount * 0.3).toFixed(2)})`);
  aura.addColorStop(0.45, 'rgba(245, 158, 11, 0.24)');
  aura.addColorStop(1, 'rgba(217, 119, 6, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, w, h);

  // 2. Soft Ground Contact Shadow beneath the HD Chest (clean shadow, no harsh ring outline)
  ctx.fillStyle = 'rgba(10, 6, 12, 0.56)';
  ctx.beginPath();
  ctx.ellipse(cx, baseY - 2 * fit, Math.round(68 * fit), Math.round(13 * fit), 0, 0, Math.PI * 2);
  ctx.fill();

  // 3. Centerpiece HD Painted Royal Treasure Chest (smooth breathing float & burst shake!)
  const floatY = (Math.sin(timeSec * 2.5) * 3.5 - burstAmount * 12) * fit;
  const shakeX = burstAmount > 0.02 ? Math.sin(timeSec * 46) * 6 * burstAmount : 0;

  if (royalChestHdImg.complete && royalChestHdImg.naturalWidth > 0) {
    const aspect = royalChestHdImg.naturalWidth / Math.max(1, royalChestHdImg.naturalHeight);
    const ch = Math.round(126 * fit);
    const cw = Math.round(ch * aspect);
    ctx.drawImage(royalChestHdImg, cx - cw / 2 + shakeX, baseY - ch + 6 * fit + floatY, cw, ch);
  } else if (goldChestImg.complete && goldChestImg.naturalWidth > 0) {
    ctx.imageSmoothingEnabled = false;
    const cw = Math.round(118 * fit);
    const ch = Math.round(98 * fit);
    ctx.drawImage(goldChestImg, Math.round(cx - cw / 2 + shakeX), Math.round(baseY - ch - 2 + floatY), cw, ch);
  }

  // 4. Smooth Glossy Star Sparkles orbiting the HD Chest
  for (let i = 0; i < 7; i++) {
    const ang = (i / 7) * Math.PI * 2 + timeSec * 0.55;
    const dist = (74 + (i % 2) * 14) * fit;
    const sx = cx + Math.cos(ang) * dist;
    const sy = baseY - 58 * fit + Math.sin(ang) * (dist * 0.45);
    const pulse = Math.sin(timeSec * 3.8 + i * 1.9);
    if (pulse <= 0) continue;

    const r = (4 + pulse * 4) * fit;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.globalAlpha = 0.45 + pulse * 0.55;
    ctx.fillStyle = i % 3 === 0 ? '#BAE6FD' : '#FEF08A';
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(r * 0.18, -r * 0.18, r, 0);
    ctx.quadraticCurveTo(r * 0.18, r * 0.18, 0, r);
    ctx.quadraticCurveTo(-r * 0.18, r * 0.18, -r, 0);
    ctx.quadraticCurveTo(-r * 0.18, -r * 0.18, 0, -r);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}
