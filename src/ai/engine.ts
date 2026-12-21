import { Chess, type Move } from 'chess.js';
import type {
  Difficulty,
  GameReviewReport,
  MoveQuality,
  PieceColor,
  PieceType,
  ReviewMoveEntry,
  ReviewMoveInput,
} from '../types';

const MATE_SCORE = 100000;
const INFINITY_SCORE = 1000000;

const PIECE_VALUES: Record<PieceType, number> = {
  p: 100,
  n: 320,
  b: 335,
  r: 500,
  q: 900,
  k: 20000,
};

const PST_MID: Record<PieceType, number[]> = {
  p: [
     0,  0,  0,  0,  0,  0,  0,  0,
    50, 50, 50, 50, 50, 50, 50, 50,
    10, 10, 20, 32, 32, 20, 10, 10,
     5,  5, 10, 27, 27, 10,  5,  5,
     0,  0,  0, 24, 24,  0,  0,  0,
     5, -5,-10,  0,  0,-10, -5,  5,
     5, 10, 10,-22,-22, 10, 10,  5,
     0,  0,  0,  0,  0,  0,  0,  0,
  ],
  n: [
   -50,-40,-30,-30,-30,-30,-40,-50,
   -40,-20,  0,  0,  0,  0,-20,-40,
   -30,  0, 12, 18, 18, 12,  0,-30,
   -30,  5, 18, 24, 24, 18,  5,-30,
   -30,  0, 16, 22, 22, 16,  0,-30,
   -30,  5, 10, 15, 15, 10,  5,-30,
   -40,-20,  0,  5,  5,  0,-20,-40,
   -50,-40,-30,-30,-30,-30,-40,-50,
  ],
  b: [
   -20,-10,-10,-10,-10,-10,-10,-20,
   -10,  0,  0,  0,  0,  0,  0,-10,
   -10,  0,  6, 12, 12,  6,  0,-10,
   -10,  6,  6, 12, 12,  6,  6,-10,
   -10,  0, 10, 12, 12, 10,  0,-10,
   -10, 10, 10, 10, 10, 10, 10,-10,
   -10,  8,  0,  0,  0,  0,  8,-10,
   -20,-10,-10,-10,-10,-10,-10,-20,
  ],
  r: [
     0,  0,  0,  0,  0,  0,  0,  0,
     6, 12, 12, 12, 12, 12, 12,  6,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
     0,  0,  2,  8,  8,  2,  0,  0,
  ],
  q: [
   -20,-10,-10, -5, -5,-10,-10,-20,
   -10,  0,  0,  0,  0,  0,  0,-10,
   -10,  0,  5,  5,  5,  5,  0,-10,
    -5,  0,  5,  5,  5,  5,  0, -5,
     0,  0,  5,  5,  5,  5,  0, -5,
   -10,  5,  5,  5,  5,  5,  0,-10,
   -10,  0,  5,  0,  0,  0,  0,-10,
   -20,-10,-10, -5, -5,-10,-10,-20,
  ],
  k: [
   -30,-40,-40,-50,-50,-40,-40,-30,
   -30,-40,-40,-50,-50,-40,-40,-30,
   -30,-40,-40,-50,-50,-40,-40,-30,
   -30,-40,-40,-50,-50,-40,-40,-30,
   -20,-30,-30,-40,-40,-30,-30,-20,
   -10,-20,-20,-20,-20,-20,-20,-10,
    20, 20,  0,  0,  0,  0, 20, 20,
    20, 32, 12,  0,  0, 12, 32, 20,
  ],
};

const KING_ENDGAME_PST: number[] = [
  -50,-40,-30,-20,-20,-30,-40,-50,
  -30,-20,-10,  0,  0,-10,-20,-30,
  -30,-10, 20, 30, 30, 20,-10,-30,
  -30,-10, 30, 40, 40, 30,-10,-30,
  -30,-10, 30, 40, 40, 30,-10,-30,
  -30,-10, 20, 30, 30, 20,-10,-30,
  -30,-30,  0,  0,  0,  0,-30,-30,
  -50,-30,-30,-30,-30,-30,-30,-50,
];

const PASSED_PAWN_BONUS = [0, 5, 10, 20, 35, 60, 100, 0];

