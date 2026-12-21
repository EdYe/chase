import * as THREE from 'three';
import type { PieceColor, PieceType } from '../types';

export const SQUARE_SIZE = 1.05;
export const BOARD_SIZE = SQUARE_SIZE * 8;
export const BOARD_HALF = BOARD_SIZE / 2;
export const FILES = 'abcdefgh';

/**
 * Canonical vertical elevation stack (world Y coordinates) for every flat surface.
 * Kept in one module so coplanar Z-fighting bugs are impossible by construction.
 */
export const ELEVATIONS = {
  lawnTop: -0.62,
  mainWalkHeight: 0.12,
  mainWalkCenterY: -0.6,
  crossWalkCenterY: -0.605,
  terraceHeight: 0.28,
  terraceCenterY: -0.48,
  plinthHeight: 0.48,
  plinthCenterY: -0.34,
  labelY: -0.085,
  trimHeight: 0.1,
  trimCenterY: -0.07,
  tileHeight: 0.1,
  tileCenterY: -0.05,
  tileTopY: 0.0,
  highlightLastMoveY: 0.008,
  highlightSelectedY: 0.012,
  highlightCheckY: 0.014,
  highlightLegalY: 0.02,
} as const;

export function squareToIndices(square: string): { file: number; rank: number } {
  const file = FILES.indexOf(square[0]);
  const rank = parseInt(square[1], 10) - 1;
  return { file, rank };
}

export function indicesToSquare(file: number, rank: number): string {
  return `${FILES[file]}${rank + 1}`;
}

export function squareToWorld(square: string, y: number = ELEVATIONS.tileTopY): THREE.Vector3 {
  const { file, rank } = squareToIndices(square);
  const x = (file - 3.5) * SQUARE_SIZE;
  const z = (3.5 - rank) * SQUARE_SIZE;
  return new THREE.Vector3(x, y, z);
}

/**
 * Canonical facing yaw (radians) so White faces -Z (rank 8) and Black faces +Z (rank 1).
 */
export function facingYaw(color: PieceColor): number {
  return color === 'w' ? 0 : Math.PI;
}

export function findSquareOfPiece(
  board: Array<Array<{ type: PieceType; color: PieceColor } | null>>,
  type: PieceType,
  color: PieceColor,
): string | null {
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const p = board[r][f];
      if (p && p.type === type && p.color === color) {
        return indicesToSquare(f, 7 - r);
      }
    }
  }
  return null;
}
