import { getAttackSpec } from './characters';
import { ARENA_HEIGHT, ARENA_WIDTH, GROUND_Y } from './engine';
import type { FighterState, FloatingCallout, HitSpark, StageId } from './types';

export { ARENA_HEIGHT, ARENA_WIDTH, GROUND_Y };

interface RenderParams {
  ctx: CanvasRenderingContext2D;
  stage: StageId;
  p1: FighterState;
  p2: FighterState;
  sparks: HitSpark[];
  callouts: FloatingCallout[];
  shakeX: number;
  shakeY: number;
  rageFreezeFlash: number;
  timeMs: number;
}

// Offscreen static stage cache so mobile GPUs never redraw gradients/arches 60x/sec
const stageCache: Partial<Record<StageId, HTMLCanvasElement>> = {};

function getCachedStageCanvas(stage: StageId): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const cached = stageCache[stage];
  if (cached) return cached;

  const offscreen = document.createElement('canvas');
  offscreen.width = ARENA_WIDTH;
  offscreen.height = ARENA_HEIGHT;
  const octx = offscreen.getContext('2d', { alpha: false });
  if (!octx) return null;

  if (stage === 'pelaminan') {
    paintPelaminanBackdrop(octx);
  } else if (stage === 'ballroom') {
    paintBallroomBackdrop(octx);
  } else {
    paintKeratonBackdrop(octx);
  }

  stageCache[stage] = offscreen;
  return offscreen;
}

export function renderArena({
  ctx,
  stage,
  p1,
  p2,
  sparks,
  callouts,
  shakeX,
  shakeY,
  rageFreezeFlash,
  timeMs,
}: RenderParams) {
  ctx.save();
  ctx.translate(shakeX, shakeY);

  // 1. Ultra-fast single blit of cached stage background
  const bgCanvas = getCachedStageCanvas(stage);
  if (bgCanvas) {
    ctx.drawImage(bgCanvas, 0, 0);
  } else {
    ctx.fillStyle = '#181c24';
    ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
  }

  if (rageFreezeFlash > 0) {
    ctx.fillStyle = `rgba(8, 11, 18, ${Math.min(0.65, rageFreezeFlash * 0.65)})`;
    ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
  }

  drawFighterShadow(ctx, p1);
  drawFighterShadow(ctx, p2);

  const p1Attacking = isAttackAction(p1.action);
  if (p1Attacking && !isAttackAction(p2.action)) {
    drawFighter(ctx, p2, timeMs);
    drawFighter(ctx, p1, timeMs);
  } else {
    drawFighter(ctx, p1, timeMs);
    drawFighter(ctx, p2, timeMs);
  }

  for (const s of sparks) {
    drawSpark(ctx, s);
  }

  for (const c of callouts) {
    drawCallout(ctx, c);
  }

  ctx.restore();
}

function isAttackAction(action: FighterState['action']): boolean {
  return (
    action === 'PUNCH' ||
    action === 'HEAVY' ||
    action === 'KICK' ||
    action === 'LOW_KICK' ||
    action === 'RAGE_ART'
  );
}