const TT_EXACT = 0;
const TT_LOWER = 1;
const TT_UPPER = 2;

interface TTEntry {
  depth: number;
  score: number;
  flag: number;
  bestMove: string;
}

class SearchContext {
  readonly tt = new Map<string, TTEntry>();
  readonly killers = new Map<number, [string, string]>();
  readonly history = new Map<string, number>();
  nodes = 0;
  aborted = false;

  constructor(readonly deadline: number) {}

  checkTime(): void {
    if ((this.nodes & 2047) === 0 && performance.now() >= this.deadline) {
      this.aborted = true;
    }
  }

  recordKiller(ply: number, key: string): void {
    const existing = this.killers.get(ply);
    if (!existing) {
      this.killers.set(ply, [key, '']);
    } else if (existing[0] !== key) {
      this.killers.set(ply, [key, existing[0]]);
    }
  }

  recordHistory(key: string, depth: number): void {
    const prev = this.history.get(key) ?? 0;
    this.history.set(key, Math.min(20000, prev + depth * depth));
  }
}

function positionKey(game: Chess): string {
  const parts = game.fen().split(' ');
  return `${parts[0]} ${parts[1]} ${parts[2]} ${parts[3]}`;
}

function moveKey(move: Move): string {
  return `${move.from}${move.to}${move.promotion ?? ''}`;
}

function evaluateBoard(game: Chess): number {
  const board = game.board();
  let whiteMat = 0;
  let blackMat = 0;
  let whiteBishops = 0;
  let blackBishops = 0;
  let nonPawnMaterial = 0;

  const whitePawns: Array<{ r: number; c: number }> = [];
  const blackPawns: Array<{ r: number; c: number }> = [];

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;
      if (piece.type !== 'p' && piece.type !== 'k') {
        nonPawnMaterial += PIECE_VALUES[piece.type];
      }
      if (piece.type === 'b') {
        if (piece.color === 'w') whiteBishops++;
        else blackBishops++;
      } else if (piece.type === 'p') {
        if (piece.color === 'w') whitePawns.push({ r, c });
        else blackPawns.push({ r, c });
      }
    }
  }

  const isEndgame = nonPawnMaterial <= 2600;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;
      const base = PIECE_VALUES[piece.type];
      const idx = piece.color === 'w' ? r * 8 + c : (7 - r) * 8 + c;
      const pst =
        piece.type === 'k' && isEndgame
          ? KING_ENDGAME_PST[idx]
          : PST_MID[piece.type][idx];

      if (piece.color === 'w') whiteMat += base + pst;
      else blackMat += base + pst;
    }
  }

  if (whiteBishops >= 2) whiteMat += 35;
  if (blackBishops >= 2) blackMat += 35;

  // Passed pawn bonus
  for (const wp of whitePawns) {
    const blocked = blackPawns.some((bp) => Math.abs(bp.c - wp.c) <= 1 && bp.r < wp.r);
    if (!blocked) {
      whiteMat += PASSED_PAWN_BONUS[7 - wp.r];
    }
  }
  for (const bp of blackPawns) {
    const blocked = whitePawns.some((wp) => Math.abs(wp.c - bp.c) <= 1 && wp.r > bp.r);
    if (!blocked) {
      blackMat += PASSED_PAWN_BONUS[bp.r];
    }
  }

  const score = whiteMat - blackMat;
  return game.turn() === 'w' ? score : -score;
}

function orderMoves(
  moves: Move[],
  ttBestMove: string | null,
  ply: number,
  ctx: SearchContext,
): void {
  const killers = ctx.killers.get(ply);
  moves.sort((a, b) => scoreMove(b, ttBestMove, killers, ctx) - scoreMove(a, ttBestMove, killers, ctx));
}

function scoreMove(
  move: Move,
  ttBestMove: string | null,
  killers: [string, string] | undefined,
  ctx: SearchContext,
): number {
  const k = moveKey(move);
  if (ttBestMove && k === ttBestMove) return 1000000;

  let s = 0;
  if (move.captured) {
    s += 100000 + 10 * PIECE_VALUES[move.captured] - PIECE_VALUES[move.piece];
  }
  if (move.promotion) {
    s += 80000 + PIECE_VALUES[move.promotion];
  }
  if (!move.captured) {
    if (killers) {
      if (k === killers[0]) s += 50000;
      else if (k === killers[1]) s += 40000;
    }
    s += ctx.history.get(k) ?? 0;
  }
  if (move.san.includes('+')) s += 300;
  return s;
}

