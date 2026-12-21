import type { AIRequest, AIResponse, PieceType } from '../types';
import { findBestMove, reviewGame } from './engine';

self.onmessage = (event: MessageEvent<AIRequest>) => {
  const req = event.data;

  if (req.type === 'review') {
    const report = reviewGame(req.moves, req.playerSide);
    const response: AIResponse = { type: 'review', id: req.id, report };
    self.postMessage(response);
    return;
  }

  const move = findBestMove(req.fen, req.difficulty);
  const response: AIResponse = {
    type: 'move',
    id: req.id,
    move: move
      ? { from: move.from, to: move.to, promotion: move.promotion as PieceType | undefined }
      : null,
  };
  self.postMessage(response);
};
