export type GameState =
  | 'TITLE_MENU'
  | 'VERSUS_INTRO'
  | 'PLAYING'
  | 'PAUSED'
  | 'ROUND_END'
  | 'GAME_OVER';

export type GameMode = 'PVP_LOCAL' | 'VS_CPU' | 'ONLINE_ROOM';
export type CpuDifficulty = 'EASY' | 'NORMAL' | 'HARD';
export type CharacterId = 'tux_hitam' | 'tux_putih' | 'keraton_jomok';
export type StageId = 'pelaminan' | 'ballroom' | 'keraton';

export type SoundEventName =
  | 'whiff'
  | 'light_hit'
  | 'heavy_hit'
  | 'block'
  | 'jump'
  | 'rage'
  | 'berserk'
  | 'round_start'
  | 'ko'
  | 'victory';

export type FighterAction =
  | 'IDLE'
  | 'WALK_FWD'
  | 'WALK_BACK'
  | 'CROUCH'
  | 'JUMP'
  | 'PUNCH'
  | 'HEAVY'
  | 'KICK'
  | 'LOW_KICK'
  | 'RAGE_ART'
  | 'BERSERK_AWAKENING'
  | 'HIT_STUN'
  | 'BLOCK_STUN'
  | 'KNOCKDOWN'
  | 'VICTORY';

export type AttackHitLevel = 'HIGH' | 'MID' | 'LOW';

export interface AttackSpec {
  name: string;
  damage: number;
  chipDamage: number;
  startupFrames: number;
  activeFrames: number;
  recoveryFrames: number;
  range: number;
  hitLevel: AttackHitLevel;
  knockbackX: number;
  knockbackY: number;
  hitStunFrames: number;
  blockStunFrames: number;
  hitstopFrames: number;
  lungeX: number;
}

export interface PortraitCrop {
  bustSx: number;
  bustSy: number;
  bustSw: number;
  bustSh: number;
}

export interface CharacterConfig {
  id: CharacterId;
  name: string;
  archetype: string;
  tagline: string;
  portraitUrl: string;
  crop: PortraitCrop;
  outfitStyle: 'tuxedo' | 'keraton';
  accentColor: string;
  suitPrimary: string;
  suitLapel: string;
  suitVest: string;
  shirtColor: string;
  bowTieColor: string;
  pantsColor: string;
  shoeColor: string;
  skinColor: string;
  skinHighlight: string;
  skinShadow: string;
  hairColor: string;
  hairHighlight: string;
  altSuitPrimary: string;
  altSuitLapel: string;
  altBowTieColor: string;
  hasGlasses: boolean;
  hasMustache: boolean;
  hasWatch: boolean;
  hasBouquet: boolean;
  hasKeratonCrown: boolean;
  hasWeaponMagic: boolean;
  speed: number;
  jumpPower: number;
  maxHp: number;
  moveNames: {
    punch: string;
    heavy: string;
    kick: string;
    lowKick: string;
    rage: string;
  };
}

export interface FighterState {
  playerIndex: 1 | 2;
  config: CharacterConfig;
  isMirrorAlt: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  rage: number;
  berserkFrames: number;
  hasUsedBerserk: boolean;
  action: FighterAction;
  actionFrame: number;
  attackHitConfirmed: boolean;
  hitStunRemaining: number;
  comboCount: number;
  comboResetTimer: number;
  roundsWon: number;
  grounded: boolean;
  crouching: boolean;
  holdingBack: boolean;
  dashCooldown: number;
  lastBackTapTime: number;
  lastFwdTapTime: number;
}

export interface HitSpark {
  id: number;
  x: number;
  y: number;
  type: 'HIT' | 'HEAVY' | 'BLOCK' | 'RAGE' | 'DUST' | 'PETAL' | 'MAGIC';
  age: number;
  maxAge: number;
  color: string;
}

export interface FloatingCallout {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  age: number;
  maxAge: number;
}

export interface HudSnapshot {
  p1Hp: number;
  p1MaxHp: number;
  p1Rage: number;
  p1Berserk: boolean;
  p1BerserkUsed: boolean;
  p1Rounds: number;
  p1Combo: number;
  p2Hp: number;
  p2MaxHp: number;
  p2Rage: number;
  p2Berserk: boolean;
  p2BerserkUsed: boolean;
  p2Rounds: number;
  p2Combo: number;
  timerSeconds: number;
  roundNumber: number;
  bannerText: string | null;
  bannerSubtext: string | null;
}

export interface PlayerInputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  punchPressed: boolean;
  heavyPressed: boolean;
  kickPressed: boolean;
  ragePressed: boolean;
  berserkPressed: boolean;
}

export interface OnlineFighterSnapshot {
  playerIndex: 1 | 2;
  charId: CharacterId;
  isMirrorAlt: boolean;
  x: number;
  y: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  rage: number;
  berserkFrames: number;
  hasUsedBerserk: boolean;
  action: FighterAction;
  actionFrame: number;
  comboCount: number;
  roundsWon: number;
  grounded: boolean;
  crouching: boolean;
}

export interface OnlineMatchSnapshot {
  roomCode: string;
  gameState: GameState;
  stage: StageId;
  p1Char: CharacterId;
  p2Char: CharacterId;
  p1: OnlineFighterSnapshot;
  p2: OnlineFighterSnapshot;
  sparks: HitSpark[];
  callouts: FloatingCallout[];
  timerSeconds: number;
  roundNumber: number;
  bannerText: string | null;
  bannerSubtext: string | null;
  rageFreezeFlash: number;
  shakeFrames: number;
  matchWinner: 1 | 2 | null;
  sounds: SoundEventName[];
}