function quiescence(
  game: Chess,
  alpha: number,
  beta: number,
  ply: number,
  ctx: SearchContext,
  maxQDepth: number,
): number {
  ctx.nodes++;
  ctx.checkTime();
  if (ctx.aborted) return 0;

  const inCheck = game.inCheck();
  if (game.isCheckmate()) return -MATE_SCORE + ply;
  if (game.isDraw()) return 0;

  if (!inCheck) {
    const standPat = evaluateBoard(game);
    if (standPat >= beta) return beta;
    if (standPat > alpha) alpha = standPat;
    if (maxQDepth <= 0) return standPat;
  }

  const allMoves = game.moves({ verbose: true });
  const candidates = inCheck
    ? allMoves
    : allMoves.filter((m) => Boolean(m.captured) || Boolean(m.promotion));

  if (candidates.length === 0) {
    return inCheck ? -MATE_SCORE + ply : evaluateBoard(game);
  }

  orderMoves(candidates, null, ply, ctx);

  for (const move of candidates) {
    game.move(move);
    const score = -quiescence(game, -beta, -alpha, ply + 1, ctx, maxQDepth - 1);
    game.undo();

    if (ctx.aborted) return 0;
    if (score >= beta) return beta;
    if (score > alpha) alpha = score;
  }

  return alpha;
}

function negamax(
  game: Chess,
  depth: number,
  alpha: number,
  beta: number,
  ply: number,
  ctx: SearchContext,
  useQuiescence: boolean,
): number {
  ctx.nodes++;
  ctx.checkTime();
  if (ctx.aborted) return 0;

  if (ply > 0 && game.isDraw()) return 0;

  const alphaOrig = alpha;
  const key = positionKey(game);
  const ttEntry = ctx.tt.get(key);
  let ttBestMove: string | null = null;

  if (ttEntry) {
    ttBestMove = ttEntry.bestMove;
    if (ttEntry.depth >= depth && ply > 0) {
      let ttScore = ttEntry.score;
      if (ttScore > MATE_SCORE - 100) ttScore -= ply;
      else if (ttScore < -MATE_SCORE + 100) ttScore += ply;

      if (ttEntry.flag === TT_EXACT) return ttScore;
      if (ttEntry.flag === TT_LOWER && ttScore > alpha) alpha = ttScore;
      else if (ttEntry.flag === TT_UPPER && ttScore < beta) beta = ttScore;
      if (alpha >= beta) return ttScore;
    }
  }

  const inCheck = game.inCheck();
  // Check extension when in check near the leaves
  const effDepth = inCheck && depth === 0 && useQuiescence ? 1 : depth;

  if (effDepth <= 0) {
    return useQuiescence
      ? quiescence(game, alpha, beta, ply, ctx, 4)
      : evaluateBoard(game);
  }

  const moves = game.moves({ verbose: true });
  if (moves.length === 0) {
    return inCheck ? -MATE_SCORE + ply : 0;
  }

  orderMoves(moves, ttBestMove, ply, ctx);

  let bestScore = -INFINITY_SCORE;
  let bestMoveKey = moveKey(moves[0]);

  for (const move of moves) {
    game.move(move);
    const score = -negamax(game, effDepth - 1, -beta, -alpha, ply + 1, ctx, useQuiescence);
    game.undo();

    if (ctx.aborted) return 0;

    if (score > bestScore) {
      bestScore = score;
      bestMoveKey = moveKey(move);
    }
    if (score > alpha) {
      alpha = score;
    }
    if (alpha >= beta) {
      if (!move.captured && !move.promotion) {
        const mk = moveKey(move);
        ctx.recordKiller(ply, mk);
        ctx.recordHistory(mk, effDepth);
      }
      break;
    }
  }

  let flag = TT_EXACT;
  if (bestScore <= alphaOrig) flag = TT_UPPER;
  else if (bestScore >= beta) flag = TT_LOWER;

  let storedScore = bestScore;
  if (storedScore > MATE_SCORE - 100) storedScore += ply;
  else if (storedScore < -MATE_SCORE + 100) storedScore -= ply;

  if (ctx.tt.size < 120000) {
    ctx.tt.set(key, { depth: effDepth, score: storedScore, flag, bestMove: bestMoveKey });
  }

  return bestScore;
}

