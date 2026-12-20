import './style.css';
import { Chess, type Move, type Square } from 'chess.js';
import { SoundEngine } from './audio/soundEngine';
import { ChessScene } from './scene/chessScene';
import {
  CAPTURE_DESCRIPTIONS,
  PIECE_GLYPHS,
  PIECE_NAMES_ZH,
  type AIRequest,
  type AIResponse,
  type Difficulty,
  type PieceColor,
  type PieceType,
} from './types';

const canvas = document.getElementById('scene') as HTMLCanvasElement;
const statusPill = document.getElementById('status-pill') as HTMLDivElement;
const statusDot = document.getElementById('status-dot') as HTMLSpanElement;
const statusText = document.getElementById('status-text') as HTMLSpanElement;
const btnBgm = document.getElementById('btn-bgm') as HTMLButtonElement;
const btnSfx = document.getElementById('btn-sfx') as HTMLButtonElement;
const btnFlip = document.getElementById('btn-flip') as HTMLButtonElement;
const btnUndo = document.getElementById('btn-undo') as HTMLButtonElement;
const btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;
const selectDifficulty = document.getElementById('select-difficulty') as HTMLSelectElement;
const selectSide = document.getElementById('select-side') as HTMLSelectElement;
const volumeSlider = document.getElementById('volume-slider') as HTMLInputElement;
const capturedByWhite = document.getElementById('captured-by-white') as HTMLDivElement;
const capturedByBlack = document.getElementById('captured-by-black') as HTMLDivElement;
const moveHistoryEl = document.getElementById('move-history') as HTMLDivElement;
const captureBanner = document.getElementById('capture-banner') as HTMLDivElement;
const captureBannerIcon = document.getElementById('capture-banner-icon') as HTMLSpanElement;
const captureBannerText = document.getElementById('capture-banner-text') as HTMLSpanElement;
const audioPrompt = document.getElementById('audio-prompt') as HTMLDivElement;
const promotionModal = document.getElementById('promotion-modal') as HTMLDivElement;
const gameoverModal = document.getElementById('gameover-modal') as HTMLDivElement;
const gameoverTitle = document.getElementById('gameover-title') as HTMLHeadingElement;
const gameoverDesc = document.getElementById('gameover-desc') as HTMLParagraphElement;
const btnPlayAgain = document.getElementById('btn-play-again') as HTMLButtonElement;

const game = new Chess();
const scene = new ChessScene(canvas);
const sound = new SoundEngine();
const aiWorker = new Worker(new URL('./ai/worker.ts', import.meta.url), { type: 'module' });

let playerSide: PieceColor = 'w';
let viewSide: PieceColor = 'w';
let difficulty: Difficulty = 2;
let selectedSquare: Square | null = null;
let lastMove: { from: string; to: string } | null = null;
let aiRequestId = 0;
let aiThinking = false;
let bgmEnabled = true;
let sfxEnabled = true;
let bannerTimer: number | null = null;
let pendingPromotion: { from: Square; to: Square } | null = null;

function ensureAudioUnlocked(): void {
  if (!sound.isUnlocked()) {
    sound.unlock();
    audioPrompt.classList.add('hidden');
  }
}

function findKingInCheck(): string | null {
  if (!game.inCheck()) return null;
  const turn = game.turn();
  const board = game.board();
  const files = 'abcdefgh';
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const p = board[r][f];
      if (p && p.type === 'k' && p.color === turn) {
        return `${files[f]}${8 - r}`;
      }
    }
  }
  return null;
}

function getLegalTargets(square: Square): Array<{ square: string; isCapture: boolean }> {
  const moves = game.moves({ square, verbose: true });
  return moves.map((m) => ({
    square: m.to,
    isCapture: Boolean(m.captured),
  }));
}

function updateHighlights(): void {
  const legal = selectedSquare ? getLegalTargets(selectedSquare) : [];
  scene.setHighlights(selectedSquare, legal, lastMove, findKingInCheck());
}

function updateStatusUI(): void {
  const turn = game.turn();
  statusDot.className = `status-dot ${turn === 'w' ? 'white' : 'black'}`;
  statusPill.classList.toggle('check', game.inCheck());

  if (game.isCheckmate()) {
    const winner = turn === 'w' ? '黑方' : '白方';
    statusText.textContent = `將殺 · ${winner}獲勝`;
    return;
  }
  if (game.isDraw()) {
    statusText.textContent = '和局';
    return;
  }
  if (aiThinking) {
    statusText.textContent = 'AI 思考中...';
    return;
  }
  const sideLabel = turn === 'w' ? '白方' : '黑方';
  statusText.textContent = game.inCheck() ? `將軍！輪到${sideLabel}` : `輪到${sideLabel}`;
}

