import { getAttackSpec } from './characters';
import type {
  CharacterConfig,
  FighterAction,
  FighterState,
  FloatingCallout,
  HitSpark,
  PlayerInputState,
  SoundEventName,
} from './types';

export const ARENA_WIDTH = 1024;
export const ARENA_HEIGHT = 540;
export const GROUND_Y = 452;

export const BERSERK_POWER_COST = 50;
export const BERSERK_DURATION_FRAMES = 480; // 8 seconds
export const BERSERK_HP_BONUS = 30;

const GRAVITY = 0.72;
const STAGE_MIN_X = 64;
const STAGE_MAX_X = ARENA_WIDTH - 64;
const MIN_FIGHTER_SEPARATION = 58;

export function createFighter(
  playerIndex: 1 | 2,
  config: CharacterConfig,
  isMirrorAlt: boolean,
  roundsWon = 0
): FighterState {
  return {
    playerIndex,
    config,
    isMirrorAlt,
    x: playerIndex === 1 ? 300 : ARENA_WIDTH - 300,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing: playerIndex === 1 ? 1 : -1,
    hp: config.maxHp,
    maxHp: config.maxHp,
    rage: 0,
    berserkFrames: 0,
    hasUsedBerserk: false,
    action: 'IDLE',
    actionFrame: 0,
    attackHitConfirmed: false,
    hitStunRemaining: 0,
    comboCount: 0,
    comboResetTimer: 0,
    roundsWon,
    grounded: true,
    crouching: false,
    holdingBack: false,
    dashCooldown: 0,
    lastBackTapTime: 0,
    lastFwdTapTime: 0,
  };
}

export interface StepResult {
  hitstopFrames: number;
  shakeFrames: number;
  rageFreezeFlash: number;
  berserkBannerText: string | null;
  berserkSubtext: string | null;
  koTriggered: boolean;
  winnerPlayerIndex: 1 | 2 | null;
  sounds: SoundEventName[];
}

