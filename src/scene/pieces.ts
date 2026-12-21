import * as THREE from 'three';
import { facingYaw } from '../chess/boardLayout';
import type { PieceColor, PieceType } from '../types';

interface FactionMats {
  armor: THREE.MeshStandardMaterial;
  robe: THREE.MeshStandardMaterial;
  skin: THREE.MeshStandardMaterial;
  trim: THREE.MeshStandardMaterial;
  cape: THREE.MeshStandardMaterial;
  metal: THREE.MeshStandardMaterial;
  gem: THREE.MeshStandardMaterial;
  horse: THREE.MeshStandardMaterial;
  pedestal: THREE.MeshStandardMaterial;
}

function makeMats(color: PieceColor): FactionMats {
  if (color === 'w') {
    return {
      armor: new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.28, metalness: 0.16 }),
      robe: new THREE.MeshStandardMaterial({ color: 0xe8edf7, roughness: 0.58, metalness: 0.04 }),
      skin: new THREE.MeshStandardMaterial({ color: 0xf2ccb0, roughness: 0.55, metalness: 0.02 }),
      trim: new THREE.MeshStandardMaterial({ color: 0xe0b963, roughness: 0.26, metalness: 0.82 }),
      cape: new THREE.MeshStandardMaterial({ color: 0x26549c, roughness: 0.62, metalness: 0.06, side: THREE.DoubleSide }),
      metal: new THREE.MeshStandardMaterial({ color: 0xdce4ee, roughness: 0.22, metalness: 0.86 }),
      gem: new THREE.MeshStandardMaterial({ color: 0x4cc9ff, emissive: 0x165e8a, emissiveIntensity: 0.45, roughness: 0.15, metalness: 0.2 }),
      horse: new THREE.MeshStandardMaterial({ color: 0xf3eee6, roughness: 0.48, metalness: 0.05 }),
      pedestal: new THREE.MeshStandardMaterial({ color: 0xede5d5, roughness: 0.3, metalness: 0.1 }),
    };
  }
  return {
    armor: new THREE.MeshStandardMaterial({ color: 0x2a2f3a, roughness: 0.32, metalness: 0.38 }),
    robe: new THREE.MeshStandardMaterial({ color: 0x252832, roughness: 0.62, metalness: 0.08 }),
    skin: new THREE.MeshStandardMaterial({ color: 0xd9b092, roughness: 0.58, metalness: 0.02 }),
    trim: new THREE.MeshStandardMaterial({ color: 0xc2934b, roughness: 0.3, metalness: 0.8 }),
    cape: new THREE.MeshStandardMaterial({ color: 0x8f2431, roughness: 0.62, metalness: 0.08, side: THREE.DoubleSide }),
    metal: new THREE.MeshStandardMaterial({ color: 0x6f7784, roughness: 0.28, metalness: 0.84 }),
    gem: new THREE.MeshStandardMaterial({ color: 0xff5e5b, emissive: 0x7d141b, emissiveIntensity: 0.5, roughness: 0.15, metalness: 0.2 }),
    horse: new THREE.MeshStandardMaterial({ color: 0x3b2e2a, roughness: 0.52, metalness: 0.06 }),
    pedestal: new THREE.MeshStandardMaterial({ color: 0x22262f, roughness: 0.34, metalness: 0.2 }),
  };
}

const WHITE_MATS = makeMats('w');
const BLACK_MATS = makeMats('b');

export function getPiecePalette(color: PieceColor): { body: number; trim: number; accent: number } {
  if (color === 'w') {
    return { body: 0xf4efe4, trim: 0xe0b963, accent: 0x4cc9ff };
  }
  return { body: 0x2a2f3a, trim: 0xc2934b, accent: 0xff5e5b };
}

function shadow<T extends THREE.Object3D>(obj: T): T {
  obj.castShadow = true;
  obj.receiveShadow = true;
  return obj;
}

function addPedestal(parent: THREE.Group, m: FactionMats, radius = 0.36): number {
  const base = shadow(new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.9, radius, 0.09, 28), m.pedestal));
  base.position.y = 0.045;
  parent.add(base);

  const ring = shadow(new THREE.Mesh(new THREE.TorusGeometry(radius * 0.9, 0.018, 10, 28), m.trim));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.09;
  parent.add(ring);

  return 0.095;
}

function addHead(parent: THREE.Group, m: FactionMats, y: number, radius = 0.11): THREE.Group {
  const headGroup = new THREE.Group();
  headGroup.position.set(0, y, 0);

  const head = shadow(new THREE.Mesh(new THREE.SphereGeometry(radius, 20, 16), m.skin));
  headGroup.add(head);

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1b1e26 });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.13, 8, 8), eyeMat);
    eye.position.set(side * radius * 0.34, radius * 0.08, -radius * 0.88);
    headGroup.add(eye);
  }

  parent.add(headGroup);
  return headGroup;
}

