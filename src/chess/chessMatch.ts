import { Chess, type Move, type Square } from 'chess.js';
import type {
  AIRequest,
  AIResponse,
  Difficulty,
  PieceColor,
  PieceType,
  ReviewMoveInput,
} from '../types';
import { findSquareOfPiece } from './boardLayout';

export interface MoveDescriptor {
  from: Square;
  to: Square;
  attackerType: PieceType;
  attackerColor: PieceColor;
  capturedType: PieceType | null;
  victimColor: PieceColor | null;
  capturedSquare: Square | null;
}

export interface LegalTarget {
  square: Square;
  isCapture: boolean;
}

export interface MatchSnapshot {
  turn: PieceColor;
  inCheck: boolean;
  isCheckmate: boolean;
  isDraw: boolean;
  isStalemate: boolean;
  isGameOver: boolean;
  winnerColor: PieceColor | null;
  selectedSquare: Square | null;
  legalTargets: LegalTarget[];
  lastMove: { from: string; to: string } | null;
  checkSquare: string | null;
  aiThinking: boolean;
  capturedByWhite: Array<{ type: PieceType; color: PieceColor }>;
  capturedByBlack: Array<{ type: PieceType; color: PieceColor }>;
  history: string[];
  playerSide: PieceColor;
  difficulty: Difficulty;
  promotionPending: boolean;
}

export type MatchActionResult =
  | { type: 'noop' }
  | { type: 'selection-changed' }
  | { type: 'promotion-needed'; from: Square; to: Square }
  | { type: 'moved'; move: MoveDescriptor }
  | { type: 'reset'; aiRequest: AIRequest | null };

export class ChessMatch {
  private readonly game = new Chess();
  private playerSide: PieceColor = 'w';
  private difficulty: Difficulty = 2;
  private selectedSquare: Square | null = null;
  private lastMove: { from: string; to: string } | null = null;
  private pendingPromotion: { from: Square; to: Square } | null = null;
  private aiRequestId = 0;
  private aiThinking = false;

  getBoard() {
    return this.game.board();
  }

  getGame(): Chess {
    return this.game;
  }

  getPlayerSide(): PieceColor {
    return this.playerSide;
  }

  setDifficulty(difficulty: Difficulty): void {
    this.difficulty = difficulty;
  }

  setPlayerSide(side: PieceColor): MatchActionResult {
    this.playerSide = side;
    return this.reset();
  }

  reset(): MatchActionResult {
    this.aiRequestId++;
    this.aiThinking = false;
    this.pendingPromotion = null;
    this.selectedSquare = null;
    this.lastMove = null;
    this.game.reset();

    return {
      type: 'reset',
      aiRequest: this.createAIRequestIfNeeded(),
    };
  }

  clickSquare(square: string): MatchActionResult {
    if (this.aiThinking || this.game.isGameOver()) return { type: 'noop' };
    if (this.game.turn() !== this.playerSide) return { type: 'noop' };
    if (this.pendingPromotion) return { type: 'noop' };

    const sq = square as Square;
    if (this.selectedSquare) {
      const legal = this.getLegalTargets(this.selectedSquare);
      if (legal.some((t) => t.square === sq)) {
        return this.tryPlayerMove(this.selectedSquare, sq);
      }
    }

    const piece = this.game.get(sq);
    if (piece && piece.color === this.playerSide) {
      this.selectedSquare = this.selectedSquare === sq ? null : sq;
    } else {
      this.selectedSquare = null;
    }
    return { type: 'selection-changed' };
  }

  choosePromotion(promotion: PieceType): MatchActionResult {
    if (!this.pendingPromotion) return { type: 'noop' };
    const { from, to } = this.pendingPromotion;
    this.pendingPromotion = null;
    return this.tryPlayerMove(from, to, promotion);
  }

  applyAIResponse(response: AIResponse): MatchActionResult {
    if (response.type !== 'move') return { type: 'noop' };
    if (response.id !== this.aiRequestId) return { type: 'noop' };
    this.aiThinking = false;

    if (!response.move || this.game.isGameOver()) {
      return { type: 'selection-changed' };
    }

    const applied = this.game.move({
      from: response.move.from,
      to: response.move.to,
      promotion: response.move.promotion ?? 'q',
    });
    if (!applied) {
      return { type: 'selection-changed' };
    }

    return {
      type: 'moved',
      move: this.toMoveDescriptor(applied),
    };
  }

