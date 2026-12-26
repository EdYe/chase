import * as THREE from 'three';
import { facingYaw } from '../chess/boardLayout';
import type { PieceColor, PieceType } from '../types';

interface FactionMats {
  armor: THREE.MeshStandardMaterial;
  robe: THREE.MeshStandardMaterial;
  skin: THREE.MeshStandardMaterial;
  blush: THREE.MeshStandardMaterial;
  hair: THREE.MeshStandardMaterial;
  queenHair: THREE.MeshStandardMaterial;
  beardHair: THREE.MeshStandardMaterial;
  leather: THREE.MeshStandardMaterial;
  trim: THREE.MeshStandardMaterial;
  cape: THREE.MeshStandardMaterial;
  metal: THREE.MeshStandardMaterial;
  gem: THREE.MeshStandardMaterial;
  horse: THREE.MeshStandardMaterial;
  horseMane: THREE.MeshStandardMaterial;
  pedestal: THREE.MeshStandardMaterial;
  iris: THREE.MeshStandardMaterial;
}

const COMMON_MATS = {
  eyeWhite: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0.0 }),
  pupil: new THREE.MeshStandardMaterial({ color: 0x161822, roughness: 0.15, metalness: 0.0 }),
  catchlight: new THREE.MeshBasicMaterial({ color: 0xffffff }),
  mouth: new THREE.MeshStandardMaterial({ color: 0x9e4244, roughness: 0.45, metalness: 0.0 }),
  lipQueen: new THREE.MeshStandardMaterial({ color: 0xd95b70, roughness: 0.35, metalness: 0.05 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x8b5a34, roughness: 0.72, metalness: 0.04 }),
  fur: new THREE.MeshStandardMaterial({ color: 0xfaf7f0, roughness: 0.85, metalness: 0.0 }),
  bookPages: new THREE.MeshStandardMaterial({ color: 0xf7f0dc, roughness: 0.8, metalness: 0.0 }),
  glasses: new THREE.MeshStandardMaterial({ color: 0xe6c166, roughness: 0.24, metalness: 0.82 }),
};

function makeMats(color: PieceColor): FactionMats {
  if (color === 'w') {
    return {
      armor: new THREE.MeshStandardMaterial({ color: 0xf6f1e7, roughness: 0.34, metalness: 0.14 }),
      robe: new THREE.MeshStandardMaterial({ color: 0xedf2fa, roughness: 0.56, metalness: 0.04 }),
      skin: new THREE.MeshStandardMaterial({ color: 0xffd9be, roughness: 0.58, metalness: 0.01 }),
      blush: new THREE.MeshStandardMaterial({ color: 0xff9aa2, roughness: 0.65, metalness: 0.0 }),
      hair: new THREE.MeshStandardMaterial({ color: 0x8b5632, roughness: 0.68, metalness: 0.02 }),
      queenHair: new THREE.MeshStandardMaterial({ color: 0xe7b955, roughness: 0.52, metalness: 0.06 }),
      beardHair: new THREE.MeshStandardMaterial({ color: 0xf1f3f8, roughness: 0.7, metalness: 0.02 }),
      leather: new THREE.MeshStandardMaterial({ color: 0x7b4c2c, roughness: 0.66, metalness: 0.04 }),
      trim: new THREE.MeshStandardMaterial({ color: 0xe6bf63, roughness: 0.26, metalness: 0.78 }),
      cape: new THREE.MeshStandardMaterial({ color: 0x2b62b5, roughness: 0.58, metalness: 0.05, side: THREE.DoubleSide }),
      metal: new THREE.MeshStandardMaterial({ color: 0xe0e8f2, roughness: 0.24, metalness: 0.82 }),
      gem: new THREE.MeshStandardMaterial({ color: 0x4cc9ff, emissive: 0x165e8a, emissiveIntensity: 0.45, roughness: 0.15, metalness: 0.2 }),
      horse: new THREE.MeshStandardMaterial({ color: 0xf6f1e9, roughness: 0.52, metalness: 0.04 }),
      horseMane: new THREE.MeshStandardMaterial({ color: 0xd9b36c, roughness: 0.65, metalness: 0.02 }),
      pedestal: new THREE.MeshStandardMaterial({ color: 0xefe7d8, roughness: 0.32, metalness: 0.08 }),
      iris: new THREE.MeshStandardMaterial({ color: 0x25538f, roughness: 0.2, metalness: 0.05 }),
    };
  }
  return {
    armor: new THREE.MeshStandardMaterial({ color: 0x2d3340, roughness: 0.36, metalness: 0.34 }),
    robe: new THREE.MeshStandardMaterial({ color: 0x262a36, roughness: 0.6, metalness: 0.06 }),
    skin: new THREE.MeshStandardMaterial({ color: 0xf0c1a0, roughness: 0.58, metalness: 0.01 }),
    blush: new THREE.MeshStandardMaterial({ color: 0xe5868a, roughness: 0.65, metalness: 0.0 }),
    hair: new THREE.MeshStandardMaterial({ color: 0x23202a, roughness: 0.66, metalness: 0.04 }),
    queenHair: new THREE.MeshStandardMaterial({ color: 0x281b2d, roughness: 0.55, metalness: 0.08 }),
    beardHair: new THREE.MeshStandardMaterial({ color: 0x484d59, roughness: 0.7, metalness: 0.04 }),
    leather: new THREE.MeshStandardMaterial({ color: 0x2b1f1c, roughness: 0.68, metalness: 0.05 }),
    trim: new THREE.MeshStandardMaterial({ color: 0xc99a4d, roughness: 0.3, metalness: 0.78 }),
    cape: new THREE.MeshStandardMaterial({ color: 0x9e2636, roughness: 0.58, metalness: 0.06, side: THREE.DoubleSide }),
    metal: new THREE.MeshStandardMaterial({ color: 0x767f8e, roughness: 0.28, metalness: 0.82 }),
    gem: new THREE.MeshStandardMaterial({ color: 0xff5e5b, emissive: 0x7d141b, emissiveIntensity: 0.5, roughness: 0.15, metalness: 0.2 }),
    horse: new THREE.MeshStandardMaterial({ color: 0x3f302b, roughness: 0.54, metalness: 0.05 }),
    horseMane: new THREE.MeshStandardMaterial({ color: 0x1e1918, roughness: 0.7, metalness: 0.02 }),
    pedestal: new THREE.MeshStandardMaterial({ color: 0x232731, roughness: 0.35, metalness: 0.18 }),
    iris: new THREE.MeshStandardMaterial({ color: 0x5c2432, roughness: 0.2, metalness: 0.05 }),
  };
}

