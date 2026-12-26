import './style.css';
import { Chess } from 'chess.js';
import { SoundEngine } from './audio/soundEngine';
import { findSquareOfPiece } from './chess/boardLayout';
import { ChessMatch, type MatchSnapshot, type MoveDescriptor } from './chess/chessMatch';
import { getPieceGlyph, getPieceProfile } from './chess/pieceProfile';
import { ChessScene } from './scene/chessScene';
import type {
  AIResponse,
  Difficulty,
  GameReviewReport,
  MoveQuality,
  PieceColor,
  PieceType,
} from './types';

const canvas = document.getElementById('scene') as HTMLCanvasElement;
const statusPill = document.getElementById('status-pill') as HTMLDivElement;
const statusDot = document.getElementById('status-dot') as HTMLSpanElement;
const statusText = document.getElementById('status-text') as HTMLSpanElement;
const btnBgm = document.getElementById('btn-bgm') as HTMLButtonElement;
const btnSfx = document.getElementById('btn-sfx') as HTMLButtonElement;
const btnFlip = document.getElementById('btn-flip') as HTMLButtonElement;
const btnUndo = document.getElementById('btn-undo') as HTMLButtonElement;
const btnReview = document.getElementById('btn-review') as HTMLButtonElement;
const btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;
const selectDifficulty = document.getElementById('select-difficulty') as HTMLSelectElement;
const selectSide = document.getElementById('select-side') as HTMLSelectElement;
const volumeSlider = document.getElementById('volume-slider') as HTMLInputElement;
const capturedByWhite = document.getElementById('captured-by-white') as HTMLDivElement;
const capturedByBlack = document.getElementById('captured-by-black') as HTMLDivElement;
const moveHistoryEl = document.getElementById('move-history') as HTMLDivElement;
const wuxiaCutin = document.getElementById('wuxia-cutin') as HTMLDivElement;
const wuxiaFlash = document.getElementById('wuxia-flash') as HTMLDivElement;
const wuxiaSeal = document.getElementById('wuxia-seal') as HTMLSpanElement;
const wuxiaSkillTitle = document.getElementById('wuxia-skill-title') as HTMLSpanElement;
const captureBannerIcon = document.getElementById('capture-banner-icon') as HTMLSpanElement;
const captureBannerText = document.getElementById('capture-banner-text') as HTMLDivElement;
const audioPrompt = document.getElementById('audio-prompt') as HTMLDivElement;
const promotionModal = document.getElementById('promotion-modal') as HTMLDivElement;
const gameoverModal = document.getElementById('gameover-modal') as HTMLDivElement;
const gameoverTitle = document.getElementById('gameover-title') as HTMLHeadingElement;
const gameoverDesc = document.getElementById('gameover-desc') as HTMLParagraphElement;
const btnReviewModal = document.getElementById('btn-review-modal') as HTMLButtonElement;
const btnPlayAgain = document.getElementById('btn-play-again') as HTMLButtonElement;
const reviewPanel = document.getElementById('review-panel') as HTMLElement;
const reviewSubtitle = document.getElementById('review-subtitle') as HTMLParagraphElement;
const reviewLoading = document.getElementById('review-loading') as HTMLDivElement;
const reviewBody = document.getElementById('review-body') as HTMLDivElement;
const reviewAccuracy = document.getElementById('review-accuracy') as HTMLSpanElement;
const cntBest = document.getElementById('cnt-best') as HTMLElement;
const cntInaccuracy = document.getElementById('cnt-inaccuracy') as HTMLElement;
const cntMistake = document.getElementById('cnt-mistake') as HTMLElement;
const cntBlunder = document.getElementById('cnt-blunder') as HTMLElement;
const reviewTip = document.getElementById('review-tip') as HTMLParagraphElement;
const reviewGraph = document.getElementById('review-graph') as unknown as SVGSVGElement;
const reviewCurrent = document.getElementById('review-current') as HTMLDivElement;
const reviewList = document.getElementById('review-list') as HTMLDivElement;
const btnCloseReview = document.getElementById('btn-close-review') as HTMLButtonElement;
const revStart = document.getElementById('rev-start') as HTMLButtonElement;
const revPrev = document.getElementById('rev-prev') as HTMLButtonElement;
const revNext = document.getElementById('rev-next') as HTMLButtonElement;
const revEnd = document.getElementById('rev-end') as HTMLButtonElement;
const revBlunder = document.getElementById('rev-blunder') as HTMLButtonElement;

const QUALITY_LABELS: Record<MoveQuality, string> = {
  best: '最佳',
  good: '不錯',
  inaccuracy: '不精確',
  mistake: '失誤',
  blunder: '大錯',
};

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

const match = new ChessMatch();
const scene = new ChessScene(canvas);
const sound = new SoundEngine();
const aiWorker = new Worker(new URL('./ai/worker.ts', import.meta.url), { type: 'module' });