function buildPawn(m: FactionMats): THREE.Group {
  const g = new THREE.Group();
  const y0 = addPedestal(g, m, 0.32);

  // Legs
  for (const side of [-1, 1]) {
    const leg = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.24, 10), m.armor));
    leg.position.set(side * 0.08, y0 + 0.12, 0);
    g.add(leg);
  }

  // Tunic / torso
  const torso = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.34, 14), m.cape));
  torso.position.y = y0 + 0.38;
  g.add(torso);

  const belt = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.018, 8, 20), m.trim));
  belt.rotation.x = Math.PI / 2;
  belt.position.y = y0 + 0.29;
  g.add(belt);

  // Shoulders
  for (const side of [-1, 1]) {
    const pauldron = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), m.armor));
    pauldron.position.set(side * 0.15, y0 + 0.52, 0);
    g.add(pauldron);
  }

  // Head + soldier helmet + plume
  const head = addHead(g, m, y0 + 0.66, 0.1);
  const helm = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.112, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), m.armor));
  helm.position.y = 0.015;
  head.add(helm);
  const plume = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 10), m.cape));
  plume.position.set(0, 0.16, 0.02);
  plume.rotation.x = 0.3;
  head.add(plume);

  // Round shield (left)
  const shield = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.035, 20), m.armor));
  shield.rotation.x = Math.PI / 2;
  shield.position.set(-0.2, y0 + 0.39, -0.1);
  g.add(shield);
  const boss = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), m.trim));
  boss.position.set(-0.2, y0 + 0.39, -0.125);
  g.add(boss);

  // Spear (right)
  const shaft = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.02, 8), m.trim));
  shaft.position.set(0.21, y0 + 0.51, -0.06);
  shaft.rotation.x = -0.1;
  g.add(shaft);
  const tip = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.2, 6), m.metal));
  tip.position.set(0.21, y0 + 1.08, -0.11);
  tip.rotation.x = -0.1;
  g.add(tip);

  return g;
}

function buildRook(m: FactionMats): THREE.Group {
  const g = new THREE.Group();
  const y0 = addPedestal(g, m, 0.38);

  // Sturdy legs
  for (const side of [-1, 1]) {
    const leg = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.14), m.armor));
    leg.position.set(side * 0.11, y0 + 0.14, 0);
    g.add(leg);
  }

  // Heavy armored torso
  const torso = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.24), m.armor));
  torso.position.y = y0 + 0.46;
  g.add(torso);

  const tabard = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.38, 0.26), m.cape));
  tabard.position.y = y0 + 0.36;
  g.add(tabard);

  // Broad castle pauldrons
  for (const side of [-1, 1]) {
    const pauldron = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.16, 0.22), m.trim));
    pauldron.position.set(side * 0.23, y0 + 0.61, 0);
    g.add(pauldron);
  }

  // Head + turret-crown helmet
  const head = addHead(g, m, y0 + 0.78, 0.11);
  const crownBase = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.125, 0.14, 8), m.armor));
  crownBase.position.y = 0.08;
  head.add(crownBase);
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const merlon = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.09, 0.065), m.trim));
    merlon.position.set(Math.cos(ang) * 0.1, 0.18, Math.sin(ang) * 0.1);
    head.add(merlon);
  }

  // Tall tower shield (left)
  const shield = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.56, 0.055), m.armor));
  shield.position.set(-0.23, y0 + 0.42, -0.17);
  shield.rotation.y = 0.22;
  g.add(shield);
  const shieldRim = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.44, 0.065), m.trim));
  shieldRim.position.set(-0.23, y0 + 0.42, -0.17);
  shieldRim.rotation.y = 0.22;
  g.add(shieldRim);

  // Heavy warhammer (right)
  const handle = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.92, 8), m.trim));
  handle.position.set(0.28, y0 + 0.52, -0.08);
  g.add(handle);
  const hammerHead = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.15, 0.14), m.metal));
  hammerHead.position.set(0.28, y0 + 0.98, -0.08);
  g.add(hammerHead);

  return g;
}