function updateCapturedUI(): void {
  const history = game.history({ verbose: true });
  const byWhite: string[] = [];
  const byBlack: string[] = [];

  for (const move of history) {
    if (!move.captured) continue;
    const victimColor: PieceColor = move.color === 'w' ? 'b' : 'w';
    const glyph = PIECE_GLYPHS[victimColor][move.captured];
    if (move.color === 'w') byWhite.push(glyph);
    else byBlack.push(glyph);
  }

  capturedByWhite.textContent = byWhite.join('');
  capturedByBlack.textContent = byBlack.join('');
}

function updateHistoryUI(): void {
  const history = game.history();
  moveHistoryEl.innerHTML = '';
  for (let i = 0; i < history.length; i += 2) {
    const num = document.createElement('span');
    num.className = 'num';
    num.textContent = `${Math.floor(i / 2) + 1}.`;
    const w = document.createElement('span');
    w.textContent = history[i] ?? '';
    const b = document.createElement('span');
    b.textContent = history[i + 1] ?? '';
    moveHistoryEl.append(num, w, b);
  }
  moveHistoryEl.scrollTop = moveHistoryEl.scrollHeight;
}

function showCaptureBanner(attacker: PieceType, victim: PieceType, color: PieceColor): void {
  captureBannerIcon.textContent = PIECE_GLYPHS[color][attacker];
  captureBannerText.textContent = `${PIECE_NAMES_ZH[attacker]} · ${CAPTURE_DESCRIPTIONS[attacker]} ${PIECE_NAMES_ZH[victim]}`;
  captureBanner.classList.remove('hidden');

  if (bannerTimer !== null) window.clearTimeout(bannerTimer);
  bannerTimer = window.setTimeout(() => {
    captureBanner.classList.add('hidden');
  }, 1650);
}

function checkGameOver(): boolean {
  if (!game.isGameOver()) return false;

  if (game.isCheckmate()) {
    const winnerColor: PieceColor = game.turn() === 'w' ? 'b' : 'w';
    const playerWon = winnerColor === playerSide;
    gameoverTitle.textContent = playerWon ? '勝利！將殺對手' : '對局結束 · 落敗';
    gameoverDesc.textContent = `${winnerColor === 'w' ? '白方' : '黑方'}成功完成將殺。`;
    sound.playGameOver(playerWon);
  } else {
    gameoverTitle.textContent = '和局';
    gameoverDesc.textContent = game.isStalemate()
      ? '雙方形成逼和。'
      : '棋局達成和局條件。';
    sound.playGameOver(false);
  }

  gameoverModal.classList.remove('hidden');
  return true;
}

function executeMove(move: Move): void {
  const capturedType = move.captured as PieceType | undefined;
  const victimColor: PieceColor | null = capturedType ? (move.color === 'w' ? 'b' : 'w') : null;
  let capturedSquare: string | null = null;
  if (move.flags.includes('e')) {
    const file = move.to[0];
    const rank = move.color === 'w' ? parseInt(move.to[1], 10) - 1 : parseInt(move.to[1], 10) + 1;
    capturedSquare = `${file}${rank}`;
  }

  selectedSquare = null;
  lastMove = { from: move.from, to: move.to };
  updateHighlights();

  scene.animateMove({
    from: move.from,
    to: move.to,
    attackerType: move.piece,
    attackerColor: move.color,
    capturedSquare,
    victimColor,
    onImpact: () => {
      if (capturedType) {
        sound.playCapture(move.piece);
        showCaptureBanner(move.piece, capturedType, move.color);
      }
    },
    onComplete: () => {
      if (!capturedType) {
        sound.playMove();
      }
      scene.syncBoard(game);
      updateHighlights();
      updateCapturedUI();
      updateHistoryUI();
      updateStatusUI();

      if (game.inCheck() && !game.isCheckmate()) {
        sound.playCheck();
      }

      if (!checkGameOver() && game.turn() !== playerSide) {
        requestAIMove();
      }
    },
  });
}

function tryPlayerMove(from: Square, to: Square, promotion?: PieceType): void {
  if (!promotion) {
    const moves = game.moves({ square: from, verbose: true });
    const needsPromo = moves.some((m) => m.to === to && Boolean(m.promotion));
    if (needsPromo) {
      pendingPromotion = { from, to };
      promotionModal.classList.remove('hidden');
      return;
    }
  }

  const move = game.move({ from, to, promotion: promotion ?? 'q' });
  if (move) {
    executeMove(move);
  }
}

