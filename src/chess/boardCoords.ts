import * as THREE from 'three';

export const SQUARE_SIZE = 1.05;
export const BOARD_SIZE = SQUARE_SIZE * 8;
export const BOARD_HALF = BOARD_SIZE / 2;

const FILES = 'abcdefgh';

export function squareToIndices(square: string): { file: number; rank: number } {
  const file = FILES.indexOf(square[0]);
  const rank = parseInt(square[1], 10) - 1;
  return { file, rank };
}

export function indicesToSquare(file: number, rank: number): string {
  return `${FILES[file]}${rank + 1}`;
}

export function squareToWorld(square: string, y = 0): THREE.Vector3 {
  const { file, rank } = squareToIndices(square);
  const x = (file - 3.5) * SQUARE_SIZE;
  const z = (3.5 - rank) * SQUARE_SIZE;
  return new THREE.Vector3(x, y, z);
}
