/**
 * Studio-grade 3D Volumetric Royal Cups for Kupa Krallığı!
 * Replaces flat trapezoid "paper cups" with sculpted 3D ruby-and-gold royal goblets
 * and a gleaming golden trophy collector basin with curved handles, metallic speculars,
 * and jeweled royal trim.
 */

const FONT = '"Baloo 2", "Rubik", system-ui, sans-serif';
const INK = '#1E293B';

function drawMiniPearl(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  kind: 'white' | 'gold' | 'gem',
): void {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  if (kind === 'gold') {
    g.addColorStop(0, '#FFFBEB');
    g.addColorStop(0.42, '#FDE047');
    g.addColorStop(1, '#B45309');
  } else if (kind === 'gem') {
    g.addColorStop(0, '#ECFEFF');
    g.addColorStop(0.45, '#38BDF8');
    g.addColorStop(1, '#1E3A8A');
  } else {
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.62, '#E2E8F0');
    g.addColorStop(1, '#64748B');
  }
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * 1. Top Draggable 3D Royal Pour Goblet (Crimson Ruby + Brushed Gold Handles & Rim)
 */
export function draw3DRoyalPourCup(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tilt: number,
  remaining: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt * 2.15);

  // Soft cast drop shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.beginPath();
  ctx.ellipse(3, 30, 30, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Curved Ornate Golden Trophy Handles (Left & Right)
  ctx.lineCap = 'round';
  [-1, 1].forEach((side) => {
    ctx.save();
    ctx.scale(side, 1);
    // Outer dark gold handle depth
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(29, -15);
    ctx.bezierCurveTo(47, -14, 46, 12, 23, 14);
    ctx.stroke();

    // Bright gleaming gold handle core
    const hg = ctx.createLinearGradient(28, -16, 44, 14);
    hg.addColorStop(0, '#FEF9C3');
    hg.addColorStop(0.5, '#FACC15');
    hg.addColorStop(1, '#B45309');
    ctx.strokeStyle = hg;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.restore();
  });

  // Dark shadowed interior mouth + nestled gleaming pearls inside!
  ctx.fillStyle = '#450A0A';
  ctx.beginPath();
  ctx.ellipse(0, -21, 33, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  if (remaining > 0) {
    drawMiniPearl(ctx, -14, -22, 6.2, 'white');
    drawMiniPearl(ctx, 14, -22, 6.2, 'gem');
    drawMiniPearl(ctx, -5, -24, 6.6, 'white');
    drawMiniPearl(ctx, 5, -24, 7.2, 'gold');
  }

  // Sculpted Curved 3D Ruby-Crimson Goblet Body
  const bodyGrad = ctx.createLinearGradient(-34, -22, 34, 28);
  bodyGrad.addColorStop(0, '#FCA5A5');
  bodyGrad.addColorStop(0.22, '#EF4444');
  bodyGrad.addColorStop(0.68, '#B91C1C');
  bodyGrad.addColorStop(1, '#5B0D0D');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-33, -20);
  ctx.bezierCurveTo(-34, 8, -24, 26, -16, 28);
  ctx.quadraticCurveTo(0, 33, 16, 28);
  ctx.bezierCurveTo(24, 26, 34, 8, 33, -20);
  ctx.closePath();
  ctx.fill();

  // Curved Glossy Glass Reflection Strip on Left
  ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
  ctx.beginPath();
  ctx.moveTo(-23, -15);
  ctx.bezierCurveTo(-23, 2, -18, 16, -13, 22);
  ctx.lineTo(-6, 22);
  ctx.bezierCurveTo(-11, 16, -14, 2, -13, -15);
  ctx.closePath();
  ctx.fill();

  // Golden Base Foot Pedestal on Bottom of Cup
  const footGrad = ctx.createLinearGradient(-20, 24, 20, 34);
  footGrad.addColorStop(0, '#FEF08A');
  footGrad.addColorStop(0.5, '#F59E0B');
  footGrad.addColorStop(1, '#92400E');
  ctx.fillStyle = footGrad;
  ctx.beginPath();
  ctx.ellipse(0, 28, 19, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ornate Brushed-Gold Top Rim Collar
  const rimGrad = ctx.createLinearGradient(-38, -25, 38, -16);
  rimGrad.addColorStop(0, '#FEF9C3');
  rimGrad.addColorStop(0.3, '#FACC15');
  rimGrad.addColorStop(0.75, '#D97706');
  rimGrad.addColorStop(1, '#78350F');
  ctx.fillStyle = rimGrad;
  ctx.beginPath();
  ctx.ellipse(0, -20, 36, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Specular rim shine arc
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, -21.5, 30, 3.8, 0, Math.PI * 1.1, Math.PI * 1.9);
  ctx.stroke();

  // Tiny Royal Crown Crest Badge above Number
  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.moveTo(-7, -10);
  ctx.lineTo(-9, -15);
  ctx.lineTo(-3, -12.5);
  ctx.lineTo(0, -16.5);
  ctx.lineTo(3, -12.5);
  ctx.lineTo(9, -15);
  ctx.lineTo(7, -10);
  ctx.closePath();
  ctx.fill();

  // Crisp Upright Ball Count
  ctx.rotate(-tilt * 2.15);
  ctx.font = `800 24px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = INK;
  ctx.strokeText(`${remaining}`, 0, 6);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(`${remaining}`, 0, 6);

  ctx.restore();
}

/**
 * 2. Bottom Giant 3D Royal Trophy Collector Basin (Ornate Gold + Handles + Splash Pulse!)
 */
export function draw3DCollectorTrophy(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  collected: number,
  goldCollected: number,
  pulse: number, // 0..1 bounce when balls splash in!
): void {
  ctx.save();
  ctx.translate(cx, cy);
  const sx = 1 + pulse * 0.06;
  const sy = 1 - pulse * 0.045;
  ctx.scale(sx, sy);

  // Soft ambient ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 30, 96, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle glowing aura when catching balls
  if (pulse > 0.02 || collected > 0) {
    const aura = ctx.createRadialGradient(0, -14, 10, 0, -14, 118);
    aura.addColorStop(0, `rgba(254, 240, 138, ${(0.28 + pulse * 0.4).toFixed(2)})`);
    aura.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -14, 118, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ornate Curved Golden Trophy Handles on Left & Right
  ctx.lineCap = 'round';
  [-1, 1].forEach((side) => {
    ctx.save();
    ctx.scale(side, 1);
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(86, -18);
    ctx.bezierCurveTo(116, -16, 114, 14, 78, 16);
    ctx.stroke();

    const hg = ctx.createLinearGradient(84, -18, 112, 16);
    hg.addColorStop(0, '#FEF9C3');
    hg.addColorStop(0.45, '#FACC15');
    hg.addColorStop(1, '#B45309');
    ctx.strokeStyle = hg;
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.restore();
  });

  // Dark Interior Trophy Opening (so balls visibly drop INSIDE!)
  ctx.fillStyle = '#451A03';
  ctx.beginPath();
  ctx.ellipse(0, -25, 92, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Gleaming Sculpted Golden Trophy Basin Body
  const basinGrad = ctx.createLinearGradient(-92, -24, 92, 26);
  basinGrad.addColorStop(0, '#FEF9C3');
  basinGrad.addColorStop(0.2, '#FDE047');
  basinGrad.addColorStop(0.55, '#F59E0B');
  basinGrad.addColorStop(0.85, '#B45309');
  basinGrad.addColorStop(1, '#78350F');
  ctx.fillStyle = basinGrad;
  ctx.beginPath();
  ctx.moveTo(-92, -24);
  ctx.bezierCurveTo(-92, 4, -80, 24, -68, 26);
  ctx.quadraticCurveTo(0, 35, 68, 26);
  ctx.bezierCurveTo(80, 24, 92, 4, 92, -24);
  ctx.closePath();
  ctx.fill();

  // Curved Crimson-Velvet Royal Sash Band across Middle of Trophy
  const sashGrad = ctx.createLinearGradient(-84, 0, 84, 0);
  sashGrad.addColorStop(0, '#F87171');
  sashGrad.addColorStop(0.28, '#DC2626');
  sashGrad.addColorStop(0.76, '#991B1B');
  sashGrad.addColorStop(1, '#450A0A');
  ctx.fillStyle = sashGrad;
  ctx.beginPath();
  ctx.moveTo(-88, -10);
  ctx.quadraticCurveTo(0, -3, 88, -10);
  ctx.lineTo(81, 14);
  ctx.quadraticCurveTo(0, 22, -81, 14);
  ctx.closePath();
  ctx.fill();

  // Soft Specular Left Reflection on Trophy
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.beginPath();
  ctx.moveTo(-66, -18);
  ctx.lineTo(-42, -18);
  ctx.lineTo(-48, 22);
  ctx.lineTo(-64, 22);
  ctx.closePath();
  ctx.fill();

  // Thick Gleaming Metallic Gold Rim Collar
  const rimGrad = ctx.createLinearGradient(-98, -30, 98, -18);
  rimGrad.addColorStop(0, '#FFFBEB');
  rimGrad.addColorStop(0.28, '#FACC15');
  rimGrad.addColorStop(0.75, '#D97706');
  rimGrad.addColorStop(1, '#78350F');
  ctx.fillStyle = rimGrad;
  ctx.beginPath();
  ctx.ellipse(0, -24, 98, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Inner dark shadow inside rim to give true 3D hollow cup depth!
  ctx.fillStyle = '#5C2406';
  ctx.beginPath();
  ctx.ellipse(0, -25, 86, 5.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Crisp Glossy Rim Highlight
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(0, -20.5, 92, 6, 0, 0.12, Math.PI - 0.12);
  ctx.stroke();

  // Bold White Counter on Crimson Royal Sash
  ctx.font = `800 28px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 5;
  ctx.strokeStyle = INK;
  ctx.strokeText(`${collected}`, 0, 4);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(`${collected}`, 0, 4);

  if (goldCollected > 0) {
    ctx.font = `800 14px ${FONT}`;
    ctx.lineWidth = 3.5;
    ctx.strokeText(`+${goldCollected}G`, 60, 5);
    ctx.fillStyle = '#FEF08A';
    ctx.fillText(`+${goldCollected}G`, 60, 5);
  }

  ctx.restore();
}

/**
 * 3. Sleek Battle Top-Left Frosted-Glass Royal Cup HUD Counter
 */
export function draw3DHudMiniCup(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  balls: number,
  pulse: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  const s = 1 + pulse * 0.12;
  ctx.scale(s, s);

  // Frosted dark-glass capsule matching our top Battle HUD!
  const w = 112;
  const h = 48;
  const r = 16;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.64)';
  ctx.beginPath();
  ctx.roundRect(-44, -h / 2, w, h, r);
  ctx.fill();
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Mini 3D Ruby-and-Gold Goblet inside pill
  ctx.save();
  ctx.translate(-21, 2);
  ctx.scale(0.42, 0.42);
  draw3DRoyalPourCup(ctx, 0, 0, 0, 0);
  // Overwrite the tiny "0" on mini goblet with a golden star emblem
  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.arc(0, 6, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.arc(0, 4, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Bold Golden Ball Counter
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `800 24px ${FONT}`;
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.strokeText(`${balls}`, 4, 1);
  ctx.fillStyle = '#FEF08A';
  ctx.fillText(`${balls}`, 4, 1);

  ctx.restore();
}
