import type { PieceColor, PieceType } from '../types';

export interface PieceSfxSpec {
  bassStart: number;
  bassEnd: number;
  bassDuration: number;
  bassVol: number;
  noiseDuration: number;
  noiseFreq: number;
  noiseVol: number;
  noiseDelay?: number;
  chord?: number[];
  chordDelay?: number;
  chordDuration?: number;
  chordVol?: number;
  secondaryNoise?: { duration: number; delay: number; freq: number; vol: number };
}

export interface PieceProfile {
  type: PieceType;
  nameZh: string;
  wuxiaTitleZh: string;
  glyphs: Record<PieceColor, string>;
  skillNameZh: string;
  skillSubtitleZh: string;
  sealChar: string;
  captureDuration: number;
  shardCount: number;
  shardSpeed: number;
  shardGravityScale: number;
  directionalShatter: boolean;
  ringColor: number;
  ringMaxScale: number;
  doubleRing: boolean;
  shakeIntensity: number;
  sfx: PieceSfxSpec;
}

const PROFILES: Record<PieceType, PieceProfile> = {
  p: {
    type: 'p',
    nameZh: '兵',
    wuxiaTitleZh: '先鋒槍客',
    glyphs: { w: '♙', b: '♟' },
    skillNameZh: '回馬破甲槍',
    skillSubtitleZh: '疾步踏影・連環三槍貫長虹',
    sealChar: '破',
    captureDuration: 1.48,
    shardCount: 28,
    shardSpeed: 4.6,
    shardGravityScale: 1.0,
    directionalShatter: true,
    ringColor: 0xe6f2ff,
    ringMaxScale: 2.5,
    doubleRing: false,
    shakeIntensity: 0.18,
    sfx: {
      bassStart: 260,
      bassEnd: 75,
      bassDuration: 0.24,
      bassVol: 0.36,
      noiseDuration: 0.22,
      noiseFreq: 1800,
      noiseVol: 0.32,
      chord: [520, 680],
      chordDelay: 0.02,
      chordDuration: 0.3,
      chordVol: 0.1,
    },
  },
  n: {
    type: 'n',
    nameZh: '騎士',
    wuxiaTitleZh: '鐵騎遊俠',
    glyphs: { w: '♘', b: '♞' },
    skillNameZh: '踏雲奔雷槍',
    skillSubtitleZh: '輕功騰空・駿馬奔雷穿雲破',
    sealChar: '馳',
    captureDuration: 1.62,
    shardCount: 34,
    shardSpeed: 5.4,
    shardGravityScale: 1.0,
    directionalShatter: false,
    ringColor: 0xffae66,
    ringMaxScale: 2.7,
    doubleRing: true,
    shakeIntensity: 0.26,
    sfx: {
      bassStart: 180,
      bassEnd: 48,
      bassDuration: 0.42,
      bassVol: 0.55,
      noiseDuration: 0.32,
      noiseFreq: 620,
      noiseVol: 0.42,
      chord: [293.66, 440, 587.33],
      chordDelay: 0.04,
      chordDuration: 0.48,
      chordVol: 0.14,
    },
  },
  b: {
    type: 'b',
    nameZh: '主教',
    wuxiaTitleZh: '奇門宗師',
    glyphs: { w: '♗', b: '♝' },
    skillNameZh: '太極八卦陣',
    skillSubtitleZh: '法杖定乾坤・陰陽天雷降魔',
    sealChar: '訣',
    captureDuration: 1.68,
    shardCount: 30,
    shardSpeed: 4.5,
    shardGravityScale: 0.45,
    directionalShatter: false,
    ringColor: 0x7fd4ff,
    ringMaxScale: 2.8,
    doubleRing: true,
    shakeIntensity: 0.2,
    sfx: {
      bassStart: 320,
      bassEnd: 110,
      bassDuration: 0.3,
      bassVol: 0.3,
      noiseDuration: 0.28,
      noiseFreq: 2800,
      noiseVol: 0.26,
      chord: [659.25, 987.77, 1318.5],
      chordDelay: 0,
      chordDuration: 0.55,
      chordVol: 0.18,
    },
  },
  r: {
    type: 'r',
    nameZh: '城堡',
    wuxiaTitleZh: '重鎚霸將',
    glyphs: { w: '♖', b: '♜' },
    skillNameZh: '泰山壓頂鎚',
    skillSubtitleZh: '千鈞墜勢・重鎚撼地裂山河',
    sealChar: '震',
    captureDuration: 1.58,
    shardCount: 38,
    shardSpeed: 5.6,
    shardGravityScale: 1.0,
    directionalShatter: true,
    ringColor: 0xff8b5a,
    ringMaxScale: 2.9,
    doubleRing: true,
    shakeIntensity: 0.32,
    sfx: {
      bassStart: 130,
      bassEnd: 38,
      bassDuration: 0.55,
      bassVol: 0.65,
      noiseDuration: 0.45,
      noiseFreq: 420,
      noiseVol: 0.5,
      secondaryNoise: { duration: 0.3, delay: 0.08, freq: 1100, vol: 0.25 },
    },
  },
  q: {
    type: 'q',
    nameZh: '皇后',
    wuxiaTitleZh: '絕世劍仙',
    glyphs: { w: '♕', b: '♛' },
    skillNameZh: '天女飛花劍舞',
    skillSubtitleZh: '凌波微步・萬劍歸宗絕殺陣',
    sealChar: '絕',
    captureDuration: 1.76,
    shardCount: 46,
    shardSpeed: 6.0,
    shardGravityScale: 1.0,
    directionalShatter: false,
    ringColor: 0xffcf70,
    ringMaxScale: 3.3,
    doubleRing: true,
    shakeIntensity: 0.32,
    sfx: {
      bassStart: 200,
      bassEnd: 42,
      bassDuration: 0.62,
      bassVol: 0.62,
      noiseDuration: 0.4,
      noiseFreq: 1400,
      noiseVol: 0.42,
      chord: [523.25, 659.25, 783.99, 1046.5],
      chordDelay: 0.02,
      chordDuration: 0.85,
      chordVol: 0.2,
    },
  },
  k: {
    type: 'k',
    nameZh: '國王',
    wuxiaTitleZh: '武林至尊',
    glyphs: { w: '♔', b: '♚' },
    skillNameZh: '皇極霸天斬',
    skillSubtitleZh: '君臨天下・一劍破萬法',
    sealChar: '斬',
    captureDuration: 1.66,
    shardCount: 36,
    shardSpeed: 5.0,
    shardGravityScale: 1.0,
    directionalShatter: true,
    ringColor: 0xffe49e,
    ringMaxScale: 3.0,
    doubleRing: true,
    shakeIntensity: 0.28,
    sfx: {
      bassStart: 160,
      bassEnd: 45,
      bassDuration: 0.55,
      bassVol: 0.58,
      noiseDuration: 0.35,
      noiseFreq: 900,
      noiseVol: 0.38,
      chord: [261.63, 392.0, 523.25],
      chordDelay: 0.05,
      chordDuration: 0.78,
      chordVol: 0.2,
    },
  },
};

export const ALL_PIECE_TYPES: PieceType[] = ['p', 'n', 'b', 'r', 'q', 'k'];

export function getPieceProfile(type: PieceType): PieceProfile {
  return PROFILES[type];
}

export function getPieceGlyph(color: PieceColor, type: PieceType): string {
  return PROFILES[type].glyphs[color];
}