const WHITE_MATS = makeMats('w');
const BLACK_MATS = makeMats('b');

export function getPiecePalette(color: PieceColor): { body: number; trim: number; accent: number } {
  if (color === 'w') {
    return { body: 0xf6f1e7, trim: 0xe6bf63, accent: 0x4cc9ff };
  }
  return { body: 0x2d3340, trim: 0xc99a4d, accent: 0xff5e5b };
}

function shadow<T extends THREE.Object3D>(obj: T): T {
  obj.castShadow = true;
  obj.receiveShadow = true;
  return obj;
}

function addPedestal(parent: THREE.Group, m: FactionMats, radius = 0.36): number {
  const base = shadow(new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.9, radius, 0.085, 28), m.pedestal));
  base.position.y = 0.0425;
  parent.add(base);

  const ring = shadow(new THREE.Mesh(new THREE.TorusGeometry(radius * 0.9, 0.017, 10, 28), m.trim));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.085;
  parent.add(ring);

  return 0.09;
}

type ExpressionStyle = 'determined' | 'happy' | 'gentle' | 'regal' | 'queen';

interface CartoonHeadOptions {
  y: number;
  radius?: number;
  expression?: ExpressionStyle;
  hairMat?: THREE.Material;
  browMat?: THREE.Material;
  hasNeck?: boolean;
  glasses?: boolean;
}