function paintPelaminanBackdrop(ctx: CanvasRenderingContext2D) {
  const wall = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  wall.addColorStop(0, '#2a2826');
  wall.addColorStop(0.35, '#3b3733');
  wall.addColorStop(1, '#262320');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, ARENA_WIDTH, GROUND_Y);

  ctx.fillStyle = 'rgba(248, 244, 236, 0.08)';
  for (let i = 0; i < 8; i++) {
    ctx.fillRect(i * 132 + 12, 0, 64, GROUND_Y);
  }

  const glow = ctx.createRadialGradient(512, 225, 25, 512, 225, 340);
  glow.addColorStop(0, 'rgba(255, 248, 232, 0.24)');
  glow.addColorStop(0.6, 'rgba(245, 235, 215, 0.08)');
  glow.addColorStop(1, 'rgba(245, 235, 215, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, ARENA_WIDTH, GROUND_Y);

  ctx.strokeStyle = '#334e37';
  ctx.lineWidth = 28;
  ctx.beginPath();
  ctx.arc(430, 320, 220, Math.PI, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i <= 18; i++) {
    const angle = Math.PI + (i / 18) * Math.PI;
    const rx = 430 + Math.cos(angle) * 220 + (i % 2 === 0 ? 10 : -8);
    const ry = 320 + Math.sin(angle) * 220 + (i % 3 === 0 ? 8 : -6);
    ctx.fillStyle = '#47684b';
    ctx.beginPath();
    ctx.arc(rx - 8, ry + 5, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i % 2 === 0 ? '#f5efe6' : '#e9dfd0';
    ctx.beginPath();
    ctx.arc(rx, ry, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d6c8b2';
    ctx.beginPath();
    ctx.arc(rx, ry, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(244, 240, 234, 0.14)';
  ctx.beginPath();
  ctx.roundRect(725, 118, 210, 175, 12);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 250, 240, 0.55)';
  ctx.font = 'italic 700 28px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('OUR WEDDING DAY', 830, 185);
  ctx.font = '600 22px sans-serif';
  ctx.fillText('♥', 830, 224);

  const floor = ctx.createLinearGradient(0, GROUND_Y, 0, ARENA_HEIGHT);
  floor.addColorStop(0, '#443f3a');
  floor.addColorStop(0.25, '#302c28');
  floor.addColorStop(1, '#1b1917');
  ctx.fillStyle = floor;
  ctx.fillRect(0, GROUND_Y, ARENA_WIDTH, ARENA_HEIGHT - GROUND_Y);

  ctx.fillStyle = '#d6cbb9';
  ctx.fillRect(0, GROUND_Y, ARENA_WIDTH, 3);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 1.5;
  for (let i = -6; i <= 6; i++) {
    const topX = ARENA_WIDTH / 2 + i * 86;
    const botX = ARENA_WIDTH / 2 + i * 135;
    ctx.beginPath();
    ctx.moveTo(topX, GROUND_Y);
    ctx.lineTo(botX, ARENA_HEIGHT);
    ctx.stroke();
  }
}

function paintBallroomBackdrop(ctx: CanvasRenderingContext2D) {
  const wall = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  wall.addColorStop(0, '#0d111a');
  wall.addColorStop(0.55, '#182030');
  wall.addColorStop(1, '#101521');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, ARENA_WIDTH, GROUND_Y);

  const glow = ctx.createRadialGradient(512, 110, 20, 512, 150, 380);
  glow.addColorStop(0, 'rgba(245, 158, 11, 0.25)');
  glow.addColorStop(0.55, 'rgba(245, 158, 11, 0.07)');
  glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, ARENA_WIDTH, GROUND_Y);

  ctx.fillStyle = '#1f293a';
  for (const cx of [140, 355, 669, 884]) {
    ctx.fillRect(cx - 18, 40, 36, GROUND_Y - 40);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(cx - 10, 40, 8, GROUND_Y - 40);
    ctx.fillStyle = '#1f293a';
  }

  for (const cx of [250, 512, 774]) {
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, 55);
    ctx.stroke();

    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.ellipse(cx, 66, 38, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const floor = ctx.createLinearGradient(0, GROUND_Y, 0, ARENA_HEIGHT);
  floor.addColorStop(0, '#232b38');
  floor.addColorStop(0.3, '#171d27');
  floor.addColorStop(1, '#0d1118');
  ctx.fillStyle = floor;
  ctx.fillRect(0, GROUND_Y, ARENA_WIDTH, ARENA_HEIGHT - GROUND_Y);

  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, GROUND_Y, ARENA_WIDTH, 2);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
  ctx.lineWidth = 1.5;
  for (let i = -6; i <= 6; i++) {
    const topX = ARENA_WIDTH / 2 + i * 86;
    const botX = ARENA_WIDTH / 2 + i * 135;
    ctx.beginPath();
    ctx.moveTo(topX, GROUND_Y);
    ctx.lineTo(botX, ARENA_HEIGHT);
    ctx.stroke();
  }
}

function paintKeratonBackdrop(ctx: CanvasRenderingContext2D) {
  // Golden dusk sky over red-brick Nusantara Candi temple (homage to Keraton image)
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#281816');
  sky.addColorStop(0.48, '#532c22');
  sky.addColorStop(1, '#2b1b17');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, ARENA_WIDTH, GROUND_Y);

  const sun = ctx.createRadialGradient(640, 175, 20, 640, 175, 320);
  sun.addColorStop(0, 'rgba(251, 191, 36, 0.28)');
  sun.addColorStop(0.6, 'rgba(217, 119, 6, 0.09)');
  sun.addColorStop(1, 'rgba(217, 119, 6, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, ARENA_WIDTH, GROUND_Y);

  // Red-brick Candi Temple silhouette in background
  ctx.fillStyle = '#6b2f24';
  ctx.fillRect(580, 180, 260, GROUND_Y - 180);
  ctx.fillStyle = '#7c3629';
  ctx.fillRect(615, 125, 190, 55);
  ctx.fillStyle = '#5c261c';
  ctx.fillRect(650, 75, 120, 50);
  ctx.fillRect(682, 35, 56, 40);
  // Temple doorway & stone steps
  ctx.fillStyle = '#241412';
  ctx.fillRect(680, 265, 60, GROUND_Y - 265);

  // Crimson & Gold Royal Banner on left
  ctx.fillStyle = '#472d18';
  ctx.fillRect(145, 30, 8, GROUND_Y - 30);
  ctx.fillStyle = '#88131d';
  ctx.fillRect(102, 55, 92, 230);
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 3;
  ctx.strokeRect(106, 59, 84, 222);
  // Golden Surya Majapahit sun emblem on banner
  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.arc(148, 130, 22, 0, Math.PI * 2);
  ctx.fill();

  // Golden ceremonial umbrella (Payung Agung)
  ctx.fillStyle = '#b45309';
  ctx.fillRect(255, 170, 6, GROUND_Y - 170);
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.moveTo(205, 185);
  ctx.quadraticCurveTo(258, 145, 311, 185);
  ctx.closePath();
  ctx.fill();

  // Stone Courtyard Floor
  const floor = ctx.createLinearGradient(0, GROUND_Y, 0, ARENA_HEIGHT);
  floor.addColorStop(0, '#4a3a32');
  floor.addColorStop(0.3, '#332722');
  floor.addColorStop(1, '#1c1512');
  ctx.fillStyle = floor;
  ctx.fillRect(0, GROUND_Y, ARENA_WIDTH, ARENA_HEIGHT - GROUND_Y);

  ctx.fillStyle = '#d9a441';
  ctx.fillRect(0, GROUND_Y, ARENA_WIDTH, 3);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 1.5;
  for (let i = -6; i <= 6; i++) {
    const topX = ARENA_WIDTH / 2 + i * 86;
    const botX = ARENA_WIDTH / 2 + i * 135;
    ctx.beginPath();
    ctx.moveTo(topX, GROUND_Y);
    ctx.lineTo(botX, ARENA_HEIGHT);
    ctx.stroke();
  }
}

function drawFighterShadow(ctx: CanvasRenderingContext2D, f: FighterState) {
  const heightAboveGround = Math.max(0, GROUND_Y - f.y);
  const scale = Math.max(0.45, 1 - heightAboveGround / 280);
  const pColor = f.playerIndex === 1 ? '#F59E0B' : '#38BDF8';

  ctx.save();
  ctx.fillStyle = `rgba(0, 0, 0, ${0.46 * scale})`;
  ctx.beginPath();
  ctx.ellipse(f.x, GROUND_Y + 6, 46 * scale, 11 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = pColor;
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(f.x, GROUND_Y + 6, 48 * scale, 12 * scale, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.globalAlpha = 1;
  ctx.fillStyle = pColor;
  ctx.font = '800 13px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`P${f.playerIndex}`, f.x, GROUND_Y + 26);
  ctx.restore();
}

function drawFighter(
  ctx: CanvasRenderingContext2D,
  f: FighterState,
  timeMs: number
) {
  const cfg = f.config;
  const suitPrimary = f.isMirrorAlt ? cfg.altSuitPrimary : cfg.suitPrimary;
  const suitLapel = f.isMirrorAlt ? cfg.altSuitLapel : cfg.suitLapel;
  const bowTieColor = f.isMirrorAlt ? cfg.altBowTieColor : cfg.bowTieColor;
  const isHitFlash = f.action === 'HIT_STUN' && f.actionFrame % 4 < 2;
  const isBerserk = f.berserkFrames > 0 || f.action === 'BERSERK_AWAKENING';

  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.facing, 1);

  if (f.action === 'KNOCKDOWN') {
    ctx.translate(0, -18);
    ctx.rotate(-Math.PI / 2.08);
  }

  const t = timeMs * 0.008;
  const isIdle = f.action === 'IDLE';
  const isWalk = f.action === 'WALK_FWD' || f.action === 'WALK_BACK';
  const isCrouch = f.action === 'CROUCH' || f.action === 'LOW_KICK';
  const breathe = isIdle ? Math.sin(t + f.playerIndex) * 2.2 : 0;
  const walkCycle = isWalk ? Math.sin(timeMs * 0.018) : 0;
  const crouchOffset = isCrouch ? 34 : 0;

  if (f.action === 'HIT_STUN') {
    ctx.rotate(-0.16);
  } else if (f.action === 'VICTORY') {
    ctx.translate(0, -Math.abs(Math.sin(timeMs * 0.006)) * 5);
  } else if (f.action === 'BERSERK_AWAKENING') {
    const tremor = Math.sin(f.actionFrame * 1.8) * 2;
    ctx.translate(tremor, -4);
  }

  // Mengamuk Active Fiery Crimson-Gold Aura!
  if (isBerserk && f.action !== 'KNOCKDOWN') {
    ctx.save();
    const pulse = 1 + Math.sin(timeMs * 0.02) * 0.06;
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.72)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, -86 + crouchOffset * 0.5, 48 * pulse, (92 - crouchOffset * 0.4) * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -86 + crouchOffset * 0.5, 55 * pulse, (98 - crouchOffset * 0.4) * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (f.rage >= 100 && f.action !== 'KNOCKDOWN') {
    ctx.save();
    ctx.strokeStyle =
      f.playerIndex === 1 ? 'rgba(245, 158, 11, 0.5)' : 'rgba(56, 189, 248, 0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -82 + crouchOffset * 0.5, 44, 86 - crouchOffset * 0.4, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const hipY = -66 + crouchOffset + breathe * 0.35;
  const shoulderY = -126 + crouchOffset + breathe;
  const neckY = -134 + crouchOffset + breathe;
  const headY = -163 + crouchOffset + breathe;

  const spec = getAttackSpec(f.action, cfg);
  let atkProgress = 0;
  let inActive = false;
  if (spec) {
    if (f.actionFrame < spec.startupFrames) {
      atkProgress = (f.actionFrame / spec.startupFrames) * 0.28;
    } else if (f.actionFrame < spec.startupFrames + spec.activeFrames) {
      atkProgress = 1;
      inActive = true;
    } else {
      const rec = f.actionFrame - (spec.startupFrames + spec.activeFrames);
      atkProgress = Math.max(0, 1 - rec / Math.max(1, spec.recoveryFrames));
    }
  }

  // --- LEGS ---
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const pantsCol = cfg.outfitStyle === 'keraton' ? suitPrimary : cfg.pantsColor;

  const backLegX = -15 - walkCycle * 18;
  const backFootY = f.grounded ? 0 : -14;
  drawTrouserLeg(ctx, -9, hipY, backLegX, hipY + 34, backLegX - 3, backFootY, pantsCol);
  drawOxfordShoe(ctx, backLegX - 3, backFootY, cfg.shoeColor);

  if (f.action === 'KICK') {
    const ext = atkProgress;
    const kickX = 16 + ext * 72;
    const kickY = hipY - ext * 28;
    drawTrouserLeg(ctx, 9, hipY, (9 + kickX) * 0.5, hipY - 8, kickX, kickY, pantsCol);
    drawOxfordShoe(ctx, kickX, kickY, cfg.shoeColor);
    if (cfg.hasWeaponMagic && inActive) {
      drawMagicMandala(ctx, kickX + 8, kickY, 26, timeMs);
    }
    if (inActive) drawStrikeArc(ctx, kickX - 8, kickY, 34, cfg.accentColor);
  } else if (f.action === 'LOW_KICK') {
    const ext = atkProgress;
    const sweepX = 18 + ext * 76;
    drawTrouserLeg(ctx, 9, hipY, (9 + sweepX) * 0.5, -10, sweepX, -8, pantsCol);
    drawOxfordShoe(ctx, sweepX, -8, cfg.shoeColor);
    if (cfg.hasWeaponMagic && inActive) {
      drawMagicMandala(ctx, sweepX + 6, -10, 22, timeMs);
    }
    if (inActive) drawStrikeArc(ctx, sweepX - 8, -12, 26, cfg.accentColor);
  } else {
    const frontLegX = 17 + walkCycle * 18;
    const frontFootY = f.grounded ? 0 : -18;
    drawTrouserLeg(ctx, 9, hipY, frontLegX + 4, hipY + 32, frontLegX, frontFootY, pantsCol);
    drawOxfordShoe(ctx, frontLegX, frontFootY, cfg.shoeColor);
  }

  // --- BACK ARM ---
  const armCloth = cfg.outfitStyle === 'keraton' ? cfg.skinColor : suitPrimary;
  if (f.action === 'BLOCK_STUN') {
    drawArm(ctx, -14, shoulderY + 4, 14, shoulderY + 12, 22, shoulderY - 12, armCloth, cfg.shirtColor, cfg.skinColor, false, cfg.outfitStyle === 'keraton');
  } else if (f.action === 'VICTORY' || f.action === 'BERSERK_AWAKENING') {
    drawArm(ctx, -14, shoulderY + 4, -26, shoulderY - 22, -28, shoulderY - 54, armCloth, cfg.shirtColor, cfg.skinColor, false, cfg.outfitStyle === 'keraton');
  } else {
    drawArm(ctx, -14, shoulderY + 4, -21, shoulderY + 22, -4, shoulderY + 12, armCloth, cfg.shirtColor, cfg.skinColor, false, cfg.outfitStyle === 'keraton');
  }

  // --- TORSO (Tuxedo OR Keraton Royal Attire) ---
  if (cfg.outfitStyle === 'keraton') {
    drawKeratonTorso(ctx, shoulderY, hipY, suitPrimary, suitLapel, cfg.skinColor, isHitFlash);
  } else {
    drawTuxedoTorso(
      ctx,
      shoulderY,
      hipY,
      suitPrimary,
      suitLapel,
      cfg.suitVest,
      cfg.shirtColor,
      bowTieColor,
      isHitFlash
    );
  }

  // --- HEAD ---
  drawCelShadedHead(ctx, headY, neckY, f, isHitFlash, isBerserk, timeMs);

  // --- FRONT ARM & WEAPON / BOUQUET / MAGIC ---
  if (f.action === 'BERSERK_AWAKENING') {
    drawArm(ctx, 13, shoulderY + 5, 22, shoulderY - 24, 26, shoulderY - 56, armCloth, cfg.shirtColor, cfg.skinColor, cfg.hasWatch, cfg.outfitStyle === 'keraton');
    if (cfg.hasWeaponMagic) {
      drawGoldenKeris(ctx, 26, shoulderY - 56, -Math.PI * 0.45);
      drawMagicMandala(ctx, 0, shoulderY - 20, 44, timeMs);
    }
  } else if (f.action === 'PUNCH') {
    const ext = atkProgress;
    const fistX = 20 + ext * 54;
    const fistY = shoulderY + 8;
    drawArm(ctx, 13, shoulderY + 5, 18 + ext * 24, shoulderY + 10, fistX, fistY, armCloth, cfg.shirtColor, cfg.skinColor, cfg.hasWatch, cfg.outfitStyle === 'keraton');
    if (cfg.hasWeaponMagic) {
      drawGoldenKeris(ctx, fistX, fistY, 0.1);
    }
    if (inActive) drawStrikeArc(ctx, fistX, fistY, 24, cfg.accentColor);
  } else if (f.action === 'HEAVY') {
    const ext = atkProgress;
    const fistX = 22 + ext * 64;
    const fistY = shoulderY + 4 - ext * 8;
    drawArm(ctx, 13, shoulderY + 5, 22 + ext * 28, shoulderY + 6, fistX, fistY, armCloth, cfg.shirtColor, cfg.skinColor, cfg.hasWatch, cfg.outfitStyle === 'keraton');
    if (cfg.hasBouquet) {
      drawWhiteBouquet(ctx, fistX + 6, fistY - 4, ext * 0.6);
    } else if (cfg.hasWeaponMagic) {
      drawGoldenKeris(ctx, fistX + 4, fistY, 0.05);
      if (inActive) drawMagicMandala(ctx, fistX + 18, fistY, 24, timeMs);
    }
    if (inActive) drawStrikeArc(ctx, fistX, fistY, 38, cfg.hasBouquet ? '#f8fafc' : '#F59E0B');
  } else if (f.action === 'RAGE_ART') {
    const ext = atkProgress;
    const fistX = 24 + ext * 76;
    const fistY = shoulderY - 8 - ext * 22;
    drawArm(ctx, 13, shoulderY + 5, 26 + ext * 32, shoulderY, fistX, fistY, armCloth, cfg.shirtColor, cfg.skinColor, cfg.hasWatch, cfg.outfitStyle === 'keraton');
    if (cfg.hasBouquet) {
      drawWhiteBouquet(ctx, fistX + 8, fistY - 6, ext * 0.9);
    } else if (cfg.hasWeaponMagic) {
      drawGoldenKeris(ctx, fistX + 4, fistY, -0.25);
      drawMagicMandala(ctx, fistX + 12, fistY - 4, 38, timeMs);
    }
    if (inActive) drawStrikeArc(ctx, fistX, fistY, 52, cfg.accentColor);
  } else if (f.action === 'BLOCK_STUN') {
    drawArm(ctx, 13, shoulderY + 5, 24, shoulderY + 14, 26, shoulderY - 12, armCloth, cfg.shirtColor, cfg.skinColor, cfg.hasWatch, cfg.outfitStyle === 'keraton');
    ctx.strokeStyle = cfg.hasWeaponMagic ? 'rgba(234, 179, 8, 0.9)' : 'rgba(56, 189, 248, 0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(24, shoulderY + 8, 36, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
  } else if (f.action === 'VICTORY') {
    drawArm(ctx, 13, shoulderY + 5, 22, shoulderY - 24, 24, shoulderY - 56, armCloth, cfg.shirtColor, cfg.skinColor, cfg.hasWatch, cfg.outfitStyle === 'keraton');
    if (cfg.hasBouquet) {
      drawWhiteBouquet(ctx, 24, shoulderY - 62, 0.2);
    } else if (cfg.hasWeaponMagic) {
      drawGoldenKeris(ctx, 24, shoulderY - 58, -Math.PI * 0.45);
    }
  } else {
    drawArm(ctx, 13, shoulderY + 5, 19, shoulderY + 24, 28, shoulderY + 8, armCloth, cfg.shirtColor, cfg.skinColor, cfg.hasWatch, cfg.outfitStyle === 'keraton');
    if (cfg.hasBouquet && f.action === 'IDLE') {
      drawWhiteBouquet(ctx, 29, shoulderY + 4, -0.25);
    } else if (cfg.hasWeaponMagic) {
      drawGoldenKeris(ctx, 28, shoulderY + 8, -0.35);
    }
  }

  ctx.restore();
}

function drawCelShadedHead(
  ctx: CanvasRenderingContext2D,
  headY: number,
  neckY: number,
  f: FighterState,
  isHitFlash: boolean,
  isBerserk: boolean,
  timeMs: number
) {
  const cfg = f.config;
  const isAttacking = isAttackAction(f.action);
  const isHurt = f.action === 'HIT_STUN' || f.action === 'KNOCKDOWN';
  const isVictory = f.action === 'VICTORY';
  const isBlink = !isHurt && !isBerserk && Math.floor(timeMs / 85) % 44 === 0;

  ctx.save();

  let tilt = 0;
  if (isAttacking) tilt = 0.08;
  else if (isHurt) tilt = -0.14;
  else if (f.action === 'WALK_FWD') tilt = 0.04;
  ctx.translate(0, headY);
  ctx.rotate(tilt);

  // 1. Neck
  ctx.fillStyle = isHitFlash ? '#ef4444' : cfg.skinColor;
  ctx.strokeStyle = '#191412';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-8, 12, 16, neckY - headY - 4, 5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = cfg.skinShadow;
  ctx.beginPath();
  ctx.ellipse(0, 17, 7, 5, 0, 0, Math.PI);
  ctx.fill();

  // 2. Ear
  ctx.fillStyle = cfg.skinShadow;
  ctx.strokeStyle = '#191412';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.ellipse(-18, 2, 4.8, 7.5, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 3. Chiseled Head Contour
  ctx.fillStyle = isHitFlash ? '#fca5a5' : cfg.skinColor;
  ctx.strokeStyle = '#191412';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-17, -14);
  ctx.bezierCurveTo(-18, -28, 14, -29, 18, -11);
  ctx.lineTo(19, -2);
  ctx.lineTo(17, 10);
  ctx.quadraticCurveTo(13, 21, 2, 23);
  ctx.quadraticCurveTo(-11, 21, -16, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = cfg.skinShadow;
  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  ctx.moveTo(-15, 3);
  ctx.quadraticCurveTo(-13, 18, 2, 21);
  ctx.quadraticCurveTo(-5, 16, -9, 3);
  ctx.closePath();
  ctx.fill();

  ctx.globalAlpha = 0.5;
  ctx.fillStyle = cfg.skinHighlight;
  ctx.beginPath();
  ctx.ellipse(7, -13, 7, 3.2, -0.1, 0, Math.PI * 2);
  ctx.ellipse(9, 2, 4.5, 2.5, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // 4. Nose
  ctx.strokeStyle = '#6f452d';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(9, -6);
  ctx.lineTo(12, 3);
  ctx.quadraticCurveTo(10, 5.5, 6.5, 5);
  ctx.stroke();

  // 5. Eyes & Brows
  const drawEye = (ex: number, ey: number, w: number) => {
    if (isHurt) {
      ctx.strokeStyle = '#191412';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(ex - w, ey - 2.5);
      ctx.lineTo(ex + 1, ey);
      ctx.lineTo(ex - w, ey + 2.5);
      ctx.stroke();
      return;
    }
    if (isBlink) {
      ctx.strokeStyle = '#191412';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ex - w, ey);
      ctx.lineTo(ex + w, ey);
      ctx.stroke();
      return;
    }

    ctx.fillStyle = isBerserk ? '#fef08a' : '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(ex, ey, w, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isBerserk ? '#dc2626' : '#261a14';
    ctx.beginPath();
    ctx.arc(ex + 0.8, ey, 2.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex + 1.5, ey - 0.9, 0.85, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#191412';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(ex - w - 0.5, ey - 0.5);
    ctx.quadraticCurveTo(ex, ey - 4, ex + w + 0.5, ey - 0.5);
    ctx.stroke();
  };

  drawEye(1, -5, 3.8);
  drawEye(13.5, -5, 3.6);

  ctx.strokeStyle = cfg.hairColor;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  const browDrop = isAttacking || isBerserk ? 2.5 : isHurt ? -1.5 : 0;
  ctx.beginPath();
  ctx.moveTo(-3.5, -10.5 - browDrop * 0.4);
  ctx.quadraticCurveTo(1, -12.5, 5, -10 + browDrop);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(9.5, -10 + browDrop);
  ctx.quadraticCurveTo(13.5, -12.5, 17, -10.5 - browDrop * 0.4);
  ctx.stroke();

  // 6. Mouth & Mustache
  if (cfg.hasMustache) {
    ctx.fillStyle = '#2d221c';
    ctx.beginPath();
    ctx.moveTo(3.5, 9.5);
    ctx.quadraticCurveTo(8.5, 7.2, 13.5, 9.5);
    ctx.quadraticCurveTo(8.5, 9.4, 3.5, 9.5);
    ctx.fill();
  }

  ctx.strokeStyle = '#5e3524';
  ctx.lineWidth = 1.9;
  if (isHurt || f.action === 'RAGE_ART' || f.action === 'BERSERK_AWAKENING') {
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.ellipse(8.5, 13, 4.5, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (isVictory || cfg.hasMustache) {
    ctx.beginPath();
    ctx.moveTo(3.5, 12.2);
    ctx.quadraticCurveTo(9, 15, 13.5, 11.4);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(3.5, 12.5);
    ctx.quadraticCurveTo(8.5, 13.2, 13, 12);
    ctx.stroke();
  }

  // 7. Glasses (Mas Tux Hitam)
  if (cfg.hasGlasses) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.beginPath();
    ctx.roundRect(-4.5, -9, 10.5, 8.2, 2.2);
    ctx.roundRect(8.8, -9, 9.5, 8.2, 2.2);
    ctx.fill();

    ctx.strokeStyle = '#121317';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-4.5, -9, 10.5, 8.2, 2.2);
    ctx.roundRect(8.8, -9, 9.5, 8.2, 2.2);
    ctx.moveTo(6, -5.5);
    ctx.lineTo(8.8, -5.5);
    ctx.moveTo(-4.5, -6);
    ctx.lineTo(-17.5, -3);
    ctx.stroke();
  }

  // 8. Hair & Royal Keraton Crown
  ctx.fillStyle = cfg.hairColor;
  ctx.strokeStyle = '#0f1014';
  ctx.lineWidth = 1.8;

  if (cfg.hasKeratonCrown) {
    // Dark wavy hair below crown + Ornate Golden Keraton Crown
    ctx.beginPath();
    ctx.moveTo(-18, -3);
    ctx.bezierCurveTo(-21, -18, -14, -29, 1, -29);
    ctx.bezierCurveTo(15, -29, 20, -19, 17, -12);
    ctx.quadraticCurveTo(9, -15, 2, -13);
    ctx.quadraticCurveTo(-8, -15, -15, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Royal Crown Headband (Udeng / Mahkota Emas)
    ctx.fillStyle = '#3b2516';
    ctx.beginPath();
    ctx.roundRect(-19, -29, 38, 12, 5);
    ctx.fill();
    ctx.stroke();

    // Ornate Golden Crown Peak
    ctx.fillStyle = '#eab308';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-14, -20);
    ctx.lineTo(-9, -31);
    ctx.lineTo(-3, -27);
    ctx.lineTo(3, -39);
    ctx.lineTo(9, -27);
    ctx.lineTo(14, -31);
    ctx.lineTo(16, -20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Golden Crown Crest Jewel
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(3, -27, 2.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (cfg.hasGlasses) {
    ctx.beginPath();
    ctx.moveTo(-18, -3);
    ctx.bezierCurveTo(-22, -19, -15, -31, 1, -30);
    ctx.bezierCurveTo(15, -30, 21, -21, 18, -13);
    ctx.quadraticCurveTo(10, -17, 3, -14);
    ctx.quadraticCurveTo(-5, -18, -13, -12);
    ctx.lineTo(-16, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = cfg.hairHighlight;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-12, -22);
    ctx.quadraticCurveTo(0, -27, 12, -21);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-18, -2);
    ctx.bezierCurveTo(-22, -16, -18, -28, -9, -30);
    ctx.quadraticCurveTo(-2, -33, 5, -30);
    ctx.quadraticCurveTo(14, -31, 18, -22);
    ctx.quadraticCurveTo(21, -15, 17, -12);
    ctx.quadraticCurveTo(12, -16, 7, -15);
    ctx.quadraticCurveTo(0, -18, -7, -14);
    ctx.quadraticCurveTo(-13, -14, -15, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawKeratonTorso(
  ctx: CanvasRenderingContext2D,
  shoulderY: number,
  hipY: number,
  maroonColor: string,
  goldColor: string,
  skinColor: string,
  isHitFlash: boolean
) {
  ctx.save();
  const torsoH = hipY - shoulderY + 16;

  // Bare sculpted royal chest shoulder base
  ctx.fillStyle = isHitFlash ? '#fca5a5' : skinColor;
  ctx.strokeStyle = '#191412';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-22, shoulderY - 4, 44, torsoH, 8);
  ctx.fill();
  ctx.stroke();

  // Maroon & Gold Batik Draped Sash across torso & waist
  ctx.fillStyle = isHitFlash ? '#ef4444' : maroonColor;
  ctx.beginPath();
  ctx.moveTo(-22, shoulderY + 12);
  ctx.lineTo(22, shoulderY - 3);
  ctx.lineTo(23, shoulderY + torsoH);
  ctx.lineTo(-23, shoulderY + torsoH);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Gold Batik diagonal trim
  ctx.strokeStyle = goldColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-21, shoulderY + 14);
  ctx.lineTo(21, shoulderY - 1);
  ctx.stroke();

  // Ornate Golden Kala Chest Necklace (Kalung Keraton)
  ctx.fillStyle = goldColor;
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(0, shoulderY + 6, 16, 10, 0, 0, Math.PI);
  ctx.fill();
  ctx.stroke();

  // Golden Kala Belt & Buckle at waist
  ctx.fillStyle = goldColor;
  ctx.fillRect(-22, hipY - 8, 44, 9);
  ctx.beginPath();
  ctx.arc(3, hipY - 3, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawTuxedoTorso(
  ctx: CanvasRenderingContext2D,
  shoulderY: number,
  hipY: number,
  suitPrimary: string,
  suitLapel: string,
  suitVest: string,
  shirtColor: string,
  bowTieColor: string,
  isHitFlash: boolean
) {
  ctx.save();
  const torsoH = hipY - shoulderY + 14;

  ctx.fillStyle = isHitFlash ? '#ef4444' : suitPrimary;
  ctx.strokeStyle = '#14151a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-24, shoulderY);
  ctx.quadraticCurveTo(0, shoulderY - 8, 24, shoulderY);
  ctx.lineTo(20, shoulderY + torsoH * 0.58);
  ctx.lineTo(23, shoulderY + torsoH);
  ctx.lineTo(4, shoulderY + torsoH);
  ctx.lineTo(0, shoulderY + torsoH - 8);
  ctx.lineTo(-4, shoulderY + torsoH);
  ctx.lineTo(-23, shoulderY + torsoH);
  ctx.lineTo(-20, shoulderY + torsoH * 0.58);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = suitVest;
  ctx.beginPath();
  ctx.moveTo(-12, shoulderY - 2);
  ctx.lineTo(12, shoulderY - 2);
  ctx.lineTo(5, shoulderY + 46);
  ctx.lineTo(-5, shoulderY + 46);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = shirtColor;
  ctx.beginPath();
  ctx.moveTo(-9, shoulderY - 3);
  ctx.lineTo(9, shoulderY - 3);
  ctx.lineTo(2, shoulderY + 26);
  ctx.lineTo(-2, shoulderY + 26);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = suitLapel;
  ctx.beginPath();
  ctx.moveTo(-12, shoulderY - 2);
  ctx.lineTo(-2, shoulderY + 26);
  ctx.lineTo(-16, shoulderY + 14);
  ctx.closePath();
  ctx.moveTo(12, shoulderY - 2);
  ctx.lineTo(2, shoulderY + 26);
  ctx.lineTo(16, shoulderY + 14);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = bowTieColor;
  ctx.strokeStyle = '#14151a';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, shoulderY + 1);
  ctx.lineTo(-8, shoulderY - 3);
  ctx.lineTo(-8, shoulderY + 5);
  ctx.closePath();
  ctx.moveTo(0, shoulderY + 1);
  ctx.lineTo(8, shoulderY - 3);
  ctx.lineTo(8, shoulderY + 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, shoulderY + 1, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#3f6212';
  ctx.beginPath();
  ctx.ellipse(9, shoulderY + 18, 4.5, 2.5, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fffbeb';
  ctx.beginPath();
  ctx.arc(11, shoulderY + 14, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawArm(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  jx: number,
  jy: number,
  x2: number,
  y2: number,
  sleeveColor: string,
  shirtColor: string,
  skinColor: string,
  hasWatch: boolean,
  isKeratonArm: boolean
) {
  ctx.strokeStyle = '#14151a';
  ctx.lineWidth = 15.5;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(jx, jy);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.strokeStyle = sleeveColor;
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(jx, jy);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  if (isKeratonArm) {
    // Golden Armlet (Kelat Bahu) & Wrist Bangle
    const armletX = x1 + (jx - x1) * 0.45;
    const armletY = y1 + (jy - y1) * 0.45;
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.arc(armletX, armletY, 7, 0, Math.PI * 2);
    ctx.fill();

    const bangleX = jx + (x2 - jx) * 0.84;
    const bangleY = jy + (y2 - jy) * 0.84;
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.arc(bangleX, bangleY, 6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const cuffX = jx + (x2 - jx) * 0.86;
    const cuffY = jy + (y2 - jy) * 0.86;
    ctx.fillStyle = shirtColor;
    ctx.beginPath();
    ctx.arc(cuffX, cuffY, 5.5, 0, Math.PI * 2);
    ctx.fill();

    if (hasWatch) {
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.arc(cuffX + (x2 - jx) * 0.05, cuffY + (y2 - jy) * 0.05, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.fillStyle = skinColor;
  ctx.strokeStyle = '#191412';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(x2, y2, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawGoldenKeris(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Carved golden hilt
  ctx.fillStyle = '#eab308';
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(-8, -4, 14, 8, 3);
  ctx.fill();
  ctx.stroke();

  // Wavy Kris blade (Luk Keris)
  ctx.fillStyle = '#fef08a';
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(6, -3);
  ctx.quadraticCurveTo(16, -6, 22, -2);
  ctx.quadraticCurveTo(30, 3, 38, -2);
  ctx.lineTo(48, 0);
  ctx.lineTo(38, 3);
  ctx.quadraticCurveTo(28, 7, 20, 2);
  ctx.quadraticCurveTo(14, -2, 6, 3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawMagicMandala(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  timeMs: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(timeMs * 0.005);
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  // Square rune inside mandala
  const s = radius * 0.68;
  ctx.strokeRect(-s, -s, s * 2, s * 2);
  ctx.rotate(Math.PI / 4);
  ctx.strokeRect(-s, -s, s * 2, s * 2);
  ctx.restore();
}

function drawTrouserLeg(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  jx: number,
  jy: number,
  x2: number,
  y2: number,
  pantsColor: string
) {
  ctx.strokeStyle = '#14151a';
  ctx.lineWidth = 18.5;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(jx, jy);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.strokeStyle = pantsColor;
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(jx, jy);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawOxfordShoe(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string
) {
  ctx.fillStyle = color;
  ctx.strokeStyle = '#14151a';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x - 8, y - 8);
  ctx.lineTo(x + 12, y - 7);
  ctx.quadraticCurveTo(x + 20, y - 3, x + 18, y + 2);
  ctx.lineTo(x - 8, y + 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawWhiteBouquet(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = '#3f6212';
  ctx.beginPath();
  ctx.ellipse(-6, 4, 11, 6, -0.4, 0, Math.PI * 2);
  ctx.ellipse(8, 4, 11, 6, 0.4, 0, Math.PI * 2);
  ctx.fill();
  const roses = [
    [-6, -2, 6.5],
    [6, -2, 6.5],
    [0, -9, 7],
    [0, 1, 6],
  ];
  for (const [rx, ry, r] of roses) {
    ctx.fillStyle = '#fffbeb';
    ctx.strokeStyle = '#57534e';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(rx, ry, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = '#f5f5f4';
  ctx.fillRect(-4, 7, 8, 9);
  ctx.restore();
}

function drawStrikeArc(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.arc(x - 10, y, radius, -Math.PI * 0.38, Math.PI * 0.38);
  ctx.stroke();
  ctx.restore();
}

function drawSpark(ctx: CanvasRenderingContext2D, s: HitSpark) {
  const progress = s.age / s.maxAge;
  const alpha = Math.max(0, 1 - progress);
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.globalAlpha = alpha;

  if (s.type === 'DUST') {
    ctx.fillStyle = 'rgba(203, 213, 225, 0.45)';
    ctx.beginPath();
    ctx.arc(0, -progress * 14, 8 + progress * 14, 0, Math.PI * 2);
    ctx.fill();
  } else if (s.type === 'PETAL') {
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.ellipse(progress * 18, -progress * 12, 5, 3, progress * 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (s.type === 'MAGIC') {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    const r = 18 + progress * 34;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.rotate(progress * 2);
    ctx.strokeRect(-r * 0.6, -r * 0.6, r * 1.2, r * 1.2);
  } else if (s.type === 'BLOCK') {
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 14 + progress * 26, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    const spikes = s.type === 'RAGE' ? 10 : s.type === 'HEAVY' ? 8 : 6;
    const outerR = (s.type === 'RAGE' ? 68 : s.type === 'HEAVY' ? 48 : 30) * (0.4 + progress * 0.7);
    const innerR = outerR * 0.32;
    ctx.fillStyle = s.color;
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const angle = (i * Math.PI) / spikes + progress * 0.5;
      const px = Math.cos(angle) * r;
      const py = Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function drawCallout(ctx: CanvasRenderingContext2D, c: FloatingCallout) {
  const progress = c.age / c.maxAge;
  const alpha = progress < 0.7 ? 1 : Math.max(0, 1 - (progress - 0.7) / 0.3);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = '800 22px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = '#090b10';
  ctx.lineWidth = 4;
  ctx.strokeText(c.text, c.x, c.y - progress * 26);
  ctx.fillStyle = c.color;
  ctx.fillText(c.text, c.x, c.y - progress * 26);
  ctx.restore();
}
