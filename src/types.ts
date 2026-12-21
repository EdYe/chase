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