function addCartoonHead(parent: THREE.Group, m: FactionMats, opts: CartoonHeadOptions): THREE.Group {
  const r = opts.radius ?? 0.155;
  const expression = opts.expression ?? 'happy';
  const browMat = opts.browMat ?? opts.hairMat ?? m.hair;

  if (opts.hasNeck !== false) {
    const neck = shadow(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.34, r * 0.4, r * 0.45, 12), m.skin));
    neck.position.set(0, opts.y - r * 0.88, 0);
    parent.add(neck);
  }

  const headGroup = new THREE.Group();
  headGroup.position.set(0, opts.y, 0);

  // Stylized cartoon head (slightly wider and softer than a raw sphere)
  const head = shadow(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 20), m.skin));
  head.scale.set(1.04, 1.0, 0.96);
  headGroup.add(head);

  // Cute ears on both sides
  for (const side of [-1, 1]) {
    const ear = shadow(new THREE.Mesh(new THREE.SphereGeometry(r * 0.24, 12, 10), m.skin));
    ear.scale.set(0.65, 1.05, 0.72);
    ear.position.set(side * r * 0.98, -r * 0.04, 0.0);
    headGroup.add(ear);
  }

  // Expressive cartoon eyes (sclera + colored iris + dark pupil + sparkle catchlight)
  const eyeY = r * 0.07;
  const eyeX = r * 0.36;
  const eyeZ = -r * 0.86;
  const eyeScale = expression === 'queen' ? 1.12 : 1.0;

  for (const side of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * eyeX, eyeY, eyeZ);
    eyeGroup.rotation.y = -side * 0.24;

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(r * 0.21 * eyeScale, 14, 12), COMMON_MATS.eyeWhite);
    sclera.scale.set(0.95, 1.15, 0.5);
    eyeGroup.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(r * 0.145 * eyeScale, 12, 10), m.iris);
    iris.scale.set(0.95, 1.12, 0.5);
    iris.position.set(0, -r * 0.01, -r * 0.065);
    eyeGroup.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(r * 0.095 * eyeScale, 10, 8), COMMON_MATS.pupil);
    pupil.scale.set(0.95, 1.1, 0.5);
    pupil.position.set(0, -r * 0.01, -r * 0.095);
    eyeGroup.add(pupil);

    const catchlight = new THREE.Mesh(new THREE.SphereGeometry(r * 0.042 * eyeScale, 8, 8), COMMON_MATS.catchlight);
    catchlight.position.set(-r * 0.045, r * 0.055, -r * 0.125);
    eyeGroup.add(catchlight);

    // Subtle upper lash for Queen
    if (expression === 'queen') {
      const lash = new THREE.Mesh(
        new THREE.TorusGeometry(r * 0.19 * eyeScale, r * 0.025, 6, 12, Math.PI * 0.85),
        COMMON_MATS.pupil,
      );
      lash.position.set(0, r * 0.06, -r * 0.05);
      lash.rotation.z = Math.PI * 0.08;
      eyeGroup.add(lash);
    }

    headGroup.add(eyeGroup);

    // Sculpted eyebrows
    const browThickness = expression === 'regal' || expression === 'determined' ? r * 0.08 : r * 0.055;
    const brow = shadow(
      new THREE.Mesh(new THREE.CapsuleGeometry(browThickness * 0.5, r * 0.22, 4, 8), browMat),
    );
    brow.rotation.z = Math.PI / 2;
    let browTilt = 0;
    if (expression === 'determined') browTilt = side * 0.26;
    else if (expression === 'gentle') browTilt = -side * 0.15;
    else if (expression === 'regal') browTilt = side * 0.12;
    else if (expression === 'queen') browTilt = -side * 0.12;
    brow.rotation.z += browTilt;
    brow.rotation.y = -side * 0.22;
    brow.position.set(side * eyeX, eyeY + r * 0.28, -r * 0.84);
    headGroup.add(brow);

    // Rosy cartoon cheek blush
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(r * 0.15, 10, 8), m.blush);
    cheek.scale.set(1.25, 0.7, 0.35);
    cheek.position.set(side * r * 0.54, -r * 0.16, -r * 0.74);
    cheek.rotation.y = -side * 0.42;
    headGroup.add(cheek);
  }

  // Cute rounded cartoon button nose
  const nose = shadow(new THREE.Mesh(new THREE.SphereGeometry(r * 0.115, 12, 10), m.skin));
  nose.scale.set(1.0, 0.88, 1.15);
  nose.position.set(0, -r * 0.06, -r * 0.96);
  headGroup.add(nose);

  // Expressive smile / mouth
  const mouthMat = expression === 'queen' ? COMMON_MATS.lipQueen : COMMON_MATS.mouth;
  const mouthRadius = expression === 'determined' ? r * 0.16 : r * 0.19;
  const mouth = new THREE.Mesh(
    new THREE.TorusGeometry(mouthRadius, r * 0.028, 8, 16, Math.PI * 0.72),
    mouthMat,
  );
  mouth.position.set(0, -r * 0.23, -r * 0.86);
  mouth.rotation.z = Math.PI + Math.PI * 0.14;
  mouth.rotation.x = 0.22;
  headGroup.add(mouth);

  // Optional round cartoon spectacles (for Bishop)
  if (opts.glasses) {
    for (const side of [-1, 1]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.25, r * 0.024, 8, 20), COMMON_MATS.glasses);
      rim.position.set(side * eyeX, eyeY, -r * 0.98);
      rim.rotation.y = -side * 0.18;
      headGroup.add(rim);
    }
    const bridge = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.02, r * 0.02, r * 0.22, 8), COMMON_MATS.glasses);
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, eyeY + r * 0.03, -r * 0.99);
    headGroup.add(bridge);
  }

  parent.add(headGroup);
  return headGroup;
}

interface LimbSpec {
  shoulder: [number, number, number];
  hand: [number, number, number];
  radius?: number;
  sleeveMat: THREE.Material;
  handMat?: THREE.Material;
  handRadius?: number;
}

function addCartoonArm(parent: THREE.Group, m: FactionMats, spec: LimbSpec): void {
  const s = new THREE.Vector3(...spec.shoulder);
  const h = new THREE.Vector3(...spec.hand);
  const dir = new THREE.Vector3().subVectors(h, s);
  const len = Math.max(0.06, dir.length());
  const r = spec.radius ?? 0.048;

  // Rounded shoulder cap
  const shoulderCap = shadow(new THREE.Mesh(new THREE.SphereGeometry(r * 1.18, 12, 10), spec.sleeveMat));
  shoulderCap.position.copy(s);
  parent.add(shoulderCap);

  // Cartoon arm cylinder oriented from shoulder to hand
  const arm = shadow(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r * 0.82, len, 12), spec.sleeveMat));
  arm.position.copy(s).lerp(h, 0.5);
  arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.clone().normalize());
  parent.add(arm);

  // Cute round cartoon hand / glove
  const hand = shadow(new THREE.Mesh(new THREE.SphereGeometry(spec.handRadius ?? r * 1.12, 12, 10), spec.handMat ?? m.skin));
  hand.position.copy(h);
  parent.add(hand);
}

function addCartoonBoots(parent: THREE.Group, m: FactionMats, y0: number, spacing: number, legHeight: number, legRadius: number): void {
  for (const side of [-1, 1]) {
    const x = side * spacing;
    // Upper leg
    const leg = shadow(new THREE.Mesh(new THREE.CylinderGeometry(legRadius, legRadius * 0.92, legHeight, 12), m.armor));
    leg.position.set(x, y0 + legHeight * 0.5 + 0.04, 0);
    parent.add(leg);

    // Cartoon rounded boot
    const boot = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(legRadius * 0.95, 0.07, 6, 12), m.leather));
    boot.rotation.x = Math.PI / 2;
    boot.position.set(x, y0 + legRadius * 0.85, -0.035);
    parent.add(boot);

    // Boot cuff
    const cuff = shadow(new THREE.Mesh(new THREE.TorusGeometry(legRadius * 1.02, 0.016, 8, 16), m.trim));
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(x, y0 + legHeight * 0.42, 0);
    parent.add(cuff);
  }
}

