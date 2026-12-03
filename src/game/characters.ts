import type { AttackSpec, CharacterConfig, CharacterId, FighterAction, StageId } from './types';

export const SHARED_WEDDING_ARTWORK =
  '/assets/aistudio/Gemini_Generated_Image_ri4gtori4gtori4g_4f1f37f1.jpg';

export const KERATON_ARTWORK =
  '/assets/aistudio/Gemini_Generated_Image_j2awduj2awduj2aw_b30d642f.jpg';

export const CHARACTERS: Record<CharacterId, CharacterConfig> = {
  tux_hitam: {
    id: 'tux_hitam',
    name: 'Mas Tux Hitam',
    archetype: 'Black Suit Tactician',
    tagline: 'Jas hitam cel-shaded, kacamata tegas, pukulan presisi.',
    portraitUrl: SHARED_WEDDING_ARTWORK,
    crop: {
      bustSx: 0.14,
      bustSy: 0.03,
      bustSw: 0.39,
      bustSh: 0.62,
    },
    outfitStyle: 'tuxedo',
    accentColor: '#F59E0B',
    suitPrimary: '#22242a',
    suitLapel: '#13151a',
    suitVest: '#181a20',
    shirtColor: '#f8fafc',
    bowTieColor: '#121318',
    pantsColor: '#1b1d23',
    shoeColor: '#0e1014',
    skinColor: '#d9a47f',
    skinHighlight: '#ecc1a3',
    skinShadow: '#b97e59',
    hairColor: '#1a1b20',
    hairHighlight: '#383c47',
    altSuitPrimary: '#2c3648',
    altSuitLapel: '#1b2230',
    altBowTieColor: '#38BDF8',
    hasGlasses: true,
    hasMustache: false,
    hasWatch: false,
    hasBouquet: false,
    hasKeratonCrown: false,
    hasWeaponMagic: false,
    speed: 4.6,
    jumpPower: 13.8,
    maxHp: 100,
    moveNames: {
      punch: 'Jab Dasi Kupu',
      heavy: 'Siku Jas Hitam',
      kick: 'Tendangan Pantofel',
      lowKick: 'Sapu Karpet Pelaminan',
      rage: 'Black Tuxedo Overdrive',
    },
  },
  tux_putih: {
    id: 'tux_putih',
    name: 'Mas Tux Putih',
    archetype: 'White Rose Striker',
    tagline: 'Jas putih gading, kumis tipis, jurus buket mawar putih.',
    portraitUrl: SHARED_WEDDING_ARTWORK,
    crop: {
      bustSx: 0.47,
      bustSy: 0.02,
      bustSw: 0.39,
      bustSh: 0.62,
    },
    outfitStyle: 'tuxedo',
    accentColor: '#38BDF8',
    suitPrimary: '#f5efe0',
    suitLapel: '#e6dcc5',
    suitVest: '#ede4cf',
    shirtColor: '#ffffff',
    bowTieColor: '#ede4cf',
    pantsColor: '#ebe3d0',
    shoeColor: '#d8ceb8',
    skinColor: '#dca782',
    skinHighlight: '#efc5a7',
    skinShadow: '#bc815c',
    hairColor: '#191a1f',
    hairHighlight: '#363a44',
    altSuitPrimary: '#cbd5e1',
    altSuitLapel: '#94a3b8',
    altBowTieColor: '#e11d48',
    hasGlasses: false,
    hasMustache: true,
    hasWatch: true,
    hasBouquet: true,
    hasKeratonCrown: false,
    hasWeaponMagic: false,
    speed: 4.5,
    jumpPower: 14.0,
    maxHp: 100,
    moveNames: {
      punch: 'Jab Mawar Putih',
      heavy: 'Hantaman Buket',
      kick: 'Tendangan Sutra',
      lowKick: 'Sapu Kelopak',
      rage: 'White Rose Tempest',
    },
  },
  keraton_jomok: {
    id: 'keraton_jomok',
    name: 'Keraton Jomok',
    archetype: 'Senjata & Sihir',
    tagline: 'Mahkota emas & Keris Pusaka, menguasai tebasan senjata serta mandala sihir.',
    portraitUrl: KERATON_ARTWORK,
    crop: {
      bustSx: 0.34,
      bustSy: 0.02,
      bustSw: 0.62,
      bustSh: 0.56,
    },
    outfitStyle: 'keraton',
    accentColor: '#EAB308',
    suitPrimary: '#631720',
    suitLapel: '#d9a441',
    suitVest: '#4a1017',
    shirtColor: '#facc15',
    bowTieColor: '#d9a441',
    pantsColor: '#52131b',
    shoeColor: '#854d0e',
    skinColor: '#d7a17b',
    skinHighlight: '#ebbe9e',
    skinShadow: '#b37953',
    hairColor: '#18171b',
    hairHighlight: '#35343c',
    altSuitPrimary: '#1e3a5f',
    altSuitLapel: '#fbbf24',
    altBowTieColor: '#f59e0b',
    hasGlasses: false,
    hasMustache: true,
    hasWatch: false,
    hasBouquet: false,
    hasKeratonCrown: true,
    hasWeaponMagic: true,
    speed: 4.55,
    jumpPower: 14.0,
    maxHp: 105,
    moveNames: {
      punch: 'Sabetan Keris',
      heavy: 'Tusukan Pusaka Emas',
      kick: 'Ledakan Mantra',
      lowKick: 'Sapu Sihir Bumi',
      rage: 'Sihir Keris Nusantara',
    },
  },
};