export function stepFighters(
  p1: FighterState,
  p2: FighterState,
  p1Input: PlayerInputState,
  p2Input: PlayerInputState,
  sparks: HitSpark[],
  callouts: FloatingCallout[],
  nextIdRef: { current: number }
): StepResult {
  const sounds: SoundEventName[] = [];
  let berserkBannerText: string | null = null;
  let berserkSubtext: string | null = null;

  for (const f of [p1, p2]) {
    if (f.comboResetTimer > 0) {
      f.comboResetTimer -= 1;
      if (f.comboResetTimer === 0) {
        f.comboCount = 0;
      }
    }
    if (f.berserkFrames > 0) {
      f.berserkFrames -= 1;
    }
  }

  if (canTurn(p1.action) && p1.grounded) {
    p1.facing = p1.x <= p2.x ? 1 : -1;
  }
  if (canTurn(p2.action) && p2.grounded) {
    p2.facing = p2.x <= p1.x ? 1 : -1;
  }

  const r1 = updateSingleFighter(p1, p2, p1Input, sparks, callouts, nextIdRef, sounds);
  const r2 = updateSingleFighter(p2, p1, p2Input, sparks, callouts, nextIdRef, sounds);
  const rageFreezeFlash = Math.max(r1.rageFlash, r2.rageFlash);

  if (r1.berserkActivated) {
    berserkBannerText = 'SAYA AKAN LAWAN !';
    berserkSubtext = `${p1.config.name.toUpperCase()} MENGAMUK · DARAH +${BERSERK_HP_BONUS} & ARMOR AKTIF`;
  } else if (r2.berserkActivated) {
    berserkBannerText = 'SAYA AKAN LAWAN !';
    berserkSubtext = `${p2.config.name.toUpperCase()} MENGAMUK · DARAH +${BERSERK_HP_BONUS} & ARMOR AKTIF`;
  }

  const dx = p2.x - p1.x;
  const absDx = Math.abs(dx);
  const bothNearGround = Math.abs(p1.y - p2.y) < 110;
  if (bothNearGround && absDx < MIN_FIGHTER_SEPARATION) {
    const push = (MIN_FIGHTER_SEPARATION - absDx) * 0.5;
    const dir = dx >= 0 ? 1 : -1;
    p1.x -= dir * push;
    p2.x += dir * push;
  }

  p1.x = Math.max(STAGE_MIN_X, Math.min(STAGE_MAX_X, p1.x));
  p2.x = Math.max(STAGE_MIN_X, Math.min(STAGE_MAX_X, p2.x));

  const hit1on2 = resolveAttackCollision(p1, p2, sparks, callouts, nextIdRef, sounds);
  const hit2on1 = resolveAttackCollision(p2, p1, sparks, callouts, nextIdRef, sounds);

  const hitstopFrames = Math.max(hit1on2.hitstop, hit2on1.hitstop, r1.hitstop, r2.hitstop);
  const shakeFrames = Math.max(hit1on2.shake, hit2on1.shake, r1.shake, r2.shake);

  let koTriggered = false;
  let winnerPlayerIndex: 1 | 2 | null = null;
  if (p1.hp <= 0 || p2.hp <= 0) {
    koTriggered = true;
    if (p1.hp <= 0 && p2.hp <= 0) {
      winnerPlayerIndex = p1.hp >= p2.hp ? 1 : 2;
    } else {
      winnerPlayerIndex = p1.hp <= 0 ? 2 : 1;
    }
    if (p1.hp <= 0) p1.action = 'KNOCKDOWN';
    if (p2.hp <= 0) p2.action = 'KNOCKDOWN';
    if (winnerPlayerIndex === 1 && p1.hp > 0) p1.action = 'VICTORY';
    if (winnerPlayerIndex === 2 && p2.hp > 0) p2.action = 'VICTORY';
  }

  return {
    hitstopFrames,
    shakeFrames,
    rageFreezeFlash,
    berserkBannerText,
    berserkSubtext,
    koTriggered,
    winnerPlayerIndex,
    sounds,
  };
}

function canTurn(action: FighterAction): boolean {
  return (
    action === 'IDLE' ||
    action === 'WALK_FWD' ||
    action === 'WALK_BACK' ||
    action === 'CROUCH'
  );
}

function isControllable(action: FighterAction): boolean {
  return (
    action === 'IDLE' ||
    action === 'WALK_FWD' ||
    action === 'WALK_BACK' ||
    action === 'CROUCH' ||
    action === 'JUMP'
  );
}