function buildPawn(m: FactionMats): THREE.Group {
  const g = new THREE.Group();
  const y0 = addPedestal(g, m, 0.32);

  // Cute sturdy legs & cartoon boots
  addCartoonBoots(g, m, y0, 0.085, 0.2, 0.052);

  // Chibi soldier tunic
  const torso = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.165, 0.31, 16), m.cape));
  torso.position.y = y0 + 0.36;
  g.add(torso);

  // Leather belt with golden buckle
  const belt = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.148, 0.022, 8, 22), m.leather));
  belt.rotation.x = Math.PI / 2;
  belt.position.y = y0 + 0.28;
  g.add(belt);
  const buckle = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.055, 0.03), m.trim));
  buckle.position.set(0, y0 + 0.28, -0.155);
  g.add(buckle);

  // Rounded pauldrons
  for (const side of [-1, 1]) {
    const pauldron = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), m.armor));
    pauldron.position.set(side * 0.148, y0 + 0.49, 0);
    g.add(pauldron);
  }

  // Arms holding shield (left) & spear (right)
  addCartoonArm(g, m, {
    shoulder: [-0.15, y0 + 0.47, 0],
    hand: [-0.21, y0 + 0.36, -0.11],
    radius: 0.044,
    sleeveMat: m.cape,
    handMat: m.skin,
  });
  addCartoonArm(g, m, {
    shoulder: [0.15, y0 + 0.47, 0],
    hand: [0.22, y0 + 0.4, -0.07],
    radius: 0.044,
    sleeveMat: m.cape,
    handMat: m.skin,
  });

  // Expressive young soldier cartoon head
  const head = addCartoonHead(g, m, {
    y: y0 + 0.67,
    radius: 0.145,
    expression: 'determined',
  });

  // Peeking cartoon bangs & back hair under helmet
  const backHair = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.148, 14, 12), m.hair));
  backHair.position.set(0, -0.01, 0.038);
  head.add(backHair);
  for (const bx of [-0.06, 0, 0.06]) {
    const bang = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.072, 8), m.hair));
    bang.scale.set(1.1, 0.8, 0.65);
    bang.position.set(bx, 0.082, -0.13);
    bang.rotation.x = Math.PI + 0.25;
    bang.rotation.z = -bx * 2.0;
    head.add(bang);
  }

  // Rounded kettle helmet with brim + bouncy plume
  const helm = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), m.armor));
  helm.position.y = 0.025;
  head.add(helm);
  const brim = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.158, 0.02, 8, 22), m.trim));
  brim.rotation.x = Math.PI / 2;
  brim.position.y = 0.035;
  head.add(brim);
  const plume = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), m.cape));
  plume.scale.set(0.75, 1.35, 1.25);
  plume.position.set(0, 0.2, 0.03);
  plume.rotation.x = 0.3;
  head.add(plume);

  // Round cartoon shield held by left hand
  const shield = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.036, 20), m.armor));
  shield.rotation.x = Math.PI / 2;
  shield.position.set(-0.22, y0 + 0.36, -0.15);
  g.add(shield);
  const shieldRim = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.152, 0.016, 8, 22), m.trim));
  shieldRim.position.set(-0.22, y0 + 0.36, -0.15);
  g.add(shieldRim);
  const boss = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), m.trim));
  boss.position.set(-0.22, y0 + 0.36, -0.17);
  g.add(boss);

  // Spear held by right hand
  const shaft = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.0, 8), COMMON_MATS.wood));
  shaft.position.set(0.22, y0 + 0.52, -0.08);
  shaft.rotation.x = -0.08;
  g.add(shaft);
  const tip = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.2, 6), m.metal));
  tip.position.set(0.22, y0 + 1.08, -0.12);
  tip.rotation.x = -0.08;
  g.add(tip);

  return g;
}