let viewSide: PieceColor = 'w';
let bgmEnabled = true;
let sfxEnabled = true;
let bannerTimer: number | null = null;
let reviewMode = false;
let reviewRequestId = 0;
let currentReport: GameReviewReport | null = null;
let reviewIndex = 0;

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
  const sideLabel = color === 'w' ? '白方' : '黑方';

  wuxiaSeal.textContent = atk.sealChar;
  captureBannerIcon.textContent = getPieceGlyph(color, attacker);
  wuxiaSkillTitle.textContent = atk.skillNameZh;
  captureBannerText.textContent = `${sideLabel} ${atk.wuxiaTitleZh} · ${atk.skillSubtitleZh} ➔ 斬殺 ${vic.nameZh}`;

  wuxiaFlash.classList.remove('active');
  wuxiaCutin.classList.add('hidden');
  void wuxiaCutin.offsetWidth;
  wuxiaCutin.classList.remove('hidden');

  if (bannerTimer !== null) {
    window.clearTimeout(bannerTimer);
    bannerTimer = null;
  }
}

function hideCaptureBannerDelayed(delayMs = 360): void {
  if (bannerTimer !== null) window.clearTimeout(bannerTimer);
  bannerTimer = window.setTimeout(() => {
    wuxiaCutin.classList.add('hidden');
    bannerTimer = null;
  }, delayMs);
}

