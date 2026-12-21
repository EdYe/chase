import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { Chess } from 'chess.js';
import {
  BOARD_HALF,
  BOARD_SIZE,
  ELEVATIONS,
  FILES,
  SQUARE_SIZE,
  facingYaw,
  indicesToSquare,
  squareToWorld,
} from '../chess/boardLayout';
import { getPieceProfile } from '../chess/pieceProfile';
import type { PieceColor, PieceType } from '../types';
import { CaptureFXManager } from './captureFx';
import { PalaceGarden } from './palaceGarden';
import { createPieceMesh } from './pieces';

interface ActiveAnimation {
  attackerMesh: THREE.Group;
  victimMesh: THREE.Group | null;
  attackerType: PieceType;
  attackerColor: PieceColor;
  victimColor: PieceColor | null;
  victimPos: THREE.Vector3 | null;
  from: THREE.Vector3;
  to: THREE.Vector3;
  elapsed: number;
  duration: number;
  impactFired: boolean;
  onImpact?: () => void;
  onComplete: () => void;
}

export class ChessScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly controls: OrbitControls;
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  private readonly fx: CaptureFXManager;
  private readonly garden: PalaceGarden;

  private readonly tileMeshes = new Map<string, THREE.Mesh>();
  private readonly highlightGroup = new THREE.Group();
  private readonly piecesGroup = new THREE.Group();
  private readonly pieceMeshes = new Map<string, THREE.Group>();

  private activeAnim: ActiveAnimation | null = null;
  private readonly clock = new THREE.Clock();
  private baseCamTargetOffset = new THREE.Vector3();
  private cameraTargetPos: THREE.Vector3 | null = null;
  private rafId = 0;

  onSquareClick: (square: string) => void = () => {};

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x9bc7ea);
    this.scene.fog = new THREE.FogExp2(0xd9e6f0, 0.014);

    this.camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 120);
    this.camera.position.set(0, 8.6, 10.2);

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.minDistance = 5.5;
    this.controls.maxDistance = 24;
    this.controls.maxPolarAngle = Math.PI * 0.46;
    this.controls.minPolarAngle = 0.18;
    this.controls.target.set(0, 0.35, 0);

    this.setupLights();
    this.garden = new PalaceGarden(this.scene);
    this.buildBoard();
    this.scene.add(this.highlightGroup);
    this.scene.add(this.piecesGroup);
    this.fx = new CaptureFXManager(this.scene);

    window.addEventListener('resize', this.handleResize);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.canvas.addEventListener('pointerup', this.handlePointerUp);

    this.animate();
  }

  private pointerDownPos = { x: 0, y: 0 };

  private handlePointerDown = (e: PointerEvent) => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private handlePointerUp = (e: PointerEvent) => {
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (Math.hypot(dx, dy) > 6) return;

    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    const targets = Array.from(this.tileMeshes.values());
    const hits = this.raycaster.intersectObjects(targets, false);
    if (hits.length > 0) {
      const square = hits[0].object.userData.square as string | undefined;
      if (square) this.onSquareClick(square);
    }
  };

  private handleResize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private setupLights(): void {
    const hemi = new THREE.HemisphereLight(0xdff0ff, 0x4b7746, 1.05);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff4d9, 2.35);
    sun.position.set(11, 18, 12);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 48;
    const s = 14;
    sun.shadow.camera.left = -s;
    sun.shadow.camera.right = s;
    sun.shadow.camera.top = s;
    sun.shadow.camera.bottom = -s;
    sun.shadow.bias = -0.0004;
    this.scene.add(sun);

    const rim = new THREE.DirectionalLight(0x9fd0ff, 0.72);
    rim.position.set(-10, 8, -11);
    this.scene.add(rim);
  }

  private buildBoard(): void {
    const frameGroup = new THREE.Group();

    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(BOARD_SIZE + 1.25, ELEVATIONS.plinthHeight, BOARD_SIZE + 1.25),
      new THREE.MeshStandardMaterial({ color: 0xede5d7, roughness: 0.42, metalness: 0.06 }),
    );
    plinth.position.y = ELEVATIONS.plinthCenterY;
    plinth.receiveShadow = true;
    plinth.castShadow = true;
    frameGroup.add(plinth);

    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(BOARD_SIZE + 0.24, ELEVATIONS.trimHeight, BOARD_SIZE + 0.24),
      new THREE.MeshStandardMaterial({ color: 0xd9b35f, roughness: 0.28, metalness: 0.82 }),
    );
    trim.position.y = ELEVATIONS.trimCenterY;
    trim.receiveShadow = true;
    frameGroup.add(trim);

    this.scene.add(frameGroup);

    const lightMat = new THREE.MeshStandardMaterial({ color: 0xf4ede0, roughness: 0.34, metalness: 0.04 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x3b5949, roughness: 0.38, metalness: 0.08 });
    const tileGeo = new THREE.BoxGeometry(SQUARE_SIZE, ELEVATIONS.tileHeight, SQUARE_SIZE);

    for (let rank = 0; rank < 8; rank++) {
      for (let file = 0; file < 8; file++) {
        const square = indicesToSquare(file, rank);
        const isLight = (file + rank) % 2 === 1;
        const tile = new THREE.Mesh(tileGeo, isLight ? lightMat : darkMat);
        const pos = squareToWorld(square, ELEVATIONS.tileCenterY);
        tile.position.copy(pos);
        tile.receiveShadow = true;
        tile.userData = { square };
        this.scene.add(tile);
        this.tileMeshes.set(square, tile);
      }
    }

    this.addBoardLabels();
  }

  private addBoardLabels(): void {
    const makeLabel = (text: string): THREE.Mesh => {
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 64;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#7d5d28';
      ctx.font = 'bold 34px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 32, 34);
      const tex = new THREE.CanvasTexture(c);
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.4), mat);
      mesh.rotation.x = -Math.PI / 2;
      return mesh;
    };

    for (let i = 0; i < 8; i++) {
      const offset = (i - 3.5) * SQUARE_SIZE;
      const fBottom = makeLabel(FILES[i].toUpperCase());
      fBottom.position.set(offset, ELEVATIONS.labelY, BOARD_HALF + 0.34);
      this.scene.add(fBottom);

      const fTop = makeLabel(FILES[i].toUpperCase());
      fTop.position.set(offset, ELEVATIONS.labelY, -BOARD_HALF - 0.34);
      this.scene.add(fTop);

      const rLeft = makeLabel(String(8 - i));
      rLeft.position.set(-BOARD_HALF - 0.34, ELEVATIONS.labelY, offset);
      this.scene.add(rLeft);

      const rRight = makeLabel(String(8 - i));
      rRight.position.set(BOARD_HALF + 0.34, ELEVATIONS.labelY, offset);
      this.scene.add(rRight);
    }
  }

  syncBoard(game: Chess): void {
    this.pieceMeshes.forEach((m) => this.piecesGroup.remove(m));
    this.pieceMeshes.clear();

    const board = game.board();
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const piece = board[r][f];
        if (!piece) continue;
        const square = indicesToSquare(f, 7 - r);
        const mesh = createPieceMesh(piece.type, piece.color);
        mesh.position.copy(squareToWorld(square, 0));
        this.piecesGroup.add(mesh);
        this.pieceMeshes.set(square, mesh);
      }
    }
  }

  setHighlights(
    selected: string | null,
    legalTargets: Array<{ square: string; isCapture: boolean }>,
    lastMove: { from: string; to: string } | null,
    checkSquare: string | null,
  ): void {
    while (this.highlightGroup.children.length > 0) {
      const child = this.highlightGroup.children.pop()!;
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        (child.material as THREE.Material).dispose();
      }
    }

    const addPlate = (square: string, color: number, opacity: number, y = 0.008) => {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(SQUARE_SIZE * 0.94, SQUARE_SIZE * 0.94),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }),
      );
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.copy(squareToWorld(square, y));
      this.highlightGroup.add(mesh);
    };

    if (lastMove) {
      addPlate(lastMove.from, 0xf2ca6b, 0.22, ELEVATIONS.highlightLastMoveY);
      addPlate(lastMove.to, 0xf2ca6b, 0.3, ELEVATIONS.highlightLastMoveY);
    }

    if (selected) {
      addPlate(selected, 0x62d5a7, 0.36, ELEVATIONS.highlightSelectedY);
    }

    if (checkSquare) {
      addPlate(checkSquare, 0xff4f4f, 0.52, ELEVATIONS.highlightCheckY);
    }

    for (const target of legalTargets) {
      const pos = squareToWorld(target.square, ELEVATIONS.highlightLegalY);
      if (target.isCapture) {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(SQUARE_SIZE * 0.32, SQUARE_SIZE * 0.44, 32),
          new THREE.MeshBasicMaterial({ color: 0xff6b57, transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.copy(pos);
        this.highlightGroup.add(ring);
      } else {
        const dot = new THREE.Mesh(
          new THREE.CircleGeometry(SQUARE_SIZE * 0.14, 24),
          new THREE.MeshBasicMaterial({ color: 0x62d5a7, transparent: true, opacity: 0.78 }),
        );
        dot.rotation.x = -Math.PI / 2;
        dot.position.copy(pos);
        this.highlightGroup.add(dot);
      }
    }
  }

  animateMove(options: {
    from: string;
    to: string;
    attackerType: PieceType;
    attackerColor: PieceColor;
    capturedSquare?: string | null;
    victimColor?: PieceColor | null;
    onImpact?: () => void;
    onComplete: () => void;
  }): void {
    const attackerMesh = this.pieceMeshes.get(options.from);
    if (!attackerMesh) {
      options.onComplete();
      return;
    }

    const victimSq = options.capturedSquare ?? options.to;
    const victimMesh = options.victimColor ? this.pieceMeshes.get(victimSq) ?? null : null;
    const isCapture = Boolean(options.victimColor && victimMesh);

    const duration = isCapture ? getPieceProfile(options.attackerType).captureDuration : 0.32;

    this.activeAnim = {
      attackerMesh,
      victimMesh,
      attackerType: options.attackerType,
      attackerColor: options.attackerColor,
      victimColor: options.victimColor ?? null,
      victimPos: isCapture ? squareToWorld(victimSq, 0) : null,
      from: squareToWorld(options.from, 0),
      to: squareToWorld(options.to, 0),
      elapsed: 0,
      duration,
      impactFired: false,
      onImpact: options.onImpact,
      onComplete: options.onComplete,
    };
  }

  setCameraForSide(side: PieceColor): void {
    const z = side === 'w' ? 9.6 : -9.6;
    this.cameraTargetPos = new THREE.Vector3(0, 8.8, z);
  }

  isAnimating(): boolean {
    return this.activeAnim !== null;
  }

  clearEffects(): void {
    this.fx.clear();
  }

  private triggerImpact(anim: ActiveAnimation): void {
    if (anim.impactFired) return;
    anim.impactFired = true;

    if (anim.victimMesh && anim.victimColor) {
      const fxPos = anim.victimPos ?? anim.to;
      const attackDir = new THREE.Vector3().subVectors(fxPos, anim.from).normalize();
      this.piecesGroup.remove(anim.victimMesh);
      this.fx.spawnShatter(fxPos, anim.victimColor, anim.attackerType, attackDir);

      switch (anim.attackerType) {
        case 'p':
          this.fx.spawnSpearThrust(anim.from, fxPos, anim.attackerColor);
          break;
        case 'r':
          this.fx.spawnGroundCracks(fxPos);
          break;
        case 'n':
          this.fx.spawnDustBurst(fxPos);
          break;
        case 'b':
          this.fx.spawnBishopJudgment(fxPos, anim.attackerColor);
          break;
        case 'q':
          this.fx.spawnQueenVortex(fxPos, anim.attackerColor);
          this.fx.spawnSlashArc(fxPos, attackDir, anim.attackerColor, 1.25);
          break;
        case 'k':
          this.fx.spawnSlashArc(fxPos, attackDir, anim.attackerColor, 1.15);
          break;
      }
      anim.onImpact?.();
    }
  }

  private updateAnimation(dt: number): void {
    const anim = this.activeAnim;
    if (!anim) return;

    anim.elapsed += dt;
    const t = Math.min(1, anim.elapsed / anim.duration);
    const dir = new THREE.Vector3().subVectors(anim.to, anim.from).normalize();
    const isCapture = Boolean(anim.victimMesh && anim.victimColor);
    const baseYaw = facingYaw(anim.attackerColor);

    if (!isCapture) {
      const ease = 1 - Math.pow(1 - t, 3);
      anim.attackerMesh.position.lerpVectors(anim.from, anim.to, ease);
      anim.attackerMesh.position.y = Math.sin(t * Math.PI) * 0.45;
    } else {
      const fxPos = anim.victimPos ?? anim.to;
      // Subtle victim stagger/tremble before impact
      if (!anim.impactFired && anim.victimMesh && t > 0.18) {
        const shiver = Math.sin(t * 75) * 0.055;
        anim.victimMesh.position.set(fxPos.x + shiver, 0, fxPos.z - shiver * 0.6);
        anim.victimMesh.rotation.x = anim.victimColor === 'w' ? 0.12 : -0.12;
      }

      switch (anim.attackerType) {
        case 'p': {
          // Foot soldier: crouch windup, then aggressive forward spear lunge
          if (t < 0.28) {
            const p = t / 0.28;
            anim.attackerMesh.position.copy(anim.from).addScaledVector(dir, -p * 0.22);
            anim.attackerMesh.rotation.x = -0.14 * p;
          } else {
            const p = Math.min(1, (t - 0.28) / 0.36);
            const ease = p * p;
            anim.attackerMesh.position.lerpVectors(
              anim.from.clone().addScaledVector(dir, -0.22),
              anim.to,
              ease,
            );
            anim.attackerMesh.position.y = Math.sin(p * Math.PI) * 0.35;
            anim.attackerMesh.rotation.x = 0.28 * Math.sin(p * Math.PI);
            if (p >= 0.82) this.triggerImpact(anim);
          }
          break;
        }
        case 'n': {
          // Mounted cavalry: rear up, parabolic leap overhead, lance dive & hoof slam
          if (t < 0.2) {
            const p = t / 0.2;
            anim.attackerMesh.position.copy(anim.from);
            anim.attackerMesh.position.y = p * 0.25;
            anim.attackerMesh.rotation.x = 0.34 * p;
          } else {
            const moveT = Math.min(1, (t - 0.2) / 0.56);
            const ease = moveT * moveT * (3 - 2 * moveT);
            anim.attackerMesh.position.lerpVectors(anim.from, anim.to, ease);
            anim.attackerMesh.position.y = Math.sin(moveT * Math.PI) * 3.25;
            anim.attackerMesh.rotation.x = moveT < 0.45 ? 0.28 : -0.36 * Math.sin(((moveT - 0.45) / 0.55) * Math.PI);
            if (t >= 0.66) this.triggerImpact(anim);
          }
          break;
        }
        case 'r': {
          // Heavy tower guard: brace back, ram forward, jump slightly & slam warhammer down
          if (t < 0.26) {
            const p = t / 0.26;
            anim.attackerMesh.position.copy(anim.from).addScaledVector(dir, -p * 0.5);
            anim.attackerMesh.rotation.x = 0.16 * p;
          } else {
            const p = Math.min(1, (t - 0.26) / 0.42);
            const ease = p * p;
            anim.attackerMesh.position.lerpVectors(
              anim.from.clone().addScaledVector(dir, -0.5),
              anim.to,
              ease,
            );
            anim.attackerMesh.position.y = Math.sin(p * Math.PI) * 0.62;
            anim.attackerMesh.rotation.x = -0.35 * Math.sin(p * Math.PI);
            if (p >= 0.88) this.triggerImpact(anim);
          }
          break;
        }
        case 'b': {
          // Cleric: levitate to summon twin sky beams of judgment, then glide gracefully onto the square
          if (t < 0.5) {
            const p = t / 0.5;
            anim.attackerMesh.position.copy(anim.from);
            anim.attackerMesh.position.y = Math.sin(p * Math.PI) * 0.72;
            anim.attackerMesh.rotation.y = baseYaw + Math.sin(p * Math.PI) * 0.22;
            if (t >= 0.32) this.triggerImpact(anim);
          } else {
            const p = (t - 0.5) / 0.5;
            const ease = 1 - Math.pow(1 - p, 3);
            anim.attackerMesh.position.lerpVectors(anim.from, anim.to, ease);
            anim.attackerMesh.position.y = Math.sin(p * Math.PI) * 0.28;
          }
          break;
        }
        case 'q': {
          // Queen: graceful ascent, spinning royal vortex dance, sweeping downward burst
          if (t < 0.52) {
            const p = t / 0.52;
            anim.attackerMesh.position.lerpVectors(anim.from, anim.to, p * 0.5);
            anim.attackerMesh.position.y = Math.sin(p * Math.PI * 0.5) * 1.65;
            anim.attackerMesh.rotation.y = baseYaw + p * Math.PI * 3;
          } else {
            const p = (t - 0.52) / 0.48;
            const ease = p * p;
            anim.attackerMesh.position.lerpVectors(
              anim.from.clone().lerp(anim.to, 0.5),
              anim.to,
              ease,
            );
            anim.attackerMesh.position.y = (1 - ease) * 1.65;
            anim.attackerMesh.rotation.y = baseYaw;
            anim.attackerMesh.rotation.x = -0.2 * Math.sin(p * Math.PI);
            if (t >= 0.68) this.triggerImpact(anim);
          }
          break;
        }
        default: {
          // King: regal advance, pause briefly upright, decisive overhead greatsword execution slash
          if (t < 0.38) {
            const p = t / 0.38;
            const ease = p * p * (3 - 2 * p);
            anim.attackerMesh.position.lerpVectors(anim.from, anim.to.clone().addScaledVector(dir, -0.55), ease);
            anim.attackerMesh.position.y = Math.sin(p * Math.PI) * 0.55;
            anim.attackerMesh.rotation.x = 0.22 * p;
          } else {
            const p = Math.min(1, (t - 0.38) / 0.42);
            const ease = p * p;
            anim.attackerMesh.position.lerpVectors(
              anim.to.clone().addScaledVector(dir, -0.55),
              anim.to,
              ease,
            );
            anim.attackerMesh.position.y = Math.sin(p * Math.PI) * 0.32;
            anim.attackerMesh.rotation.x = -0.34 * Math.sin(p * Math.PI);
            if (p >= 0.68) this.triggerImpact(anim);
          }
          break;
        }
      }
    }

    if (t >= 1) {
      if (isCapture) this.triggerImpact(anim);
      anim.attackerMesh.position.copy(anim.to);
      anim.attackerMesh.rotation.set(0, baseYaw, 0);
      const done = anim.onComplete;
      this.activeAnim = null;
      done();
    }
  }

  private animate = () => {
    this.rafId = requestAnimationFrame(this.animate);
    const dt = Math.min(0.05, this.clock.getDelta());

    if (this.cameraTargetPos) {
      this.camera.position.lerp(this.cameraTargetPos, Math.min(1, dt * 4.5));
      if (this.camera.position.distanceTo(this.cameraTargetPos) < 0.08) {
        this.camera.position.copy(this.cameraTargetPos);
        this.cameraTargetPos = null;
      }
    }

    this.updateAnimation(dt);
    this.garden.update(dt);
    this.fx.update(dt);

    const shake = this.fx.getShakeOffset();
    this.controls.target.copy(this.baseCamTargetOffset).add(shake);
    this.controls.update();

    this.renderer.render(this.scene, this.camera);
  };

  dispose(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.dispose();
  }
}