function buildRook(m: FactionMats): THREE.Group {
  const g = new THREE.Group();
  const y0 = addPedestal(g, m, 0.38);

  // Stocky strong legs & heavy boots
  addCartoonBoots(g, m, y0, 0.115, 0.24, 0.068);

  // Broad, muscular cartoon guardian torso
  const torso = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.18, 0.4, 16), m.armor));
  torso.scale.set(1.05, 1.0, 0.8);
  torso.position.y = y0 + 0.45;
  g.add(torso);

  // Colored tabard & thick belt
  const tabard = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.36, 0.3), m.cape));
  tabard.position.y = y0 + 0.38;
  g.add(tabard);
  const belt = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.028, 8, 22), m.trim));
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.05, 0.82, 1);
  belt.position.y = y0 + 0.31;
  g.add(belt);

  // Big castle-like rounded pauldrons
  for (const side of [-1, 1]) {
    const pauldron = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 12), m.trim));
    pauldron.scale.set(1.1, 0.9, 1.0);
    pauldron.position.set(side * 0.23, y0 + 0.6, 0);
    g.add(pauldron);
  }

  // Thick cartoon arms gripping tower shield & warhammer
  addCartoonArm(g, m, {
    shoulder: [-0.22, y0 + 0.57, 0],
    hand: [-0.25, y0 + 0.42, -0.15],
    radius: 0.058,
    sleeveMat: m.armor,
    handMat: m.leather,
  });
  addCartoonArm(g, m, {
    shoulder: [0.22, y0 + 0.57, 0],
    hand: [0.29, y0 + 0.48, -0.09],
    radius: 0.058,
    sleeveMat: m.armor,
    handMat: m.leather,
  });

  // Friendly-fierce muscular guardian head
  const head = addCartoonHead(g, m, {
    y: y0 + 0.82,
    radius: 0.16,
    expression: 'determined',
  });

  // Rugged cartoon mustache + sideburns
  for (const side of [-1, 1]) {
    const stache = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.065, 6, 10), m.hair));
    stache.rotation.z = Math.PI / 2 - side * 0.25;
    stache.position.set(side * 0.055, -0.032, -0.15);
    head.add(stache);

    const sideburn = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.09, 0.055), m.hair));
    sideburn.position.set(side * 0.145, -0.02, -0.04);
    head.add(sideburn);
  }
  const backHair = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), m.hair));
  backHair.position.set(0, -0.015, 0.042);
  head.add(backHair);

  // Iconic turret-crown castle helmet
  const crownBase = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.162, 0.14, 14), m.armor));
  crownBase.position.y = 0.11;
  head.add(crownBase);
  const helmBand = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.018, 8, 22), m.trim));
  helmBand.rotation.x = Math.PI / 2;
  helmBand.position.y = 0.05;
  head.add(helmBand);
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const merlon = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.095, 0.075), m.trim));
    merlon.position.set(Math.cos(ang) * 0.125, 0.215, Math.sin(ang) * 0.125);
    head.add(merlon);
  }

  // Tall castle tower shield (left)
  const shield = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.54, 0.055), m.armor));
  shield.position.set(-0.26, y0 + 0.42, -0.2);
  shield.rotation.y = 0.24;
  g.add(shield);
  const shieldCrossV = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.44, 0.065), m.trim));
  shieldCrossV.position.set(-0.26, y0 + 0.42, -0.2);
  shieldCrossV.rotation.y = 0.24;
  g.add(shieldCrossV);
  const shieldCrossH = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.075, 0.065), m.trim));
  shieldCrossH.position.set(-0.26, y0 + 0.47, -0.2);
  shieldCrossH.rotation.y = 0.24;
  g.add(shieldCrossH);

  // Chunky cartoon warhammer (right)
  const handle = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.92, 10), COMMON_MATS.wood));
  handle.position.set(0.29, y0 + 0.55, -0.1);
  g.add(handle);
  const hammerHead = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.15), m.metal));
  hammerHead.position.set(0.29, y0 + 1.0, -0.1);
  g.add(hammerHead);
  const hammerBand = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.175, 0.165), m.trim));
  hammerBand.position.set(0.29, y0 + 1.0, -0.1);
  g.add(hammerBand);

  return g;
}

