export type PieceColor = 'w' | 'b';
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
export type Difficulty = 1 | 2 | 3 | 4;

export interface AIRequest {
  id: number;
  fen: string;
  difficulty: Difficulty;
}

export interface AIResponse {
  id: number;
  move: { from: string; to: string; promotion?: PieceType } | null;
}

export const PIECE_NAMES_ZH: Record<PieceType, string> = {
  p: '兵',
  n: '騎士',
  b: '主教',
  r: '城堡',
  q: '皇后',
  k: '國王',
};

export const PIECE_GLYPHS: Record<PieceColor, Record<PieceType, string>> = {
  w: { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' },
  b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' },
};

export const CAPTURE_DESCRIPTIONS: Record<PieceType, string> = {
  p: '長槍突刺・破盾',
  n: '騎槍躍空・重踏',
  b: '天罰聖光・十字裁決',
  r: '撼地重鎚・裂地',
  q: '星輝皇權・劍舞風暴',
  k: '王者巨劍・制裁斬',
};