function requestAIMove(): void {
  if (game.isGameOver() || game.turn() === playerSide) return;
  aiThinking = true;
  updateStatusUI();

  const req: AIRequest = {
    id: ++aiRequestId,
    fen: game.fen(),
    difficulty,
  };
  aiWorker.postMessage(req);
}

aiWorker.onmessage = (event: MessageEvent<AIResponse>) => {
  const { id, move } = event.data;
  if (id !== aiRequestId) return;
  aiThinking = false;

  if (!move || game.isGameOver()) {
    updateStatusUI();
    return;
  }

  const applied = game.move({
    from: move.from,
    to: move.to,
    promotion: move.promotion ?? 'q',
  });
  if (applied) {
    executeMove(applied);
  } else {
    updateStatusUI();
  }
};

scene.onSquareClick = (square) => {
  ensureAudioUnlocked();
  if (scene.isAnimating() || aiThinking || game.isGameOver()) return;
  if (game.turn() !== playerSide) return;

  const sq = square as Square;
  if (selectedSquare) {
    const legal = getLegalTargets(selectedSquare);
    if (legal.some((t) => t.square === sq)) {
      tryPlayerMove(selectedSquare, sq);
      return;
    }
  }

  const piece = game.get(sq);
  if (piece && piece.color === playerSide) {
    selectedSquare = selectedSquare === sq ? null : sq;
  } else {
    selectedSquare = null;
  }
  updateHighlights();
};

function startNewGame(): void {
  aiRequestId++;
  aiThinking = false;
  pendingPromotion = null;
  selectedSquare = null;
  lastMove = null;
  promotionModal.classList.add('hidden');
  gameoverModal.classList.add('hidden');
  captureBanner.classList.add('hidden');

  game.reset();
  scene.clearEffects();
  scene.syncBoard(game);
  viewSide = playerSide;
  scene.setCameraForSide(viewSide);
  updateHighlights();
  updateCapturedUI();
  updateHistoryUI();
  updateStatusUI();

  if (game.turn() !== playerSide) {
    requestAIMove();
  }
}

promotionModal.querySelectorAll('button[data-promo]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const promo = (btn as HTMLButtonElement).dataset.promo as PieceType;
    promotionModal.classList.add('hidden');
    if (pendingPromotion) {
      const { from, to } = pendingPromotion;
      pendingPromotion = null;
      tryPlayerMove(from, to, promo);
    }
  });
});

btnBgm.addEventListener('click', () => {
  ensureAudioUnlocked();
  bgmEnabled = !bgmEnabled;
  sound.setBgmEnabled(bgmEnabled);
  btnBgm.classList.toggle('off', !bgmEnabled);
});

btnSfx.addEventListener('click', () => {
  ensureAudioUnlocked();
  sfxEnabled = !sfxEnabled;
  sound.setSfxEnabled(sfxEnabled);
  btnSfx.classList.toggle('off', !sfxEnabled);
});

btnFlip.addEventListener('click', () => {
  viewSide = viewSide === 'w' ? 'b' : 'w';
  scene.setCameraForSide(viewSide);
});

btnUndo.addEventListener('click', () => {
  if (scene.isAnimating()) return;
  aiRequestId++;
  aiThinking = false;
  selectedSquare = null;

  game.undo();
  if (game.turn() !== playerSide) {
    game.undo();
  }
  const hist = game.history({ verbose: true });
  const prev = hist[hist.length - 1];
  lastMove = prev ? { from: prev.from, to: prev.to } : null;

  scene.syncBoard(game);
  updateHighlights();
  updateCapturedUI();
  updateHistoryUI();
  updateStatusUI();
});

btnRestart.addEventListener('click', () => {
  ensureAudioUnlocked();
  startNewGame();
});

btnPlayAgain.addEventListener('click', () => {
  ensureAudioUnlocked();
  startNewGame();
});

selectDifficulty.addEventListener('change', () => {
  difficulty = parseInt(selectDifficulty.value, 10) as Difficulty;
});

selectSide.addEventListener('change', () => {
  playerSide = selectSide.value as PieceColor;
  startNewGame();
});

volumeSlider.addEventListener('input', () => {
  sound.setVolume(parseInt(volumeSlider.value, 10) / 100);
});

window.addEventListener('pointerdown', ensureAudioUnlocked, { once: true });

startNewGame();