interface SearchConfig {
  maxDepth: number;
  timeBudgetMs: number;
  useQuiescence: boolean;
  jitter: number;
}

const DIFFICULTY_CONFIG: Record<Difficulty, SearchConfig> = {
  1: { maxDepth: 1, timeBudgetMs: 400, useQuiescence: false, jitter: 120 },
  2: { maxDepth: 3, timeBudgetMs: 650, useQuiescence: true, jitter: 22 },
  3: { maxDepth: 4, timeBudgetMs: 1400, useQuiescence: true, jitter: 0 },
  4: { maxDepth: 6, timeBudgetMs: 3600, useQuiescence: true, jitter: 0 },
};

export function findBestMove(fen: string, difficulty: Difficulty): Move | null {
  return searchPosition(fen, DIFFICULTY_CONFIG[difficulty] ?? DIFFICULTY_CONFIG[2]).move;
}

const REVIEW_SEARCH_CONFIG: SearchConfig = {
  maxDepth: 3,
  timeBudgetMs: 260,
  useQuiescence: true,
  jitter: 0,
};

function searchPosition(
  fen: string,
  cfg: SearchConfig,
): { move: Move | null; score: number } {
  const game = new Chess(fen);
  const rootMoves = game.moves({ verbose: true });
  if (rootMoves.length === 0) {
    if (game.isCheckmate()) return { move: null, score: -MATE_SCORE };
    return { move: null, score: 0 };
  }
  if (rootMoves.length === 1) {
    game.move(rootMoves[0]);
    const evalScore = -evaluateBoard(game);
    return { move: rootMoves[0], score: evalScore };
  }

  const ctx = new SearchContext(performance.now() + cfg.timeBudgetMs);

  let bestMove = rootMoves[0];
  let bestScore = evaluateBoard(game);
  let bestMoveKey = moveKey(bestMove);

  for (let depth = 1; depth <= cfg.maxDepth; depth++) {
    orderMoves(rootMoves, bestMoveKey, 0, ctx);

    let iterBestMove = rootMoves[0];
    let iterBestScore = -INFINITY_SCORE;
    let alpha = -INFINITY_SCORE;
    const beta = INFINITY_SCORE;

    for (const move of rootMoves) {
      game.move(move);
      let score = -negamax(game, depth - 1, -beta, -alpha, 1, ctx, cfg.useQuiescence);
      game.undo();

      if (ctx.aborted) break;

      if (cfg.jitter > 0 && depth === cfg.maxDepth) {
        score += (Math.random() - 0.5) * cfg.jitter;
      }

      if (score > iterBestScore) {
        iterBestScore = score;
        iterBestMove = move;
      }
      if (score > alpha) {
        alpha = score;
      }
    }

    if (ctx.aborted) {
      break;
    }

    bestMove = iterBestMove;
    bestScore = iterBestScore;
    bestMoveKey = moveKey(bestMove);

    if (iterBestScore >= MATE_SCORE - 20) {
      break;
    }
  }

  return { move: bestMove, score: bestScore };
}

function classifyLoss(loss: number, matchedBest: boolean): MoveQuality {
  if (matchedBest || loss <= 15) return 'best';
  if (loss <= 60) return 'good';
  if (loss <= 150) return 'inaccuracy';
  if (loss <= 300) return 'mistake';
  return 'blunder';
}

function toWhitePerspective(scoreForSide: number, sideToMove: PieceColor): number {
  return sideToMove === 'w' ? scoreForSide : -scoreForSide;
}

function clampEvalForDisplay(cp: number): number {
  if (cp > MATE_SCORE - 200) return 1500;
  if (cp < -MATE_SCORE + 200) return -1500;
  return Math.max(-1500, Math.min(1500, cp));
}