function buildKnight(m: FactionMats): THREE.Group {
  const g = new THREE.Group();
  const y0 = addPedestal(g, m, 0.4);

  // Warhorse body
  const body = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.48, 14), m.horse));
  body.rotation.x = Math.PI / 2;
  body.position.set(0, y0 + 0.4, 0.02);
  g.add(body);

  // Horse legs
  const legPos: Array<[number, number]> = [
    [-0.1, -0.14],
    [0.1, -0.14],
    [-0.1, 0.18],
    [0.1, 0.18],
  ];
  for (const [lx, lz] of legPos) {
    const leg = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.34, 8), m.horse));
    leg.position.set(lx, y0 + 0.17, lz);
    g.add(leg);
  }

  // Arched neck & horse head
  const neck = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.11, 0.36, 12), m.horse));
  neck.position.set(0, y0 + 0.61, -0.22);
  neck.rotation.x = -0.45;
  g.add(neck);

  const snout = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.13, 0.28), m.horse));
  snout.position.set(0, y0 + 0.77, -0.34);
  snout.rotation.x = 0.25;
  g.add(snout);

  for (const side of [-1, 1]) {
    const ear = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.09, 6), m.horse));
    ear.position.set(side * 0.045, y0 + 0.87, -0.26);
    g.add(ear);
  }

  // Horse armor drape & tail
  const caparison = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.44), m.cape));
  caparison.position.set(0, y0 + 0.42, 0.02);
  g.add(caparison);

  const tail = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.28, 8), m.trim));
  tail.position.set(0, y0 + 0.32, 0.3);
  tail.rotation.x = 0.35;
  g.add(tail);

  // Rider torso
  const riderTorso = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.34, 12), m.armor));
  riderTorso.position.set(0, y0 + 0.69, 0.05);
  g.add(riderTorso);

  const riderHead = addHead(g, m, y0 + 0.96, 0.095);
  const helm = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.16, 12), m.armor));
  helm.position.y = 0.02;
  riderHead.add(helm);
  const crest = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.12, 0.22), m.cape));
  crest.position.set(0, 0.13, 0.02);
  riderHead.add(crest);

  // Jousting lance
  const lance = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.042, 1.15, 8), m.trim));
  lance.position.set(0.19, y0 + 0.86, -0.26);
  lance.rotation.x = -1.28;
  g.add(lance);

  return g;
}

function buildBishop(m: FactionMats): THREE.Group {
  const g = new THREE.Group();
  const y0 = addPedestal(g, m, 0.36);

  // Flowing clerical robe
  const robe = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.86, 20), m.robe));
  robe.position.y = y0 + 0.43;
  g.add(robe);

  // Golden stole across front
  const stole = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 0.06), m.cape));
  stole.position.set(0, y0 + 0.42, -0.14);
  g.add(stole);
  const stoleTrim = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.68, 0.075), m.trim));
  stoleTrim.position.set(0, y0 + 0.42, -0.145);
  g.add(stoleTrim);

  // Mantle / shoulders
  const mantle = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.22, 16), m.cape));
  mantle.position.y = y0 + 0.74;
  g.add(mantle);

  // Head + tall Mitre hat
  const head = addHead(g, m, y0 + 0.91, 0.105);
  const mitre = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.36, 12), m.robe));
  mitre.position.y = 0.22;
  head.add(mitre);
  const mitreBand = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.018, 8, 18), m.trim));
  mitreBand.rotation.x = Math.PI / 2;
  mitreBand.position.y = 0.09;
  head.add(mitreBand);
  const finial = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 10), m.trim));
  finial.position.y = 0.41;
  head.add(finial);

  // Radiant staff (right)
  const staff = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, 1.18, 10), m.trim));
  staff.position.set(0.22, y0 + 0.59, -0.09);
  g.add(staff);
  const gem = shadow(new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), m.gem));
  gem.position.set(0.22, y0 + 1.24, -0.09);
  g.add(gem);
  const halo = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.014, 8, 20), m.trim));
  halo.position.set(0.22, y0 + 1.24, -0.09);
  g.add(halo);

  return g;
}