  createAIRequestIfNeeded(): AIRequest | null {
    if (this.game.isGameOver() || this.game.turn() === this.playerSide) {
      return null;
    }
    this.aiThinking = true;
    return {
      type: 'move',
      id: ++this.aiRequestId,
      fen: this.game.fen(),
      difficulty: this.difficulty,
    };
  }

  getReviewMoves(): ReviewMoveInput[] {
    const history = this.game.history({ verbose: true });
    return history.map((m) => ({
      fenBefore: m.before,
      fenAfter: m.after,
      from: m.from,
      to: m.to,
      promotion: m.promotion as PieceType | undefined,
      san: m.san,
      color: m.color,
      piece: m.piece,
    }));
  }

  undo(): MatchActionResult {
    this.aiRequestId++;
    this.aiThinking = false;
    this.pendingPromotion = null;
    this.selectedSquare = null;

    this.game.undo();
    if (this.game.turn() !== this.playerSide) {
      this.game.undo();
    }

    const hist = this.game.history({ verbose: true });
    const prev = hist[hist.length - 1];
    this.lastMove = prev ? { from: prev.from, to: prev.to } : null;
    return { type: 'selection-changed' };
  }

  getSnapshot(): MatchSnapshot {
    const turn = this.game.turn();
    const inCheck = this.game.inCheck();
    const isCheckmate = this.game.isCheckmate();
    const isDraw = this.game.isDraw();
    const isStalemate = this.game.isStalemate();
    const isGameOver = this.game.isGameOver();
    const winnerColor: PieceColor | null = isCheckmate ? (turn === 'w' ? 'b' : 'w') : null;

    const capturedByWhite: Array<{ type: PieceType; color: PieceColor }> = [];
    const capturedByBlack: Array<{ type: PieceType; color: PieceColor }> = [];
    for (const move of this.game.history({ verbose: true })) {
      if (!move.captured) continue;
      const victimColor: PieceColor = move.color === 'w' ? 'b' : 'w';
      const entry = { type: move.captured as PieceType, color: victimColor };
      if (move.color === 'w') capturedByWhite.push(entry);
      else capturedByBlack.push(entry);
    }

    return {
      turn,
      inCheck,
      isCheckmate,
      isDraw,
      isStalemate,
      isGameOver,
      winnerColor,
      selectedSquare: this.selectedSquare,
      legalTargets: this.selectedSquare ? this.getLegalTargets(this.selectedSquare) : [],
      lastMove: this.lastMove,
      checkSquare: inCheck ? findSquareOfPiece(this.game.board(), 'k', turn) : null,
      aiThinking: this.aiThinking,
      capturedByWhite,
      capturedByBlack,
      history: this.game.history(),
      playerSide: this.playerSide,
      difficulty: this.difficulty,
      promotionPending: this.pendingPromotion !== null,
    };
  }

  private getLegalTargets(square: Square): LegalTarget[] {
    return this.game.moves({ square, verbose: true }).map((m) => ({
      square: m.to,
      isCapture: Boolean(m.captured),
    }));
  }

  private tryPlayerMove(from: Square, to: Square, promotion?: PieceType): MatchActionResult {
    if (!promotion) {
      const moves = this.game.moves({ square: from, verbose: true });
      if (moves.some((m) => m.to === to && Boolean(m.promotion))) {
        this.pendingPromotion = { from, to };
        return { type: 'promotion-needed', from, to };
      }
    }

    const move = this.game.move({ from, to, promotion: promotion ?? 'q' });
    if (!move) return { type: 'noop' };

    return {
      type: 'moved',
      move: this.toMoveDescriptor(move),
    };
  }

  private toMoveDescriptor(move: Move): MoveDescriptor {
    const capturedType = (move.captured as PieceType | undefined) ?? null;
    const victimColor: PieceColor | null = capturedType ? (move.color === 'w' ? 'b' : 'w') : null;
    let capturedSquare: Square | null = null;
    if (capturedType) {
      if (move.flags.includes('e')) {
        const file = move.to[0];
        const rank = move.color === 'w' ? parseInt(move.to[1], 10) - 1 : parseInt(move.to[1], 10) + 1;
        capturedSquare = `${file}${rank}` as Square;
      } else {
        capturedSquare = move.to;
      }
    }

    this.selectedSquare = null;
    this.lastMove = { from: move.from, to: move.to };

    return {
      from: move.from,
      to: move.to,
      attackerType: move.piece,
      attackerColor: move.color,
      capturedType,
      victimColor,
      capturedSquare,
    };
  }
}