function buildKnight(m: FactionMats): THREE.Group {
  const g = new THREE.Group();
  const y0 = addPedestal(g, m, 0.4);

  // Cute stylized cartoon horse body (chubby capsule)
  const horseBody = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.155, 0.26, 10, 16), m.horse));
  horseBody.rotation.x = Math.PI / 2;
  horseBody.position.set(0, y0 + 0.37, 0.02);
  g.add(horseBody);

  // Horse legs with hooves
  const legPos: Array<[number, number]> = [
    [-0.095, -0.13],
    [0.095, -0.13],
    [-0.095, 0.17],
    [0.095, 0.17],
  ];
  for (const [lx, lz] of legPos) {
    const leg = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.038, 0.28, 10), m.horse));
    leg.position.set(lx, y0 + 0.18, lz);
    g.add(leg);
    const hoof = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.06, 10), m.leather));
    hoof.position.set(lx, y0 + 0.03, lz);
    g.add(hoof);
  }

  // Arched cartoon horse neck & expressive horse head
  const neck = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.22, 8, 12), m.horse));
  neck.position.set(0, y0 + 0.56, -0.19);
  neck.rotation.x = -0.42;
  g.add(neck);

  const horseHead = new THREE.Group();
  horseHead.position.set(0, y0 + 0.72, -0.29);
  horseHead.rotation.x = 0.28;
  g.add(horseHead);

  const cranium = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 12), m.horse));
  horseHead.add(cranium);
  const muzzle = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.1, 8, 12), m.horse));
  muzzle.rotation.x = Math.PI / 2;
  muzzle.position.set(0, -0.02, -0.11);
  horseHead.add(muzzle);

  // Cartoon horse eyes & ears
  for (const side of [-1, 1]) {
    const hEye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), COMMON_MATS.eyeWhite);
    hEye.position.set(side * 0.082, 0.025, -0.05);
    horseHead.add(hEye);
    const hPupil = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 8), COMMON_MATS.pupil);
    hPupil.position.set(side * 0.095, 0.025, -0.06);
    horseHead.add(hPupil);

    const ear = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.095, 8), m.horse));
    ear.position.set(side * 0.055, 0.115, 0.015);
    ear.rotation.z = -side * 0.2;
    horseHead.add(ear);
  }

  // Fluffy horse mane & tail
  for (let i = 0; i < 4; i++) {
    const tuft = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), m.horseMane));
    tuft.position.set(0, y0 + 0.76 - i * 0.07, -0.22 + i * 0.045);
    g.add(tuft);
  }
  const tail = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), m.horseMane));
  tail.scale.set(0.85, 1.7, 0.9);
  tail.position.set(0, y0 + 0.34, 0.28);
  tail.rotation.x = 0.35;
  g.add(tail);

  // Horse caparison saddle blanket
  const saddle = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.172, 0.28, 16), m.cape));
  saddle.rotation.x = Math.PI / 2;
  saddle.position.set(0, y0 + 0.39, 0.03);
  g.add(saddle);

  // Cartoon human rider torso & riding legs
  const riderTorso = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.125, 0.29, 14), m.armor));
  riderTorso.position.set(0, y0 + 0.68, 0.05);
  g.add(riderTorso);
  for (const side of [-1, 1]) {
    const riderLeg = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.14, 6, 10), m.leather));
    riderLeg.position.set(side * 0.155, y0 + 0.44, 0.04);
    riderLeg.rotation.z = side * 0.18;
    g.add(riderLeg);
  }

  // Rider arms (left holds reins, right holds lance)
  addCartoonArm(g, m, {
    shoulder: [-0.12, y0 + 0.78, 0.04],
    hand: [-0.11, y0 + 0.65, -0.14],
    radius: 0.04,
    sleeveMat: m.armor,
    handMat: m.leather,
  });
  addCartoonArm(g, m, {
    shoulder: [0.12, y0 + 0.78, 0.04],
    hand: [0.2, y0 + 0.7, -0.1],
    radius: 0.04,
    sleeveMat: m.armor,
    handMat: m.leather,
  });

  // Expressive cartoon human rider head with open-visor plumed helm
  const riderHead = addCartoonHead(g, m, {
    y: y0 + 0.96,
    radius: 0.138,
    expression: 'happy',
  });
  const riderHair = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), m.hair));
  riderHair.position.set(0, -0.01, 0.035);
  riderHead.add(riderHair);
  for (const bx of [-0.045, 0.045]) {
    const bang = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.065, 8), m.hair));
    bang.scale.set(1.1, 0.8, 0.65);
    bang.position.set(bx, 0.078, -0.12);
    bang.rotation.x = Math.PI + 0.22;
    riderHead.add(bang);
  }

  // Open-face knight helmet + tall crest feather
  const helm = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.154, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), m.armor));
  helm.position.y = 0.025;
  riderHead.add(helm);
  const visorRim = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.152, 0.018, 8, 22), m.trim));
  visorRim.rotation.x = Math.PI / 2;
  visorRim.position.y = 0.032;
  riderHead.add(visorRim);
  const crest = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), m.cape));
  crest.scale.set(0.55, 1.5, 2.0);
  crest.position.set(0, 0.19, 0.05);
  riderHead.add(crest);

  // Jousting lance held by right hand
  const lance = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.044, 1.12, 10), m.trim));
  lance.position.set(0.21, y0 + 0.82, -0.28);
  lance.rotation.x = -1.25;
  g.add(lance);
  const handGuard = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.082, 0.12, 12), m.cape));
  handGuard.position.set(0.21, y0 + 0.72, -0.06);
  handGuard.rotation.x = -1.25;
  g.add(handGuard);

  return g;
}