function triggerWuxiaImpactFlash(): void {
  wuxiaFlash.classList.remove('active');
  void wuxiaFlash.offsetWidth;
  wuxiaFlash.classList.add('active');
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
    onCaptureStart: () => {
      if (move.capturedType) {
        showCaptureBanner(move.attackerType, move.capturedType, move.attackerColor);
      }
    },
    onImpact: () => {
      if (move.capturedType) {
        sound.playCapture(move.attackerType);
        triggerWuxiaImpactFlash();
      }
    },
    onComplete: () => {
      if (move.capturedType) {
        hideCaptureBannerDelayed(360);
      } else {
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

function formatEval(cp: number): string {
  const pawns = cp / 100;
  return pawns > 0 ? `+${pawns.toFixed(1)}` : pawns.toFixed(1);
}

function renderReviewGraph(report: GameReviewReport): void {
  const w = 280;
  const h = 72;
  const points: number[] = [0, ...report.moves.map((m) => m.evalAfter)];
  const stepX = points.length > 1 ? w / (points.length - 1) : w;
  const toY = (cp: number) => h / 2 - (Math.max(-1000, Math.min(1000, cp)) / 1000) * (h * 0.44);

  const lineCoords = points.map((cp, i) => `${(i * stepX).toFixed(1)},${toY(cp).toFixed(1)}`).join(' ');
  const areaCoords = `0,${h / 2} ${lineCoords} ${w},${h / 2}`;
  const activeX = (reviewIndex * stepX).toFixed(1);

  reviewGraph.innerHTML = `
    <line x1="0" y1="${h / 2}" x2="${w}" y2="${h / 2}" stroke="rgba(255,255,255,0.22)" stroke-dasharray="3 3" />
    <polygon points="${areaCoords}" fill="rgba(228,193,122,0.18)" />
    <polyline points="${lineCoords}" fill="none" stroke="#f0d088" stroke-width="2" />
    <line x1="${activeX}" y1="0" x2="${activeX}" y2="${h}" stroke="#62d5a7" stroke-width="1.5" />
  `;
}

function selectReviewIndex(index: number): void {
  if (!currentReport) return;
  reviewIndex = Math.max(0, Math.min(currentReport.moves.length, index));

  if (reviewIndex === 0) {
    scene.syncBoard(new Chess(START_FEN));
    scene.setHighlights(null, [], null, null);
    reviewCurrent.textContent = '起始局面 — 使用下方按鈕或清單逐步檢討。';
  } else {
    const entry = currentReport.moves[reviewIndex - 1];
    const preview = new Chess(entry.fenAfter);
    const checkSq = preview.inCheck() ? findSquareOfPiece(preview.board(), 'k', preview.turn()) : null;
    scene.syncBoard(preview);
    scene.setHighlights(null, [], { from: entry.from, to: entry.to }, checkSq);

    const moveNo = Math.floor((entry.ply - 1) / 2) + 1;
    const sideLabel = entry.color === 'w' ? '白方' : '黑方';
    const qualityLabel = QUALITY_LABELS[entry.quality];
    const lossText = entry.loss > 0 ? `（損失 ${(entry.loss / 100).toFixed(1)}）` : '';
    const altText =
      entry.bestMove && entry.quality !== 'best'
        ? `<br/>建議改走：<b>${entry.bestMove.san}</b>（${getPieceProfile(entry.bestMove.piece).nameZh} ${entry.bestMove.from} → ${entry.bestMove.to}）`
        : '<br/>這是引擎評估的最佳走法！';

    reviewCurrent.innerHTML =
      `第 ${moveNo} 回合 · ${sideLabel} <b>${entry.san}</b> ` +
      `<span class="badge ${entry.quality}">${qualityLabel}</span>${lossText}` +
      `<br/>局面評估：${formatEval(entry.evalBefore)} → <b>${formatEval(entry.evalAfter)}</b>` +
      altText;
  }

  reviewList.querySelectorAll('.review-item').forEach((el, idx) => {
    el.classList.toggle('active', idx + 1 === reviewIndex);
  });
  const activeItem = reviewList.querySelector('.review-item.active');
  if (activeItem) {
    activeItem.scrollIntoView({ block: 'nearest' });
  }

  renderReviewGraph(currentReport);
}

function renderReviewReport(report: GameReviewReport): void {
  currentReport = report;
  reviewLoading.classList.add('hidden');
  reviewBody.classList.remove('hidden');

  const sideZh = report.playerSide === 'w' ? '白方' : '黑方';
  reviewSubtitle.textContent = `你的陣營：${sideZh} · 共 ${report.moves.length} 步`;
  reviewAccuracy.textContent = `${report.accuracy}%`;
  cntBest.textContent = String(report.counts.best);
  cntInaccuracy.textContent = String(report.counts.inaccuracy);
  cntMistake.textContent = String(report.counts.mistake);
  cntBlunder.textContent = String(report.counts.blunder);
  reviewTip.textContent = report.summaryTip;

  reviewList.innerHTML = '';
  report.moves.forEach((m, i) => {
    const btn = document.createElement('button');
    btn.className = 'review-item';
    const moveNo = Math.floor(i / 2) + 1;
    const prefix = m.color === 'w' ? `${moveNo}.` : `${moveNo}…`;
    const alt = m.bestMove && m.quality !== 'best' ? `改 ${m.bestMove.san}` : '';
    btn.innerHTML =
      `<span class="ply">${prefix}</span>` +
      `<span class="san">${m.san}</span>` +
      `<span class="alt">${alt}</span>` +
      `<span class="badge ${m.quality}">${QUALITY_LABELS[m.quality]}</span>`;
    btn.addEventListener('click', () => selectReviewIndex(i + 1));
    reviewList.appendChild(btn);
  });

  revBlunder.disabled = report.biggestBlunderPly === null;
  selectReviewIndex(report.biggestBlunderPly ?? report.moves.length);
}

function openReview(): void {
  const moves = match.getReviewMoves();
  if (moves.length === 0) return;

  reviewMode = true;
  currentReport = null;
  gameoverModal.classList.add('hidden');
  reviewPanel.classList.remove('hidden');
  reviewLoading.classList.remove('hidden');
  reviewBody.classList.add('hidden');
  reviewSubtitle.textContent = `正在分析 ${moves.length} 步棋...`;

  const id = ++reviewRequestId;
  aiWorker.postMessage({
    type: 'review',
    id,
    moves,
    playerSide: match.getPlayerSide(),
  });
}

function closeReview(): void {
  if (!reviewMode) return;
  reviewMode = false;
  reviewRequestId++;
  reviewPanel.classList.add('hidden');
  scene.syncBoard(match.getGame());
  renderHUD(match.getSnapshot());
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
      closeReview();
      promotionModal.classList.add('hidden');
      gameoverModal.classList.add('hidden');
      wuxiaCutin.classList.add('hidden');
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
  const data = event.data;
  if (data.type === 'review') {
    if (!reviewMode || data.id !== reviewRequestId) return;
    renderReviewReport(data.report);
    return;
  }
  handleActionResult(match.applyAIResponse(data));
};

scene.onSquareClick = (square) => {
  ensureAudioUnlocked();
  if (scene.isAnimating() || reviewMode) return;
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
  if (scene.isAnimating() || reviewMode) return;
  const res = match.undo();
  scene.syncBoard(match.getGame());
  handleActionResult(res);
});

btnReview.addEventListener('click', () => {
  if (reviewMode) closeReview();
  else openReview();
});

btnReviewModal.addEventListener('click', openReview);
btnCloseReview.addEventListener('click', closeReview);
revStart.addEventListener('click', () => selectReviewIndex(0));
revPrev.addEventListener('click', () => selectReviewIndex(reviewIndex - 1));
revNext.addEventListener('click', () => selectReviewIndex(reviewIndex + 1));
revEnd.addEventListener('click', () => {
  if (currentReport) selectReviewIndex(currentReport.moves.length);
});
revBlunder.addEventListener('click', () => {
  if (currentReport?.biggestBlunderPly !== null && currentReport?.biggestBlunderPly !== undefined) {
    selectReviewIndex(currentReport.biggestBlunderPly);
  }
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
