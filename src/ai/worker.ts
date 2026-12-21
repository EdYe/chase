import type { AIRequest, AIResponse, PieceType } from '../types';
import { findBestMove } from './engine';

self.onmessage = (event: MessageEvent<AIRequest>) => {
  const { id, fen, difficulty } = event.data;
  const move = findBestMove(fen, difficulty);
  const response: AIResponse = {
    id,
    move: move
      ? { from: move.from, to: move.to, promotion: move.promotion as PieceType | undefined }
      : null,
  };
  self.postMessage(response);
};