function buildBishop(m: FactionMats): THREE.Group {
  const g = new THREE.Group();
  const y0 = addPedestal(g, m, 0.36);

  // Flowing clerical robe
  const robe = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.76, 22), m.robe));
  robe.position.y = y0 + 0.38;
  g.add(robe);

  // Embroidered stole down front
  const stole = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.64, 0.06), m.cape));
  stole.position.set(0, y0 + 0.37, -0.145);
  g.add(stole);
  const stoleTrim = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.6, 0.072), m.trim));
  stoleTrim.position.set(0, y0 + 0.37, -0.15);
  g.add(stoleTrim);

  // Shoulder mantle
  const mantle = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.24, 18), m.cape));
  mantle.position.y = y0 + 0.67;
  g.add(mantle);

  // Arms: left holds scripture book, right holds glowing staff
  addCartoonArm(g, m, {
    shoulder: [-0.15, y0 + 0.64, 0],
    hand: [-0.19, y0 + 0.49, -0.14],
    radius: 0.048,
    sleeveMat: m.robe,
    handMat: m.skin,
  });
  addCartoonArm(g, m, {
    shoulder: [0.15, y0 + 0.64, 0],
    hand: [0.23, y0 + 0.56, -0.1],
    radius: 0.048,
    sleeveMat: m.robe,
    handMat: m.skin,
  });

  // Small holy tome in left hand
  const bookCover = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.16, 0.045), m.cape));
  bookCover.position.set(-0.2, y0 + 0.51, -0.19);
  bookCover.rotation.y = 0.35;
  bookCover.rotation.x = -0.22;
  g.add(bookCover);
  const bookPages = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.052), COMMON_MATS.bookPages));
  bookPages.position.set(-0.195, y0 + 0.51, -0.19);
  bookPages.rotation.y = 0.35;
  bookPages.rotation.x = -0.22;
  g.add(bookPages);

  // Gentle wise cartoon head with round spectacles
  const head = addCartoonHead(g, m, {
    y: y0 + 0.89,
    radius: 0.155,
    expression: 'gentle',
    browMat: m.beardHair,
    glasses: true,
  });

  // Silver side hair + tidy goatee
  for (const side of [-1, 1]) {
    const tuft = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), m.beardHair));
    tuft.position.set(side * 0.145, -0.02, 0.02);
    head.add(tuft);
  }
  const backHair = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 12), m.beardHair));
  backHair.position.set(0, -0.015, 0.042);
  head.add(backHair);
  const goatee = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.09, 10), m.beardHair));
  goatee.rotation.x = Math.PI;
  goatee.position.set(0, -0.155, -0.09);
  head.add(goatee);

  // Classic tall bishop mitre hat
  const mitre = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.38, 14), m.robe));
  mitre.scale.set(0.95, 1.0, 1.08);
  mitre.position.y = 0.26;
  head.add(mitre);
  const mitreBand = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.022, 8, 22), m.trim));
  mitreBand.rotation.x = Math.PI / 2;
  mitreBand.position.y = 0.1;
  head.add(mitreBand);
  const finial = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), m.trim));
  finial.position.y = 0.46;
  head.add(finial);

  // Radiant crystal staff held in right hand
  const staff = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, 1.18, 10), m.trim));
  staff.position.set(0.24, y0 + 0.6, -0.1);
  g.add(staff);
  const gem = shadow(new THREE.Mesh(new THREE.OctahedronGeometry(0.092, 0), m.gem));
  gem.position.set(0.24, y0 + 1.25, -0.1);
  g.add(gem);
  const halo = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.015, 8, 22), m.trim));
  halo.position.set(0.24, y0 + 1.25, -0.1);
  g.add(halo);

  return g;
}

function buildQueen(m: FactionMats): THREE.Group {
  const g = new THREE.Group();
  const y0 = addPedestal(g, m, 0.39);

  // Graceful royal ballgown skirt
  const skirt = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.66, 26), m.robe));
  skirt.position.y = y0 + 0.33;
  g.add(skirt);

  const skirtTrim = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.024, 10, 28), m.trim));
  skirtTrim.rotation.x = Math.PI / 2;
  skirtTrim.position.y = y0 + 0.045;
  g.add(skirtTrim);

  // Fitted royal bodice & golden waist sash
  const bodice = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.095, 0.28, 16), m.cape));
  bodice.position.y = y0 + 0.72;
  g.add(bodice);
  const sash = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.022, 8, 22), m.trim));
  sash.rotation.x = Math.PI / 2;
  sash.position.y = y0 + 0.6;
  g.add(sash);

  // Cute puffed cartoon princess sleeves
  for (const side of [-1, 1]) {
    const puff = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.078, 14, 12), m.robe));
    puff.position.set(side * 0.15, y0 + 0.81, 0);
    g.add(puff);
  }

  // Graceful cartoon arms: left poised near hip, right holding royal scepter
  addCartoonArm(g, m, {
    shoulder: [-0.15, y0 + 0.79, 0],
    hand: [-0.21, y0 + 0.61, -0.08],
    radius: 0.038,
    sleeveMat: m.skin,
    handMat: m.skin,
    handRadius: 0.044,
  });
  addCartoonArm(g, m, {
    shoulder: [0.15, y0 + 0.79, 0],
    hand: [0.24, y0 + 0.76, -0.11],
    radius: 0.038,
    sleeveMat: m.skin,
    handMat: m.skin,
    handRadius: 0.044,
  });

  // Flowing royal cape behind
  const cape = shadow(new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.82), m.cape));
  cape.position.set(0, y0 + 0.48, 0.21);
  cape.rotation.x = -0.22;
  g.add(cape);

  // Expressive cartoon Queen head
  const head = addCartoonHead(g, m, {
    y: y0 + 1.03,
    radius: 0.16,
    expression: 'queen',
    hairMat: m.queenHair,
    browMat: m.queenHair,
  });

  // Sculpted flowing cartoon hair (top volume, sweeping bangs, side curls, long back locks)
  const hairTop = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.172, 18, 16), m.queenHair));
  hairTop.scale.set(1.06, 1.02, 1.02);
  hairTop.position.set(0, 0.035, 0.038);
  head.add(hairTop);

  for (const side of [-1, 1]) {
    const bangSweep = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), m.queenHair));
    bangSweep.scale.set(1.15, 0.72, 0.72);
    bangSweep.position.set(side * 0.085, 0.115, -0.105);
    bangSweep.rotation.z = -side * 0.35;
    head.add(bangSweep);

    const sideLock = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.22, 8, 12), m.queenHair));
    sideLock.position.set(side * 0.155, -0.09, 0.01);
    sideLock.rotation.z = side * 0.12;
    head.add(sideLock);
  }
  const backHair = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.24, 10, 16), m.queenHair));
  backHair.position.set(0, -0.14, 0.105);
  backHair.rotation.x = 0.12;
  head.add(backHair);

  // Jeweled royal crown
  const crown = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.115, 0.13, 14), m.trim));
  crown.position.y = 0.2;
  head.add(crown);
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const spike = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.095, 6), m.trim));
    spike.position.set(Math.cos(ang) * 0.115, 0.295, Math.sin(ang) * 0.115);
    head.add(spike);
  }
  const crownGem = shadow(new THREE.Mesh(new THREE.OctahedronGeometry(0.058, 0), m.gem));
  crownGem.position.y = 0.32;
  head.add(crownGem);

  // Sparkling royal scepter held by right hand
  const scepter = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.76, 10), m.trim));
  scepter.position.set(0.27, y0 + 0.9, -0.11);
  scepter.rotation.z = -0.18;
  g.add(scepter);
  const scepterOrb = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 14), m.gem));
  scepterOrb.position.set(0.34, y0 + 1.29, -0.11);
  g.add(scepterOrb);
  const scepterRing = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.014, 8, 20), m.trim));
  scepterRing.position.set(0.34, y0 + 1.29, -0.11);
  g.add(scepterRing);

  return g;
}