export const CHARACTER_LIST: CharacterConfig[] = [
  CHARACTERS.tux_hitam,
  CHARACTERS.tux_putih,
  CHARACTERS.keraton_jomok,
];

export interface StageConfig {
  id: StageId;
  name: string;
  subtitle: string;
}

export const STAGES: StageConfig[] = [
  {
    id: 'pelaminan',
    name: 'Pelaminan Taman Bunga',
    subtitle: 'Dekorasi mawar putih & lantai marmer cerah',
  },
  {
    id: 'ballroom',
    name: 'Ballroom Resepsi Malam',
    subtitle: 'Aula pesta malam dengan lampu kristal hangat',
  },
  {
    id: 'keraton',
    name: 'Alun-Alun Candi Keraton',
    subtitle: 'Gerbang candi bata merah & panji emas kerajaan',
  },
];

export function getAttackSpec(
  action: FighterAction,
  char: CharacterConfig
): AttackSpec | null {
  const reachBonus = char.hasWeaponMagic ? 18 : 0;
  switch (action) {
    case 'PUNCH':
      return {
        name: char.moveNames.punch,
        damage: 8,
        chipDamage: 1,
        startupFrames: 5,
        activeFrames: 5,
        recoveryFrames: 9,
        range: 98 + reachBonus,
        hitLevel: 'HIGH',
        knockbackX: 6,
        knockbackY: 0,
        hitStunFrames: 14,
        blockStunFrames: 9,
        hitstopFrames: 4,
        lungeX: 3,
      };
    case 'HEAVY':
      return {
        name: char.moveNames.heavy,
        damage: 15,
        chipDamage: 3,
        startupFrames: 10,
        activeFrames: 7,
        recoveryFrames: 15,
        range: 114 + reachBonus,
        hitLevel: 'MID',
        knockbackX: 12,
        knockbackY: -4.5,
        hitStunFrames: 22,
        blockStunFrames: 14,
        hitstopFrames: 8,
        lungeX: 6,
      };
    case 'KICK':
      return {
        name: char.moveNames.kick,
        damage: 11,
        chipDamage: 2,
        startupFrames: 8,
        activeFrames: 6,
        recoveryFrames: 12,
        range: 124 + reachBonus,
        hitLevel: 'MID',
        knockbackX: 9,
        knockbackY: -2,
        hitStunFrames: 18,
        blockStunFrames: 11,
        hitstopFrames: 6,
        lungeX: 4,
      };
    case 'LOW_KICK':
      return {
        name: char.moveNames.lowKick,
        damage: 10,
        chipDamage: 2,
        startupFrames: 7,
        activeFrames: 6,
        recoveryFrames: 13,
        range: 120 + reachBonus,
        hitLevel: 'LOW',
        knockbackX: 8,
        knockbackY: -3.5,
        hitStunFrames: 20,
        blockStunFrames: 11,
        hitstopFrames: 5,
        lungeX: 4,
      };
    case 'RAGE_ART':
      return {
        name: char.moveNames.rage,
        damage: 26,
        chipDamage: 5,
        startupFrames: 12,
        activeFrames: 10,
        recoveryFrames: 20,
        range: 150 + reachBonus,
        hitLevel: 'MID',
        knockbackX: 18,
        knockbackY: -9,
        hitStunFrames: 34,
        blockStunFrames: 16,
        hitstopFrames: 14,
        lungeX: 16,
      };
    default:
      return null;
  }
}