function buildSummaryTip(
  counts: Record<MoveQuality, number>,
  avgLoss: number,
  biggestBlunder: ReviewMoveEntry | null,
): string {
  if (counts.blunder > 0 && biggestBlunder) {
    const moveNo = Math.floor((biggestBlunder.ply - 1) / 2) + 1;
    const alt = biggestBlunder.bestMove ? `，改走 ${biggestBlunder.bestMove.san} 會更穩` : '';
    return `本局關鍵轉折在第 ${moveNo} 回合（${biggestBlunder.san}）${alt}。落子前先確認對手下一手是否有將軍或吃子。`;
  }
  if (counts.mistake > 0) {
    return `整體判斷不錯，只有 ${counts.mistake} 次較明顯失誤。點擊右側標記「失誤」的回合，比較建議走法。`;
  }
  if (avgLoss <= 30) {
    return '非常紮實的一局，幾乎沒有明顯漏洞。可以試著挑戰更高難度！';
  }
  return `有 ${counts.inaccuracy} 次不精確著手，試著在前中盤多控制中心格與保護無守備的棋子。`;
}

export function reviewGame(moves: ReviewMoveInput[], playerSide: PieceColor): GameReviewReport {
  const counts: Record<MoveQuality, number> = {
    best: 0,
    good: 0,
    inaccuracy: 0,
    mistake: 0,
    blunder: 0,
  };

  const reviewed: ReviewMoveEntry[] = [];
  let totalPlayerLoss = 0;
  let playerMoveCount = 0;
  let biggestBlunder: ReviewMoveEntry | null = null;

  for (let i = 0; i < moves.length; i++) {
    const m = moves[i];
    const before = searchPosition(m.fenBefore, REVIEW_SEARCH_CONFIG);
    const afterResp = searchPosition(m.fenAfter, {
      ...REVIEW_SEARCH_CONFIG,
      maxDepth: 2,
      timeBudgetMs: 140,
    });

    const evalBeforeSide = before.score;
    const evalAfterSide = -afterResp.score;
    const matchedBest = Boolean(
      before.move && before.move.from === m.from && before.move.to === m.to,
    );
    const rawLoss = matchedBest ? 0 : Math.max(0, evalBeforeSide - evalAfterSide);
    const clampedLoss = Math.min(1200, rawLoss);
    const quality = classifyLoss(clampedLoss, matchedBest);

    const evalBeforeWhite = clampEvalForDisplay(toWhitePerspective(evalBeforeSide, m.color));
    const afterTurn: PieceColor = m.color === 'w' ? 'b' : 'w';
    const evalAfterWhite = clampEvalForDisplay(toWhitePerspective(afterResp.score, afterTurn));

    const entry: ReviewMoveEntry = {
      ply: i + 1,
      san: m.san,
      color: m.color,
      from: m.from,
      to: m.to,
      fenAfter: m.fenAfter,
      evalBefore: evalBeforeWhite,
      evalAfter: evalAfterWhite,
      loss: Math.round(clampedLoss),
      quality,
      bestMove: before.move
        ? {
            from: before.move.from,
            to: before.move.to,
            san: before.move.san,
            piece: before.move.piece,
          }
        : null,
    };

    reviewed.push(entry);

    if (m.color === playerSide) {
      counts[quality]++;
      playerMoveCount++;
      totalPlayerLoss += Math.min(500, clampedLoss);
      if (!biggestBlunder || entry.loss > biggestBlunder.loss) {
        if (entry.quality === 'blunder' || entry.quality === 'mistake') {
          biggestBlunder = entry;
        }
      }
    }
  }

  const avgLoss = playerMoveCount > 0 ? Math.round(totalPlayerLoss / playerMoveCount) : 0;
  const accuracy =
    playerMoveCount > 0
      ? Math.max(5, Math.min(100, Math.round(103.16 * Math.exp(-0.0085 * avgLoss))))
      : 100;

  return {
    moves: reviewed,
    playerSide,
    accuracy,
    avgLoss,
    counts,
    biggestBlunderPly: biggestBlunder ? biggestBlunder.ply : null,
    summaryTip: buildSummaryTip(counts, avgLoss, biggestBlunder),
  };
}