function buildKing(m: FactionMats): THREE.Group {
  const g = new THREE.Group();
  const y0 = addPedestal(g, m, 0.42);

  // Broad royal robe
  const robe = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.31, 0.62, 24), m.robe));
  robe.position.y = y0 + 0.31;
  g.add(robe);

  const hemTrim = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.028, 10, 28), m.trim));
  hemTrim.rotation.x = Math.PI / 2;
  hemTrim.position.y = y0 + 0.04;
  g.add(hemTrim);

  // Regal broad chest coat
  const chest = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.19, 0.38, 18), m.cape));
  chest.scale.set(1.06, 1.0, 0.84);
  chest.position.y = y0 + 0.74;
  g.add(chest);

  // Plush royal ermine collar
  const collar = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.062, 12, 24), COMMON_MATS.fur));
  collar.rotation.x = Math.PI / 2;
  collar.position.y = y0 + 0.92;
  g.add(collar);

  // Grand royal cape behind
  const cape = shadow(new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.92), m.cape));
  cape.position.set(0, y0 + 0.54, 0.23);
  cape.rotation.x = -0.2;
  g.add(cape);

  // Regal arms holding globus cruciger orb (left) & greatsword (right)
  addCartoonArm(g, m, {
    shoulder: [-0.21, y0 + 0.85, 0],
    hand: [-0.27, y0 + 0.78, -0.15],
    radius: 0.055,
    sleeveMat: m.cape,
    handMat: m.skin,
  });
  addCartoonArm(g, m, {
    shoulder: [0.21, y0 + 0.85, 0],
    hand: [0.29, y0 + 0.86, -0.15],
    radius: 0.055,
    sleeveMat: m.cape,
    handMat: m.skin,
  });

  // Dignified cartoon King head
  const head = addCartoonHead(g, m, {
    y: y0 + 1.13,
    radius: 0.17,
    expression: 'regal',
    hairMat: m.beardHair,
    browMat: m.beardHair,
  });

  // Royal hair, grand curled mustache, and fluffy sculpted beard
  const backHair = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.172, 16, 14), m.beardHair));
  backHair.position.set(0, 0.0, 0.045);
  head.add(backHair);

  for (const side of [-1, 1]) {
    const stache = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.075, 6, 12), m.beardHair));
    stache.rotation.z = Math.PI / 2 - side * 0.22;
    stache.position.set(side * 0.062, -0.042, -0.16);
    head.add(stache);
  }
  const beard = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), m.beardHair));
  beard.scale.set(1.02, 1.28, 0.72);
  beard.position.set(0, -0.145, -0.088);
  head.add(beard);

  // Ornate plush-lined golden cross crown (tallest piece)
  const crown = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.145, 0.18, 16), m.trim));
  crown.position.y = 0.19;
  head.add(crown);
  const crownCap = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), m.cape));
  crownCap.position.y = 0.25;
  crownCap.scale.y = 0.58;
  head.add(crownCap);
  const crossV = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.23, 0.046), m.trim));
  crossV.position.y = 0.41;
  head.add(crossV);
  const crossH = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.046, 0.046), m.trim));
  crossH.position.y = 0.44;
  head.add(crossH);

  // Royal orb held in left hand
  const orb = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 14), m.trim));
  orb.position.set(-0.27, y0 + 0.87, -0.16);
  g.add(orb);
  const orbGem = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), m.gem));
  orbGem.position.set(-0.27, y0 + 0.98, -0.16);
  g.add(orbGem);

  // Tall royal greatsword held by right hand
  const blade = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.78, 0.022), m.metal));
  blade.position.set(0.29, y0 + 0.46, -0.15);
  g.add(blade);
  const guard = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.042, 0.052), m.trim));
  guard.position.set(0.29, y0 + 0.82, -0.15);
  g.add(guard);
  const hilt = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.22, 8), m.trim));
  hilt.position.set(0.29, y0 + 0.95, -0.15);
  g.add(hilt);
  const pommel = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 10), m.gem));
  pommel.position.set(0.29, y0 + 1.07, -0.15);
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
