import * as THREE from 'three';
import type { PieceColor, PieceType } from '../types';

const WHITE_BODY = new THREE.MeshStandardMaterial({
  color: 0xf4ede0,
  roughness: 0.24,
  metalness: 0.08,
});

const BLACK_BODY = new THREE.MeshStandardMaterial({
  color: 0x252a34,
  roughness: 0.26,
  metalness: 0.22,
});

const WHITE_TRIM = new THREE.MeshStandardMaterial({
  color: 0xd9b56c,
  roughness: 0.28,
  metalness: 0.78,
});

const BLACK_TRIM = new THREE.MeshStandardMaterial({
  color: 0xa88446,
  roughness: 0.3,
  metalness: 0.72,
});

export function getPiecePalette(color: PieceColor): { body: number; trim: number; accent: number } {
  if (color === 'w') {
    return { body: 0xf4ede0, trim: 0xd9b56c, accent: 0xffe8a3 };
  }
  return { body: 0x252a34, trim: 0xa88446, accent: 0xff7b66 };
}

function makeLathe(points: Array<[number, number]>, material: THREE.Material, segments = 32): THREE.Mesh {
  const vecs = points.map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(vecs, segments);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function addTrimRing(parent: THREE.Group, radius: number, tube: number, y: number, material: THREE.Material): void {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 12, 32), material);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = y;
  ring.castShadow = true;
  ring.receiveShadow = true;
  parent.add(ring);
}

function buildPawn(body: THREE.Material, trim: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  g.add(
    makeLathe(
      [
        [0, 0],
        [0.34, 0],
        [0.34, 0.06],
        [0.29, 0.12],
        [0.24, 0.16],
        [0.16, 0.32],
        [0.11, 0.56],
        [0.18, 0.62],
        [0.12, 0.68],
        [0.08, 0.72],
        [0, 0.72],
      ],
      body,
    ),
  );
  addTrimRing(g, 0.25, 0.018, 0.14, trim);
  addTrimRing(g, 0.145, 0.016, 0.61, trim);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.165, 24, 20), body);
  head.position.y = 0.84;
  head.castShadow = true;
  head.receiveShadow = true;
  g.add(head);
  return g;
}

function buildRook(body: THREE.Material, trim: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  g.add(
    makeLathe(
      [
        [0, 0],
        [0.38, 0],
        [0.38, 0.08],
        [0.33, 0.15],
        [0.27, 0.2],
        [0.22, 0.42],
        [0.19, 0.72],
        [0.25, 0.8],
        [0.29, 0.84],
        [0.29, 1.0],
        [0.2, 1.0],
        [0.2, 0.88],
        [0, 0.88],
      ],
      body,
    ),
  );
  addTrimRing(g, 0.28, 0.02, 0.18, trim);
  addTrimRing(g, 0.27, 0.02, 0.81, trim);

  const count = 6;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.12), body);
    merlon.position.set(Math.cos(angle) * 0.23, 1.07, Math.sin(angle) * 0.23);
    merlon.rotation.y = -angle + Math.PI / 2;
    merlon.castShadow = true;
    merlon.receiveShadow = true;
    g.add(merlon);
  }
  return g;
}

function buildKnight(body: THREE.Material, trim: THREE.Material, color: PieceColor): THREE.Group {
  const g = new THREE.Group();
  g.add(
    makeLathe(
      [
        [0, 0],
        [0.38, 0],
        [0.38, 0.08],
        [0.33, 0.15],
        [0.28, 0.21],
        [0.22, 0.3],
        [0, 0.3],
      ],
      body,
    ),
  );
  addTrimRing(g, 0.29, 0.02, 0.18, trim);

  const shape = new THREE.Shape();
  shape.moveTo(-0.2, 0.26);
  shape.quadraticCurveTo(-0.28, 0.56, -0.14, 0.84);
  shape.quadraticCurveTo(-0.08, 1.02, 0.06, 1.12);
  shape.lineTo(0.02, 1.28);
  shape.lineTo(0.14, 1.16);
  shape.lineTo(0.22, 1.24);
  shape.lineTo(0.24, 1.06);
  shape.quadraticCurveTo(0.38, 0.96, 0.44, 0.78);
  shape.quadraticCurveTo(0.42, 0.68, 0.28, 0.72);
  shape.quadraticCurveTo(0.18, 0.76, 0.14, 0.66);
  shape.quadraticCurveTo(0.12, 0.48, 0.22, 0.26);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.035,
    bevelSegments: 4,
    curveSegments: 18,
  });
  geo.translate(0, 0, -0.11);

  const horse = new THREE.Mesh(geo, body);
  horse.rotation.y = color === 'w' ? Math.PI / 2 : -Math.PI / 2;
  horse.castShadow = true;
  horse.receiveShadow = true;
  g.add(horse);

  const mane = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.09), trim);
  mane.position.set(0, 0.84, color === 'w' ? 0.16 : -0.16);
  mane.rotation.x = color === 'w' ? -0.35 : 0.35;
  mane.castShadow = true;
  g.add(mane);

  return g;
}

