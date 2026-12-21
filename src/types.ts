export type PieceColor = 'w' | 'b';
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
export type Difficulty = 1 | 2 | 3 | 4;

export type MoveQuality = 'best' | 'good' | 'inaccuracy' | 'mistake' | 'blunder';

export interface ReviewMoveInput {
  fenBefore: string;
  fenAfter: string;
  from: string;
  to: string;
  promotion?: PieceType;
  san: string;
  color: PieceColor;
  piece: PieceType;
}

export interface ReviewMoveEntry {
  ply: number;
  san: string;
  color: PieceColor;
  from: string;
  to: string;
  fenAfter: string;
  evalBefore: number;
  evalAfter: number;
  loss: number;
  quality: MoveQuality;
  bestMove: { from: string; to: string; san: string; piece: PieceType } | null;
}

export interface GameReviewReport {
  moves: ReviewMoveEntry[];
  playerSide: PieceColor;
  accuracy: number;
  avgLoss: number;
  counts: Record<MoveQuality, number>;
  biggestBlunderPly: number | null;
  summaryTip: string;
}

export type AIRequest =
  | { type: 'move'; id: number; fen: string; difficulty: Difficulty }
  | { type: 'review'; id: number; moves: ReviewMoveInput[]; playerSide: PieceColor };

export type AIResponse =
  | {
      type: 'move';
      id: number;
      move: { from: string; to: string; promotion?: PieceType } | null;
    }
  | {
      type: 'review';
      id: number;
      report: GameReviewReport;
    };