function buildQueen(m: FactionMats): THREE.Group {
  const g = new THREE.Group();
  const y0 = addPedestal(g, m, 0.39);

  // Tiered royal gown
  const skirt = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.72, 24), m.robe));
  skirt.position.y = y0 + 0.36;
  g.add(skirt);

  const skirtTrim = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.024, 10, 26), m.trim));
  skirtTrim.rotation.x = Math.PI / 2;
  skirtTrim.position.y = y0 + 0.05;
  g.add(skirtTrim);

  // Waist & bodice
  const bodice = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.32, 16), m.cape));
  bodice.position.y = y0 + 0.76;
  g.add(bodice);

  const sash = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.02, 8, 20), m.trim));
  sash.rotation.x = Math.PI / 2;
  sash.position.y = y0 + 0.62;
  g.add(sash);

  // Regal draped sleeves
  for (const side of [-1, 1]) {
    const sleeve = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 12), m.robe));
    sleeve.position.set(side * 0.16, y0 + 0.86, 0);
    g.add(sleeve);
  }

  // Flowing royal cape behind
  const cape = shadow(new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.86), m.cape));
  cape.position.set(0, y0 + 0.5, 0.21);
  cape.rotation.x = -0.22;
  g.add(cape);

  // Head + tall jeweled crown
  const head = addHead(g, m, y0 + 1.03, 0.11);
  const hair = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.122, 16, 14), m.trim));
  hair.position.set(0, -0.01, 0.045);
  hair.scale.set(1.05, 1.1, 0.9);
  head.add(hair);

  const crown = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.105, 0.13, 12), m.trim));
  crown.position.y = 0.12;
  head.add(crown);
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const spike = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.09, 6), m.trim));
    spike.position.set(Math.cos(ang) * 0.11, 0.21, Math.sin(ang) * 0.11);
    head.add(spike);
  }
  const crownGem = shadow(new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), m.gem));
  crownGem.position.y = 0.24;
  head.add(crownGem);

  // Jeweled royal scepter
  const scepter = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.72, 10), m.trim));
  scepter.position.set(0.24, y0 + 0.9, -0.1);
  scepter.rotation.z = -0.2;
  g.add(scepter);
  const scepterOrb = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 14), m.gem));
  scepterOrb.position.set(0.31, y0 + 1.27, -0.1);
  g.add(scepterOrb);

  return g;
}

function buildKing(m: FactionMats): THREE.Group {
  const g = new THREE.Group();
  const y0 = addPedestal(g, m, 0.42);

  // Broad royal robe
  const robe = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.31, 0.68, 22), m.robe));
  robe.position.y = y0 + 0.34;
  g.add(robe);

  const hemTrim = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.028, 10, 26), m.trim));
  hemTrim.rotation.x = Math.PI / 2;
  hemTrim.position.y = y0 + 0.04;
  g.add(hemTrim);

  // Broad chest armor / regal coat
  const chest = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.24), m.cape));
  chest.position.y = y0 + 0.8;
  g.add(chest);

  // Ermine / gold royal collar
  const collar = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.055, 10, 22), m.armor));
  collar.rotation.x = Math.PI / 2;
  collar.position.y = y0 + 0.98;
  g.add(collar);

  // Grand cape behind
  const cape = shadow(new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.96), m.cape));
  cape.position.set(0, y0 + 0.56, 0.23);
  cape.rotation.x = -0.2;
  g.add(cape);

  // Head + beard + ornate cross crown
  const head = addHead(g, m, y0 + 1.12, 0.125);
  const beard = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.16, 12), m.armor));
  beard.rotation.x = Math.PI;
  beard.position.set(0, -0.095, -0.055);
  head.add(beard);

  const crown = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.125, 0.18, 14), m.trim));
  crown.position.y = 0.13;
  head.add(crown);
  const crownCap = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 12), m.cape));
  crownCap.position.y = 0.19;
  crownCap.scale.y = 0.55;
  head.add(crownCap);

  const crossV = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.22, 0.042), m.trim));
  crossV.position.y = 0.34;
  head.add(crossV);
  const crossH = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.042, 0.042), m.trim));
  crossH.position.y = 0.37;
  head.add(crossH);

  // Royal globus cruciger orb (left)
  const orb = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 14), m.trim));
  orb.position.set(-0.26, y0 + 0.88, -0.14);
  g.add(orb);
  const orbGem = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), m.gem));
  orbGem.position.set(-0.26, y0 + 0.99, -0.14);
  g.add(orbGem);

  // Tall royal greatsword (right)
  const blade = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.82, 0.022), m.metal));
  blade.position.set(0.28, y0 + 0.56, -0.14);
  g.add(blade);
  const guard = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 0.05), m.trim));
  guard.position.set(0.28, y0 + 0.97, -0.14);
  g.add(guard);
  const hilt = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.22, 8), m.trim));
  hilt.position.set(0.28, y0 + 1.09, -0.14);
  g.add(hilt);
  const pommel = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), m.gem));
  pommel.position.set(0.28, y0 + 1.21, -0.14);
  g.add(pommel);

  return g;
}

export function createPieceMesh(type: PieceType, color: PieceColor): THREE.Group {
  const m = color === 'w' ? WHITE_MATS : BLACK_MATS;

  let group: THREE.Group;
  switch (type) {
    case 'p':
      group = buildPawn(m);
      break;
    case 'r':
      group = buildRook(m);
      break;
    case 'n':
      group = buildKnight(m);
      break;
    case 'b':
      group = buildBishop(m);
      break;
    case 'q':
      group = buildQueen(m);
      break;
    case 'k':
      group = buildKing(m);
      break;
  }

  // White faces -Z (toward rank 8), Black faces +Z (toward rank 1)
  group.rotation.y = facingYaw(color);
  group.userData = { pieceType: type, pieceColor: color };
  return group;
}