function updateSingleFighter(
  f: FighterState,
  opponent: FighterState,
  input: PlayerInputState,
  sparks: HitSpark[],
  callouts: FloatingCallout[],
  nextIdRef: { current: number },
  sounds: SoundEventName[]
): { rageFlash: number; berserkActivated: boolean; hitstop: number; shake: number } {
  let rageFlash = 0;
  let berserkActivated = false;
  let hitstop = 0;
  let shake = 0;
  f.actionFrame += 1;

  const movingDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  f.holdingBack = movingDir !== 0 && movingDir !== f.facing;
  f.crouching = f.grounded && input.down && isControllable(f.action);

  if (f.action === 'BERSERK_AWAKENING') {
    f.vx *= 0.78;
    if (f.actionFrame >= 32) {
      f.action = 'IDLE';
      f.actionFrame = 0;
    }
  } else if (f.action === 'HIT_STUN' || f.action === 'BLOCK_STUN') {
    f.hitStunRemaining -= 1;
    f.vx *= 0.84;
    if (f.hitStunRemaining <= 0 && f.grounded) {
      f.action = f.crouching ? 'CROUCH' : 'IDLE';
      f.actionFrame = 0;
    }
  } else if (f.action === 'KNOCKDOWN' || f.action === 'VICTORY') {
    f.vx *= 0.86;
  } else {
    // Check Mengamuk trigger first (allowed when grounded & power >= 50 & once per round)
    if (
      input.berserkPressed &&
      !f.hasUsedBerserk &&
      f.rage >= BERSERK_POWER_COST &&
      f.grounded &&
      isControllable(f.action)
    ) {
      f.rage = Math.max(0, f.rage - BERSERK_POWER_COST);
      f.hasUsedBerserk = true;
      f.berserkFrames = BERSERK_DURATION_FRAMES;
      // Strengthen HP: boost maxHp + heal HP immediately!
      f.maxHp = f.config.maxHp + BERSERK_HP_BONUS;
      f.hp = Math.min(f.maxHp, f.hp + BERSERK_HP_BONUS);
      f.action = 'BERSERK_AWAKENING';
      f.actionFrame = 0;
      f.vx = 0;
      rageFlash = 1;
      berserkActivated = true;
      hitstop = 10;
      shake = 10;
      sounds.push('berserk');

      // Shockwave pushback if opponent is close
      const dist = Math.abs(opponent.x - f.x);
      if (dist < 145) {
        opponent.vx = (opponent.x >= f.x ? 1 : -1) * 11;
      }

      sparks.push({
        id: nextIdRef.current++,
        x: f.x,
        y: f.y - 90,
        type: 'RAGE',
        age: 0,
        maxAge: 28,
        color: '#EF4444',
      });
      callouts.push({
        id: nextIdRef.current++,
        x: f.x,
        y: f.y - 190,
        text: 'SAYA AKAN LAWAN !',
        color: '#FBBF24',
        age: 0,
        maxAge: 54,
      });
      callouts.push({
        id: nextIdRef.current++,
        x: f.x,
        y: f.y - 150,
        text: `DARAH +${BERSERK_HP_BONUS}!`,
        color: '#34D399',
        age: 0,
        maxAge: 46,
      });

      return { rageFlash, berserkActivated, hitstop, shake };
    }

    const canCancelPunchCombo =
      f.action === 'PUNCH' &&
      f.actionFrame >= 10 &&
      (input.heavyPressed || input.kickPressed);

    if (isControllable(f.action) || canCancelPunchCombo) {
      if (input.ragePressed && f.rage >= 100 && f.grounded) {
        f.action = 'RAGE_ART';
        f.actionFrame = 0;
        f.attackHitConfirmed = false;
        f.rage = 0;
        f.vx = f.facing * 7;
        rageFlash = 1;
        sounds.push('rage');
      } else if (input.heavyPressed) {
        f.action = 'HEAVY';
        f.actionFrame = 0;
        f.attackHitConfirmed = false;
        f.vx = f.facing * 3.5;
        sounds.push('whiff');
      } else if (input.kickPressed) {
        f.action = f.crouching ? 'LOW_KICK' : 'KICK';
        f.actionFrame = 0;
        f.attackHitConfirmed = false;
        f.vx = f.facing * 2.5;
        sounds.push('whiff');
      } else if (input.punchPressed) {
        f.action = 'PUNCH';
        f.actionFrame = 0;
        f.attackHitConfirmed = false;
        f.vx = f.facing * 2;
        sounds.push('whiff');
      }
    }

    const spec = getAttackSpec(f.action, f.config);
    if (spec) {
      const total = spec.startupFrames + spec.activeFrames + spec.recoveryFrames;
      if (f.actionFrame === spec.startupFrames) {
        f.vx = f.facing * spec.lungeX;
      } else {
        f.vx *= 0.82;
      }
      if (f.actionFrame >= total) {
        f.action = f.grounded ? (input.down ? 'CROUCH' : 'IDLE') : 'JUMP';
        f.actionFrame = 0;
      }
    } else if (isControllable(f.action)) {
      const speedMult = f.berserkFrames > 0 ? 1.18 : 1;
      if (f.grounded) {
        if (input.up) {
          f.vy = -f.config.jumpPower;
          f.vx = movingDir * f.config.speed * 1.05 * speedMult;
          f.grounded = false;
          f.action = 'JUMP';
          f.actionFrame = 0;
          sounds.push('jump');
          sparks.push({
            id: nextIdRef.current++,
            x: f.x,
            y: GROUND_Y,
            type: 'DUST',
            age: 0,
            maxAge: 16,
            color: '#cbd5e1',
          });
        } else if (input.down) {
          f.vx = 0;
          f.action = 'CROUCH';
        } else if (movingDir !== 0) {
          const isFwd = movingDir === f.facing;
          f.vx =
            movingDir *
            (isFwd ? f.config.speed : f.config.speed * 0.78) *
            speedMult;
          f.action = isFwd ? 'WALK_FWD' : 'WALK_BACK';
        } else {
          f.vx = 0;
          f.action = 'IDLE';
        }
      }
    }
  }

  f.x += f.vx;
  if (!f.grounded) {
    f.y += f.vy;
    f.vy += GRAVITY;
    if (f.y >= GROUND_Y) {
      f.y = GROUND_Y;
      f.vy = 0;
      f.grounded = true;
      if (f.action === 'JUMP') {
        f.action = 'IDLE';
        f.actionFrame = 0;
      }
      sparks.push({
        id: nextIdRef.current++,
        x: f.x,
        y: GROUND_Y,
        type: 'DUST',
        age: 0,
        maxAge: 14,
        color: '#cbd5e1',
      });
    }
  }

  return { rageFlash, berserkActivated, hitstop, shake };
}

