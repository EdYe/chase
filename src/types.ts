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
  p: '突刺斬破',
  n: '躍空鐵蹄重擊',
  b: '斜線光刃裁決',
  r: '城牆衝撞粉碎',
  q: '皇權震盪毀滅',
  k: '王者裁定鎮壓',
};
