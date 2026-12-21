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
  glyphs: Record<PieceColor, string>;
  skillNameZh: string;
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
    glyphs: { w: '♙', b: '♟' },
    skillNameZh: '長槍突刺・破盾',
    captureDuration: 0.72,
    shardCount: 24,
    shardSpeed: 4.2,
    shardGravityScale: 1.0,
    directionalShatter: true,
    ringColor: 0xe6f2ff,
    ringMaxScale: 2.2,
    doubleRing: false,
    shakeIntensity: 0.14,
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
    glyphs: { w: '♘', b: '♞' },
    skillNameZh: '騎槍躍空・重踏',
    captureDuration: 0.85,
    shardCount: 30,
    shardSpeed: 5.0,
    shardGravityScale: 1.0,
    directionalShatter: false,
    ringColor: 0xffae66,
    ringMaxScale: 2.2,
    doubleRing: false,
    shakeIntensity: 0.24,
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
    glyphs: { w: '♗', b: '♝' },
    skillNameZh: '天罰聖光・十字裁決',
    captureDuration: 0.88,
    shardCount: 24,
    shardSpeed: 4.2,
    shardGravityScale: 0.45,
    directionalShatter: false,
    ringColor: 0x7fd4ff,
    ringMaxScale: 2.2,
    doubleRing: false,
    shakeIntensity: 0.14,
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
    glyphs: { w: '♖', b: '♜' },
    skillNameZh: '撼地重鎚・裂地',
    captureDuration: 0.78,
    shardCount: 34,
    shardSpeed: 5.3,
    shardGravityScale: 1.0,
    directionalShatter: true,
    ringColor: 0xff8b5a,
    ringMaxScale: 2.2,
    doubleRing: false,
    shakeIntensity: 0.28,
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
    glyphs: { w: '♕', b: '♛' },
    skillNameZh: '星輝皇權・劍舞風暴',
    captureDuration: 0.92,
    shardCount: 42,
    shardSpeed: 5.8,
    shardGravityScale: 1.0,
    directionalShatter: false,
    ringColor: 0xffcf70,
    ringMaxScale: 3.1,
    doubleRing: true,
    shakeIntensity: 0.3,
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
    glyphs: { w: '♔', b: '♚' },
    skillNameZh: '王者巨劍・制裁斬',
    captureDuration: 0.72,
    shardCount: 24,
    shardSpeed: 4.2,
    shardGravityScale: 1.0,
    directionalShatter: true,
    ringColor: 0xffe49e,
    ringMaxScale: 2.2,
    doubleRing: true,
    shakeIntensity: 0.22,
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