function resolveAttackCollision(
  attacker: FighterState,
  defender: FighterState,
  sparks: HitSpark[],
  callouts: FloatingCallout[],
  nextIdRef: { current: number },
  sounds: SoundEventName[]
): { hitstop: number; shake: number } {
  const spec = getAttackSpec(attacker.action, attacker.config);
  if (!spec || attacker.attackHitConfirmed) {
    return { hitstop: 0, shake: 0 };
  }

  const inActiveWindow =
    attacker.actionFrame >= spec.startupFrames &&
    attacker.actionFrame < spec.startupFrames + spec.activeFrames;

  if (!inActiveWindow) {
    return { hitstop: 0, shake: 0 };
  }

  const forwardDist = (defender.x - attacker.x) * attacker.facing;
  const verticalDiff = Math.abs(defender.y - attacker.y);
  if (forwardDist < -12 || forwardDist > spec.range || verticalDiff > 105) {
    return { hitstop: 0, shake: 0 };
  }

  if (spec.hitLevel === 'HIGH' && defender.crouching) {
    return { hitstop: 0, shake: 0 };
  }

  attacker.attackHitConfirmed = true;

  const defenderCanGuard =
    defender.grounded &&
    defender.holdingBack &&
    (defender.action === 'IDLE' ||
      defender.action === 'WALK_BACK' ||
      defender.action === 'CROUCH' ||
      defender.action === 'BLOCK_STUN');

  const blockedHighMid =
    defenderCanGuard && (spec.hitLevel === 'HIGH' || spec.hitLevel === 'MID') && !defender.crouching;
  const blockedLow = defenderCanGuard && spec.hitLevel === 'LOW' && defender.crouching;
  const blocked = blockedHighMid || blockedLow;

  const contactX = (attacker.x + defender.x) * 0.5 + attacker.facing * 12;
  const contactY =
    spec.hitLevel === 'LOW'
      ? defender.y - 24
      : defender.y - (defender.crouching ? 65 : 108);

  if (blocked) {
    defender.hp = Math.max(1, defender.hp - spec.chipDamage);
    defender.action = 'BLOCK_STUN';
    defender.actionFrame = 0;
    defender.hitStunRemaining = spec.blockStunFrames;
    defender.vx = attacker.facing * (spec.knockbackX * 0.45);
    defender.rage = Math.min(100, defender.rage + 5);
    attacker.rage = Math.min(100, attacker.rage + 4);

    sounds.push('block');
    sparks.push({
      id: nextIdRef.current++,
      x: contactX,
      y: contactY,
      type: 'BLOCK',
      age: 0,
      maxAge: 14,
      color: '#38BDF8',
    });
    callouts.push({
      id: nextIdRef.current++,
      x: defender.x,
      y: defender.y - 165,
      text: 'GUARD',
      color: '#38BDF8',
      age: 0,
      maxAge: 28,
    });
    return { hitstop: Math.max(2, Math.floor(spec.hitstopFrames * 0.5)), shake: 2 };
  }

  const defenderStartingAttack =
    getAttackSpec(defender.action, defender.config) !== null &&
    !defender.attackHitConfirmed;
  let finalDamage = defenderStartingAttack
    ? Math.round(spec.damage * 1.25)
    : spec.damage;

  // Mengamuk Attack Boost (+30%) & Armor Defense (-35% incoming)
  if (attacker.berserkFrames > 0) {
    finalDamage = Math.round(finalDamage * 1.3);
  }
  if (defender.berserkFrames > 0) {
    finalDamage = Math.max(1, Math.round(finalDamage * 0.65));
  }

  defender.hp = Math.max(0, defender.hp - finalDamage);
  defender.action = 'HIT_STUN';
  defender.actionFrame = 0;
  defender.hitStunRemaining = spec.hitStunFrames;
  defender.vx = attacker.facing * spec.knockbackX;
  if (spec.knockbackY < 0) {
    defender.vy = spec.knockbackY;
    defender.grounded = false;
  }

  attacker.comboCount += 1;
  attacker.comboResetTimer = 72;
  attacker.rage = Math.min(100, attacker.rage + (attacker.action === 'RAGE_ART' ? 0 : 14));
  defender.rage = Math.min(100, defender.rage + 18);

  if (attacker.action === 'RAGE_ART' || attacker.action === 'HEAVY') {
    sounds.push('heavy_hit');
  } else {
    sounds.push('light_hit');
  }

  sparks.push({
    id: nextIdRef.current++,
    x: contactX,
    y: contactY,
    type:
      attacker.config.hasWeaponMagic && (attacker.action === 'KICK' || attacker.action === 'RAGE_ART')
        ? 'MAGIC'
        : attacker.action === 'RAGE_ART'
        ? 'RAGE'
        : attacker.action === 'HEAVY'
        ? 'HEAVY'
        : 'HIT',
    age: 0,
    maxAge: attacker.action === 'RAGE_ART' ? 22 : 16,
    color: attacker.action === 'RAGE_ART' ? attacker.config.accentColor : '#F59E0B',
  });

  if (
    attacker.config.hasBouquet &&
    (attacker.action === 'HEAVY' || attacker.action === 'RAGE_ART')
  ) {
    for (let i = 0; i < 4; i++) {
      sparks.push({
        id: nextIdRef.current++,
        x: contactX + (i - 1.5) * 14,
        y: contactY + (i % 2 === 0 ? -10 : 12),
        type: 'PETAL',
        age: 0,
        maxAge: 26,
        color: '#fffbeb',
      });
    }
  }

  if (defenderStartingAttack) {
    callouts.push({
      id: nextIdRef.current++,
      x: attacker.x,
      y: attacker.y - 175,
      text: 'COUNTER!',
      color: '#F59E0B',
      age: 0,
      maxAge: 34,
    });
  } else if (attacker.action === 'RAGE_ART') {
    callouts.push({
      id: nextIdRef.current++,
      x: defender.x,
      y: defender.y - 175,
      text: spec.name.toUpperCase(),
      color: attacker.config.accentColor,
      age: 0,
      maxAge: 42,
    });
  }

  return {
    hitstop: spec.hitstopFrames,
    shake: attacker.action === 'RAGE_ART' ? 12 : attacker.action === 'HEAVY' ? 7 : 3,
  };
}
