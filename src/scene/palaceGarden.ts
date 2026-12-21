import * as THREE from 'three';
import { BOARD_SIZE, ELEVATIONS } from '../chess/boardLayout';

interface BannerRef {
  mesh: THREE.Mesh;
  phase: number;
}

interface FountainWaterRef {
  ring: THREE.Mesh;
  phase: number;
}

interface PetalRef {
  mesh: THREE.Mesh;
  speed: number;
  driftX: number;
  driftZ: number;
  phase: number;
}

export class PalaceGarden {
  private readonly group = new THREE.Group();
  private readonly banners: BannerRef[] = [];
  private readonly fountains: FountainWaterRef[] = [];
  private readonly petals: PetalRef[] = [];
  private time = 0;

  constructor(parent: THREE.Scene) {
    parent.add(this.group);

    const marble = new THREE.MeshStandardMaterial({ color: 0xeee6d8, roughness: 0.42, metalness: 0.06 });
    const stone = new THREE.MeshStandardMaterial({ color: 0xd8cfc0, roughness: 0.65, metalness: 0.04 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xdcb45c, roughness: 0.28, metalness: 0.82 });
    const grass = new THREE.MeshStandardMaterial({ color: 0x4b8a47, roughness: 0.92, metalness: 0.0 });
    const hedge = new THREE.MeshStandardMaterial({ color: 0x2f6a34, roughness: 0.85, metalness: 0.0 });
    const foliage = new THREE.MeshStandardMaterial({ color: 0x3b7d3c, roughness: 0.82, metalness: 0.0 });
    const trunk = new THREE.MeshStandardMaterial({ color: 0x6b4c35, roughness: 0.9 });
    const windowMat = new THREE.MeshStandardMaterial({
      color: 0xffe6b0,
      emissive: 0xc99238,
      emissiveIntensity: 0.42,
      roughness: 0.25,
      metalness: 0.3,
    });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x365573, roughness: 0.55, metalness: 0.25 });
    const bannerMat = new THREE.MeshStandardMaterial({
      color: 0x26549c,
      roughness: 0.62,
      side: THREE.DoubleSide,
    });
    const bannerRed = new THREE.MeshStandardMaterial({
      color: 0x9b2c3b,
      roughness: 0.62,
      side: THREE.DoubleSide,
    });
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x69c6e8,
      emissive: 0x1a5b73,
      emissiveIntensity: 0.3,
      roughness: 0.12,
      metalness: 0.2,
      transparent: true,
      opacity: 0.88,
    });

    this.buildSkyAndGround(grass, stone, marble);
    this.buildTerraceBalustrade(marble, gold);
    this.buildPalaceFacade(marble, stone, gold, roofMat, windowMat, bannerMat, bannerRed);
    this.buildGardenGreenery(hedge, foliage, trunk);
    this.buildFountains(marble, gold, waterMat);
    this.buildFloatingPetals();
  }

  private buildSkyAndGround(
    grass: THREE.Material,
    stone: THREE.Material,
    marble: THREE.Material,
  ): void {
    // Soft sky dome gradient
    const skyCanvas = document.createElement('canvas');
    skyCanvas.width = 16;
    skyCanvas.height = 256;
    const ctx = skyCanvas.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#4f89c9');
    grad.addColorStop(0.45, '#99c5e8');
    grad.addColorStop(0.75, '#e8e2d3');
    grad.addColorStop(1.0, '#c7d9b7');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 16, 256);
    const skyTex = new THREE.CanvasTexture(skyCanvas);
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(55, 24, 16),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false }),
    );
    this.group.add(sky);

    // Wide manicured palace lawn
    const lawn = new THREE.Mesh(new THREE.CylinderGeometry(42, 42, 0.4, 64), grass);
    lawn.position.y = ELEVATIONS.lawnTop - 0.2;
    lawn.receiveShadow = true;
    this.group.add(lawn);

    // Stone walkway leading toward palace & side paths
    const mainWalk = new THREE.Mesh(new THREE.BoxGeometry(BOARD_SIZE * 0.85, ELEVATIONS.mainWalkHeight, 34), stone);
    mainWalk.position.set(0, ELEVATIONS.mainWalkCenterY, -2);
    mainWalk.receiveShadow = true;
    this.group.add(mainWalk);

    const crossWalk = new THREE.Mesh(new THREE.BoxGeometry(34, ELEVATIONS.mainWalkHeight, 5.4), stone);
    crossWalk.position.set(0, ELEVATIONS.crossWalkCenterY, 0);
    crossWalk.receiveShadow = true;
    this.group.add(crossWalk);

    // Grand marble courtyard circle under the board
    const terrace = new THREE.Mesh(new THREE.CylinderGeometry(7.9, 8.3, ELEVATIONS.terraceHeight, 48), marble);
    terrace.position.y = ELEVATIONS.terraceCenterY;
    terrace.receiveShadow = true;
    this.group.add(terrace);
  }

  private buildTerraceBalustrade(marble: THREE.Material, gold: THREE.Material): void {
    const postPositions: Array<[number, number]> = [
      [-6.8, -6.8],
      [6.8, -6.8],
      [-6.8, 6.8],
      [6.8, 6.8],
    ];
    for (const [px, pz] of postPositions) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.05, 0.68), marble);
      post.position.set(px, 0.14, pz);
      post.castShadow = true;
      post.receiveShadow = true;
      this.group.add(post);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.14, 0.8), marble);
      cap.position.set(px, 0.72, pz);
      cap.castShadow = true;
      this.group.add(cap);

      const urn = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), gold);
      urn.position.set(px, 0.96, pz);
      urn.scale.y = 1.25;
      urn.castShadow = true;
      this.group.add(urn);
    }
  }

  private buildPalaceFacade(
    marble: THREE.Material,
    stone: THREE.Material,
    gold: THREE.Material,
    roofMat: THREE.Material,
    windowMat: THREE.Material,
    bannerBlue: THREE.Material,
    bannerRed: THREE.Material,
  ): void {
    const palace = new THREE.Group();
    palace.position.set(0, -0.62, -20.5);

    // Wide palace plinth / steps
    const steps = new THREE.Mesh(new THREE.BoxGeometry(28, 0.9, 9.5), stone);
    steps.position.set(0, 0.45, 2.2);
    steps.receiveShadow = true;
    palace.add(steps);

    // Main palace body
    const body = new THREE.Mesh(new THREE.BoxGeometry(25, 8.6, 6.8), marble);
    body.position.set(0, 5.1, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    palace.add(body);

    // Side wings
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(8, 6.6, 6.2), marble);
      wing.position.set(side * 15.8, 4.1, 0.6);
      wing.castShadow = true;
      wing.receiveShadow = true;
      palace.add(wing);

      const wingRoof = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.65, 6.7), roofMat);
      wingRoof.position.set(side * 15.8, 7.6, 0.6);
      palace.add(wingRoof);

      const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.3, 10.6, 16), marble);
      tower.position.set(side * 19.6, 5.8, 1.2);
      tower.castShadow = true;
      palace.add(tower);

      const spire = new THREE.Mesh(new THREE.ConeGeometry(2.45, 4.6, 16), roofMat);
      spire.position.set(side * 19.6, 13.3, 1.2);
      spire.castShadow = true;
      palace.add(spire);

      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), gold);
      finial.position.set(side * 19.6, 15.7, 1.2);
      palace.add(finial);
    }

    // Colonnade columns
    for (let i = -5; i <= 5; i++) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 7.4, 16), marble);
      col.position.set(i * 2.15, 4.6, 3.85);
      col.castShadow = true;
      palace.add(col);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.3, 0.95), gold);
      cap.position.set(i * 2.15, 8.35, 3.85);
      palace.add(cap);
    }

    // Golden cornice & central triangular pediment
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(26.2, 0.55, 8.2), gold);
    cornice.position.set(0, 9.5, 0.5);
    palace.add(cornice);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(25.6, 1.1, 7.2), roofMat);
    roof.position.set(0, 10.3, 0);
    palace.add(roof);

    const dome = new THREE.Mesh(new THREE.SphereGeometry(4.1, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), roofMat);
    dome.position.set(0, 10.7, 0);
    dome.castShadow = true;
    palace.add(dome);

    const domeRing = new THREE.Mesh(new THREE.TorusGeometry(4.1, 0.22, 10, 32), gold);
    domeRing.rotation.x = Math.PI / 2;
    domeRing.position.set(0, 10.75, 0);
    palace.add(domeRing);

    const domeFinial = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.2, 12), gold);
    domeFinial.position.set(0, 15.6, 0);
    palace.add(domeFinial);

    // Arched glowing palace windows
    for (let i = -4; i <= 4; i++) {
      if (i === 0) continue;
      for (const wy of [3.2, 6.6]) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.9, 0.16), windowMat);
        win.position.set(i * 2.25, wy, 3.45);
        palace.add(win);
      }
    }

    // Grand central arched doorway
    const door = new THREE.Mesh(new THREE.BoxGeometry(2.6, 4.4, 0.25), gold);
    door.position.set(0, 3.1, 3.42);
    palace.add(door);

    // Fluttering royal banners on columns
    const bannerSpots = [-6.45, -2.15, 2.15, 6.45];
    bannerSpots.forEach((bx, idx) => {
      const mat = idx % 2 === 0 ? bannerBlue : bannerRed;
      const b = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 3.1, 1, 6), mat);
      b.position.set(bx, 6.2, 4.32);
      palace.add(b);
      this.banners.push({ mesh: b, phase: idx * 1.4 });
    });

    this.group.add(palace);
  }

  private buildGardenGreenery(
    hedge: THREE.Material,
    foliage: THREE.Material,
    trunk: THREE.Material,
  ): void {
    // Symmetrical trimmed hedges framing the courtyard
    const hedgeSpecs: Array<[number, number, number, number]> = [
      [-10.8, -6.5, 4.6, 1.3],
      [10.8, -6.5, 4.6, 1.3],
      [-10.8, 6.5, 4.6, 1.3],
      [10.8, 6.5, 4.6, 1.3],
      [-10.5, -12.5, 1.4, 6.2],
      [10.5, -12.5, 1.4, 6.2],
    ];
    for (const [x, z, w, d] of hedgeSpecs) {
      const h = new THREE.Mesh(new THREE.BoxGeometry(w, 1.15, d), hedge);
      h.position.set(x, -0.05, z);
      h.castShadow = true;
      h.receiveShadow = true;
      this.group.add(h);
    }

    // Tall cypress trees around the garden perimeter
    const treeCoords: Array<[number, number, number]> = [
      [-12.5, -11.5, 1.15],
      [12.5, -11.5, 1.15],
      [-15.5, -7.2, 1.3],
      [15.5, -7.2, 1.3],
      [-14.2, 4.2, 1.05],
      [14.2, 4.2, 1.05],
      [-12.2, 9.8, 1.1],
      [12.2, 9.8, 1.1],
      [-8.5, -13.5, 0.95],
      [8.5, -13.5, 0.95],
    ];
    for (const [tx, tz, sc] of treeCoords) {
      const tree = new THREE.Group();
      tree.position.set(tx, -0.62, tz);
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * sc, 0.28 * sc, 1.6 * sc, 8), trunk);
      t.position.y = 0.8 * sc;
      t.castShadow = true;
      tree.add(t);

      const crown = new THREE.Mesh(new THREE.ConeGeometry(1.15 * sc, 5.2 * sc, 12), foliage);
      crown.position.y = 3.9 * sc;
      crown.castShadow = true;
      crown.receiveShadow = true;
      tree.add(crown);

      this.group.add(tree);
    }

    // Blooming rose bush clusters near terrace corners
    const roseColors = [0xff7fa3, 0xfff3f6, 0xe84a5f, 0xffd166];
    const bushSpots: Array<[number, number]> = [
      [-8.6, -4.4],
      [-8.6, 4.4],
      [8.6, -4.4],
      [8.6, 4.4],
      [-5.6, -8.5],
      [5.6, -8.5],
      [-5.6, 8.5],
      [5.6, 8.5],
    ];
    bushSpots.forEach(([bx, bz], idx) => {
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.72, 1), hedge);
      bush.position.set(bx, -0.18, bz);
      bush.scale.set(1.25, 0.82, 1.25);
      bush.castShadow = true;
      bush.receiveShadow = true;
      this.group.add(bush);

      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + idx * 0.5;
        const rose = new THREE.Mesh(
          new THREE.SphereGeometry(0.12, 8, 8),
          new THREE.MeshStandardMaterial({ color: roseColors[(i + idx) % roseColors.length], roughness: 0.55 }),
        );
        rose.position.set(
          bx + Math.cos(ang) * 0.52,
          0.16 + (i % 2) * 0.14,
          bz + Math.sin(ang) * 0.52,
        );
        this.group.add(rose);
      }
    });
  }

  private buildFountains(
    marble: THREE.Material,
    gold: THREE.Material,
    waterMat: THREE.Material,
  ): void {
    const spots: Array<[number, number]> = [
      [-11.6, 0],
      [11.6, 0],
    ];
    spots.forEach(([fx, fz], idx) => {
      const f = new THREE.Group();
      f.position.set(fx, -0.58, fz);

      const basin = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 1.85, 0.55, 24), marble);
      basin.position.y = 0.28;
      basin.castShadow = true;
      basin.receiveShadow = true;
      f.add(basin);

      const pool = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 1.78, 0.08, 24), waterMat);
      pool.position.y = 0.54;
      f.add(pool);

      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 1.35, 14), marble);
      pillar.position.y = 1.05;
      pillar.castShadow = true;
      f.add(pillar);

      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.38, 0.34, 20), gold);
      bowl.position.y = 1.75;
      bowl.castShadow = true;
      f.add(bowl);

      const topSpout = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.9, 12), waterMat);
      topSpout.position.y = 2.25;
      f.add(topSpout);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.35, 0.5, 28),
        new THREE.MeshBasicMaterial({ color: 0xe2f7ff, transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.6;
      f.add(ring);

      this.fountains.push({ ring, phase: idx * 1.5 });
      this.group.add(f);
    });
  }

  private buildFloatingPetals(): void {
    const geo = new THREE.PlaneGeometry(0.11, 0.07);
    const colors = [0xffb7c5, 0xffe4ea, 0xffeaa7];
    for (let i = 0; i < 42; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colors[i % colors.length],
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(
        (Math.random() - 0.5) * 20,
        1.2 + Math.random() * 6.5,
        (Math.random() - 0.5) * 18,
      );
      mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      this.group.add(mesh);
      this.petals.push({
        mesh,
        speed: 0.28 + Math.random() * 0.35,
        driftX: (Math.random() - 0.5) * 0.55,
        driftZ: (Math.random() - 0.5) * 0.45,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  update(dt: number): void {
    this.time += dt;

    for (const b of this.banners) {
      b.mesh.rotation.x = Math.sin(this.time * 2.1 + b.phase) * 0.09 + 0.04;
      b.mesh.rotation.z = Math.cos(this.time * 1.5 + b.phase) * 0.035;
    }

    for (const f of this.fountains) {
      const t = (this.time * 0.75 + f.phase) % 1;
      const scale = 0.6 + t * 2.6;
      f.ring.scale.set(scale, scale, 1);
      (f.ring.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.6;
    }

    for (const p of this.petals) {
      p.mesh.position.y -= p.speed * dt;
      p.mesh.position.x += (p.driftX + Math.sin(this.time + p.phase) * 0.35) * dt;
      p.mesh.position.z += (p.driftZ + Math.cos(this.time * 0.8 + p.phase) * 0.25) * dt;
      p.mesh.rotation.x += dt * 1.2;
      p.mesh.rotation.z += dt * 0.9;
      if (p.mesh.position.y < 0.2) {
        p.mesh.position.y = 7.4;
        p.mesh.position.x = (Math.random() - 0.5) * 20;
        p.mesh.position.z = (Math.random() - 0.5) * 18;
      }
    }
  }
}
