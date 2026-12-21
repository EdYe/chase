import './style.css';
import { SoundEngine } from './audio/soundEngine';
import { ChessMatch, type MatchSnapshot, type MoveDescriptor } from './chess/chessMatch';
import { getPieceGlyph, getPieceProfile } from './chess/pieceProfile';
import { ChessScene } from './scene/chessScene';
import type { AIResponse, Difficulty, PieceColor, PieceType } from './types';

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

const match = new ChessMatch();
const scene = new ChessScene(canvas);
const sound = new SoundEngine();
const aiWorker = new Worker(new URL('./ai/worker.ts', import.meta.url), { type: 'module' });

let viewSide: PieceColor = 'w';
let bgmEnabled = true;
let sfxEnabled = true;
let bannerTimer: number | null = null;

function ensureAudioUnlocked(): void {
  if (!sound.isUnlocked()) {
    sound.unlock();
    audioPrompt.classList.add('hidden');
  }
}

function renderHUD(snap: MatchSnapshot): void {
  scene.setHighlights(snap.selectedSquare, snap.legalTargets, snap.lastMove, snap.checkSquare);

  statusDot.className = `status-dot ${snap.turn === 'w' ? 'white' : 'black'}`;
  statusPill.classList.toggle('check', snap.inCheck);

  if (snap.isCheckmate) {
    const winner = snap.winnerColor === 'w' ? '白方' : '黑方';
    statusText.textContent = `將殺 · ${winner}獲勝`;
  } else if (snap.isDraw) {
    statusText.textContent = '和局';
  } else if (snap.aiThinking) {
    statusText.textContent = 'AI 思考中...';
  } else {
    const sideLabel = snap.turn === 'w' ? '白方' : '黑方';
    statusText.textContent = snap.inCheck ? `將軍！輪到${sideLabel}` : `輪到${sideLabel}`;
  }

  capturedByWhite.textContent = snap.capturedByWhite.map((p) => getPieceGlyph(p.color, p.type)).join('');
  capturedByBlack.textContent = snap.capturedByBlack.map((p) => getPieceGlyph(p.color, p.type)).join('');

  moveHistoryEl.innerHTML = '';
  for (let i = 0; i < snap.history.length; i += 2) {
    const num = document.createElement('span');
    num.className = 'num';
    num.textContent = `${Math.floor(i / 2) + 1}.`;
    const w = document.createElement('span');
    w.textContent = snap.history[i] ?? '';
    const b = document.createElement('span');
    b.textContent = snap.history[i + 1] ?? '';
    moveHistoryEl.append(num, w, b);
  }
  moveHistoryEl.scrollTop = moveHistoryEl.scrollHeight;
}

function showCaptureBanner(attacker: PieceType, victim: PieceType, color: PieceColor): void {
  const atk = getPieceProfile(attacker);
  const vic = getPieceProfile(victim);
  captureBannerIcon.textContent = getPieceGlyph(color, attacker);
  captureBannerText.textContent = `${atk.nameZh} · ${atk.skillNameZh} ${vic.nameZh}`;
  captureBanner.classList.remove('hidden');

  if (bannerTimer !== null) window.clearTimeout(bannerTimer);
  bannerTimer = window.setTimeout(() => {
    captureBanner.classList.add('hidden');
  }, 1650);
}

function showGameOverIfNeeded(snap: MatchSnapshot): void {
  if (!snap.isGameOver) return;

  if (snap.isCheckmate) {
    const playerWon = snap.winnerColor === snap.playerSide;
    gameoverTitle.textContent = playerWon ? '勝利！將殺對手' : '對局結束 · 落敗';
    gameoverDesc.textContent = `${snap.winnerColor === 'w' ? '白方' : '黑方'}成功完成將殺。`;
    sound.playGameOver(playerWon);
  } else {
    gameoverTitle.textContent = '和局';
    gameoverDesc.textContent = snap.isStalemate ? '雙方形成逼和。' : '棋局達成和局條件。';
    sound.playGameOver(false);
  }

  gameoverModal.classList.remove('hidden');
}

function animateMove(move: MoveDescriptor): void {
  renderHUD(match.getSnapshot());

  scene.animateMove({
    from: move.from,
    to: move.to,
    attackerType: move.attackerType,
    attackerColor: move.attackerColor,
    capturedSquare: move.capturedSquare,
    victimColor: move.victimColor,
    onImpact: () => {
      if (move.capturedType) {
        sound.playCapture(move.attackerType);
        showCaptureBanner(move.attackerType, move.capturedType, move.attackerColor);
      }
    },
    onComplete: () => {
      if (!move.capturedType) {
        sound.playMove();
      }
      scene.syncBoard(match.getGame());
      const snap = match.getSnapshot();
      renderHUD(snap);

      if (snap.inCheck && !snap.isCheckmate) {
        sound.playCheck();
      }

      if (snap.isGameOver) {
        showGameOverIfNeeded(snap);
        return;
      }

      const aiReq = match.createAIRequestIfNeeded();
      if (aiReq) {
        renderHUD(match.getSnapshot());
        aiWorker.postMessage(aiReq);
      }
    },
  });
}

function handleActionResult(result: ReturnType<ChessMatch['clickSquare']>): void {
  switch (result.type) {
    case 'noop':
      return;
    case 'selection-changed':
      renderHUD(match.getSnapshot());
      return;
    case 'promotion-needed':
      promotionModal.classList.remove('hidden');
      return;
    case 'moved':
      animateMove(result.move);
      return;
    case 'reset':
      promotionModal.classList.add('hidden');
      gameoverModal.classList.add('hidden');
      captureBanner.classList.add('hidden');
      scene.clearEffects();
      scene.syncBoard(match.getGame());
      viewSide = match.getPlayerSide();
      scene.setCameraForSide(viewSide);
      renderHUD(match.getSnapshot());
      if (result.aiRequest) {
        aiWorker.postMessage(result.aiRequest);
      }
      return;
  }
}

aiWorker.onmessage = (event: MessageEvent<AIResponse>) => {
  handleActionResult(match.applyAIResponse(event.data));
};

scene.onSquareClick = (square) => {
  ensureAudioUnlocked();
  if (scene.isAnimating()) return;
  handleActionResult(match.clickSquare(square));
};

promotionModal.querySelectorAll('button[data-promo]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const promo = (btn as HTMLButtonElement).dataset.promo as PieceType;
    promotionModal.classList.add('hidden');
    handleActionResult(match.choosePromotion(promo));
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
  const res = match.undo();
  scene.syncBoard(match.getGame());
  handleActionResult(res);
});

btnRestart.addEventListener('click', () => {
  ensureAudioUnlocked();
  handleActionResult(match.reset());
});

btnPlayAgain.addEventListener('click', () => {
  ensureAudioUnlocked();
  handleActionResult(match.reset());
});

selectDifficulty.addEventListener('change', () => {
  match.setDifficulty(parseInt(selectDifficulty.value, 10) as Difficulty);
});

selectSide.addEventListener('change', () => {
  handleActionResult(match.setPlayerSide(selectSide.value as PieceColor));
});

volumeSlider.addEventListener('input', () => {
  sound.setVolume(parseInt(volumeSlider.value, 10) / 100);
});

window.addEventListener('pointerdown', ensureAudioUnlocked, { once: true });

handleActionResult(match.reset());