function buildBishop(body: THREE.Material, trim: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  g.add(
    makeLathe(
      [
        [0, 0],
        [0.37, 0],
        [0.37, 0.08],
        [0.32, 0.14],
        [0.25, 0.19],
        [0.16, 0.46],
        [0.12, 0.76],
        [0.2, 0.82],
        [0.16, 0.88],
        [0.14, 0.92],
        [0.22, 1.08],
        [0.19, 1.24],
        [0.09, 1.38],
        [0.02, 1.42],
        [0, 1.42],
      ],
      body,
    ),
  );
  addTrimRing(g, 0.27, 0.018, 0.17, trim);
  addTrimRing(g, 0.18, 0.018, 0.82, trim);

  const sash = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.34, 0.36), trim);
  sash.position.set(0, 1.15, 0);
  sash.rotation.z = 0.58;
  sash.castShadow = true;
  g.add(sash);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 14), trim);
  finial.position.y = 1.46;
  finial.castShadow = true;
  g.add(finial);
  return g;
}

function buildQueen(body: THREE.Material, trim: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  g.add(
    makeLathe(
      [
        [0, 0],
        [0.41, 0],
        [0.41, 0.09],
        [0.35, 0.16],
        [0.28, 0.22],
        [0.18, 0.52],
        [0.14, 0.9],
        [0.23, 0.98],
        [0.17, 1.05],
        [0.15, 1.12],
        [0.27, 1.34],
        [0.2, 1.38],
        [0.14, 1.44],
        [0, 1.44],
      ],
      body,
    ),
  );
  addTrimRing(g, 0.3, 0.02, 0.2, trim);
  addTrimRing(g, 0.22, 0.02, 0.98, trim);
  addTrimRing(g, 0.24, 0.018, 1.34, trim);

  const spikes = 8;
  for (let i = 0; i < spikes; i++) {
    const angle = (i / spikes) * Math.PI * 2;
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 12), trim);
    pearl.position.set(Math.cos(angle) * 0.24, 1.43, Math.sin(angle) * 0.24);
    pearl.castShadow = true;
    g.add(pearl);
  }
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 20, 16), trim);
  orb.position.y = 1.54;
  orb.castShadow = true;
  g.add(orb);
  return g;
}

function buildKing(body: THREE.Material, trim: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  g.add(
    makeLathe(
      [
        [0, 0],
        [0.42, 0],
        [0.42, 0.1],
        [0.36, 0.17],
        [0.29, 0.24],
        [0.19, 0.58],
        [0.15, 1.0],
        [0.25, 1.08],
        [0.19, 1.16],
        [0.17, 1.24],
        [0.26, 1.44],
        [0.18, 1.52],
        [0.08, 1.56],
        [0, 1.56],
      ],
      body,
    ),
  );
  addTrimRing(g, 0.31, 0.022, 0.21, trim);
  addTrimRing(g, 0.24, 0.02, 1.08, trim);
  addTrimRing(g, 0.23, 0.02, 1.44, trim);

  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.32, 0.065), trim);
  crossV.position.y = 1.72;
  crossV.castShadow = true;
  g.add(crossV);

  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.065, 0.065), trim);
  crossH.position.y = 1.75;
  crossH.castShadow = true;
  g.add(crossH);

  return g;
}

export function createPieceMesh(type: PieceType, color: PieceColor): THREE.Group {
  const body = color === 'w' ? WHITE_BODY : BLACK_BODY;
  const trim = color === 'w' ? WHITE_TRIM : BLACK_TRIM;

  let group: THREE.Group;
  switch (type) {
    case 'p':
      group = buildPawn(body, trim);
      break;
    case 'r':
      group = buildRook(body, trim);
      break;
    case 'n':
      group = buildKnight(body, trim, color);
      break;
    case 'b':
      group = buildBishop(body, trim);
      break;
    case 'q':
      group = buildQueen(body, trim);
      break;
    case 'k':
      group = buildKing(body, trim);
      break;
  }

  group.userData = { pieceType: type, pieceColor: color };
  return group;
}
