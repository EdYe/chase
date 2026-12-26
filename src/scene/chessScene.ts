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
  chargeFired: boolean;
  specialFired: boolean;
  impactFired: boolean;
  duelYaw: number;
  victimYaw: number;
  duelCamPos: THREE.Vector3 | null;
  duelCamTarget: THREE.Vector3 | null;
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
  private baseCamTargetOffset = new THREE.Vector3(0, 0.35, 0);
  private cameraTargetPos: THREE.Vector3 | null = null;
  private savedCamPos: THREE.Vector3 | null = null;
  private savedCamTarget: THREE.Vector3 | null = null;
  private restoreCamPos: THREE.Vector3 | null = null;
  private restoreCamTarget: THREE.Vector3 | null = null;
  private hitStopTimer = 0;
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
    onCaptureStart?: () => void;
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

    const fromPos = squareToWorld(options.from, 0);
    const toPos = squareToWorld(options.to, 0);
    const victimPos = isCapture ? squareToWorld(victimSq, 0) : null;
    const duration = isCapture ? getPieceProfile(options.attackerType).captureDuration : 0.32;

    const attackVec = new THREE.Vector3().subVectors(victimPos ?? toPos, fromPos);
    const attackDir = attackVec.lengthSq() > 0.0001 ? attackVec.clone().normalize() : new THREE.Vector3(0, 0, -1);
    const duelYaw = Math.atan2(-attackDir.x, -attackDir.z);
    const victimYaw = Math.atan2(attackDir.x, attackDir.z);

    let duelCamPos: THREE.Vector3 | null = null;
    let duelCamTarget: THREE.Vector3 | null = null;

    if (isCapture && victimPos) {
      // Save current player camera to smoothly restore after the wuxia execution
      this.savedCamPos = this.restoreCamPos ? this.restoreCamPos.clone() : this.camera.position.clone();
      this.savedCamTarget = this.restoreCamTarget ? this.restoreCamTarget.clone() : this.baseCamTargetOffset.clone();
      this.restoreCamPos = null;
      this.restoreCamTarget = null;
      this.cameraTargetPos = null;
      this.controls.enabled = false;

      const mid = fromPos.clone().lerp(victimPos, 0.56);
      const sideA = new THREE.Vector3(-attackDir.z, 0, attackDir.x);
      const toCam = new THREE.Vector3().subVectors(this.camera.position, mid);
      const side = sideA.dot(toCam) >= 0 ? sideA : sideA.clone().negate();

      duelCamPos = mid
        .clone()
        .addScaledVector(side, 3.85)
        .addScaledVector(attackDir, -1.25);
      duelCamPos.y = 2.75;
      duelCamTarget = new THREE.Vector3(mid.x, 0.72, mid.z);

      options.onCaptureStart?.();
    }

    this.activeAnim = {
      attackerMesh,
      victimMesh,
      attackerType: options.attackerType,
      attackerColor: options.attackerColor,
      victimColor: options.victimColor ?? null,
      victimPos,
      from: fromPos,
      to: toPos,
      elapsed: 0,
      duration,
      chargeFired: false,
      specialFired: false,
      impactFired: false,
      duelYaw,
      victimYaw,
      duelCamPos,
      duelCamTarget,
      onImpact: options.onImpact,
      onComplete: options.onComplete,
    };
  }

  setCameraForSide(side: PieceColor): void {
    const z = side === 'w' ? 9.6 : -9.6;
    this.restoreCamPos = null;
    this.restoreCamTarget = null;
    this.baseCamTargetOffset.set(0, 0.35, 0);
    this.cameraTargetPos = new THREE.Vector3(0, 8.8, z);
    this.controls.enabled = true;
  }

  isAnimating(): boolean {
    return this.activeAnim !== null;
  }

  clearEffects(): void {
    this.fx.clear();
    this.hitStopTimer = 0;
    this.restoreCamPos = null;
    this.restoreCamTarget = null;
    this.savedCamPos = null;
    this.savedCamTarget = null;
    this.controls.enabled = true;
  }

  private triggerImpact(anim: ActiveAnimation): void {
    if (anim.impactFired) return;
    anim.impactFired = true;

    if (anim.victimMesh && anim.victimColor) {
      const fxPos = anim.victimPos ?? anim.to;
      const attackDir = new THREE.Vector3().subVectors(fxPos, anim.from).normalize();
      this.piecesGroup.remove(anim.victimMesh);
      this.fx.spawnShatter(fxPos, anim.victimColor, anim.attackerType, attackDir, anim.attackerColor);

      // Brief wuxia hit-stop freeze frame for visceral martial arts impact
      this.hitStopTimer = 0.11;

      switch (anim.attackerType) {
        case 'p':
          this.fx.spawnSpearThrust(anim.from, fxPos, anim.attackerColor);
          break;
        case 'r':
          this.fx.spawnGroundCracks(fxPos);
          break;
        case 'n':
          this.fx.spawnDustBurst(fxPos);
          this.fx.spawnSpearThrust(anim.from, fxPos, anim.attackerColor);
          break;
        case 'b':
          this.fx.spawnBishopJudgment(fxPos, anim.attackerColor);
          break;
        case 'q':
          this.fx.spawnQueenVortex(fxPos, anim.attackerColor);
          this.fx.spawnSlashArc(fxPos, attackDir, anim.attackerColor, 1.32);
          break;
        case 'k':
          this.fx.spawnSlashArc(fxPos, attackDir, anim.attackerColor, 1.28);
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
    const rawDir = new THREE.Vector3().subVectors(anim.to, anim.from);
    const dir = rawDir.lengthSq() > 0.0001 ? rawDir.normalize() : new THREE.Vector3(0, 0, -1);
    const isCapture = Boolean(anim.victimMesh && anim.victimColor);
    const baseYaw = facingYaw(anim.attackerColor);

    if (!isCapture) {
      const ease = 1 - Math.pow(1 - t, 3);
      anim.attackerMesh.position.lerpVectors(anim.from, anim.to, ease);
      anim.attackerMesh.position.y = Math.sin(t * Math.PI) * 0.45;
    } else {
      const fxPos = anim.victimPos ?? anim.to;

      // Trigger initial wuxia qi-gathering aura around attacker
      if (!anim.chargeFired && t >= 0.04) {
        anim.chargeFired = true;
        this.fx.spawnQiCharge(anim.from, anim.attackerColor, anim.attackerType === 'k' || anim.attackerType === 'q' ? 1.2 : 0.95);
      }

      // Face attacker toward victim during the martial arts duel, and victim faces attacker in alarm
      if (t < 0.86) {
        anim.attackerMesh.rotation.y = anim.duelYaw;
      } else {
        const settleT = (t - 0.86) / 0.14;
        const delta = Math.atan2(Math.sin(baseYaw - anim.duelYaw), Math.cos(baseYaw - anim.duelYaw));
        anim.attackerMesh.rotation.y = anim.duelYaw + delta * settleT;
      }

      if (!anim.impactFired && anim.victimMesh) {
        anim.victimMesh.rotation.y = anim.victimYaw;
        if (t > 0.25) {
          const intensity = Math.min(1, (t - 0.25) / 0.35);
          const shiver = Math.sin(t * 85) * 0.065 * intensity;
          anim.victimMesh.position.set(fxPos.x + shiver, 0, fxPos.z - shiver * 0.6);
          anim.victimMesh.rotation.x = 0.18 * intensity;
        }
      }

      switch (anim.attackerType) {
        case 'p': {
          // Pawn ("回馬破甲槍"): low qi stance -> agile dash + spinning rapid triple spear thrust -> crisp landing
          if (t < 0.26) {
            const p = t / 0.26;
            anim.attackerMesh.position.copy(anim.from).addScaledVector(dir, -p * 0.3);
            anim.attackerMesh.position.y = 0;
            anim.attackerMesh.rotation.x = -0.18 * p;
          } else if (t < 0.68) {
            const p = (t - 0.26) / 0.42;
            const ease = p * p;
            const strikePoint = anim.from.clone().lerp(fxPos, 0.72);
            const thrustPulse = Math.sin(p * Math.PI * 3) * 0.14;
            anim.attackerMesh.position.lerpVectors(
              anim.from.clone().addScaledVector(dir, -0.3),
              strikePoint,
              ease,
            );
            anim.attackerMesh.position.addScaledVector(dir, thrustPulse);
            anim.attackerMesh.position.y = Math.sin(p * Math.PI) * 0.42;
            anim.attackerMesh.rotation.x = 0.34 * Math.sin(p * Math.PI);
            anim.attackerMesh.rotation.y = anim.duelYaw + Math.sin(p * Math.PI * 3) * 0.35;
            if (!anim.specialFired && p >= 0.45) {
              anim.specialFired = true;
              this.fx.spawnSpearThrust(anim.attackerMesh.position, fxPos, anim.attackerColor);
            }
            if (p >= 0.92) this.triggerImpact(anim);
          } else {
            this.triggerImpact(anim);
            const p = (t - 0.68) / 0.32;
            const ease = 1 - Math.pow(1 - p, 3);
            const strikePoint = anim.from.clone().lerp(fxPos, 0.72);
            anim.attackerMesh.position.lerpVectors(strikePoint, anim.to, ease);
            anim.attackerMesh.position.y = Math.sin(p * Math.PI) * 0.24;
            anim.attackerMesh.rotation.x = (1 - ease) * 0.15;
          }
          break;
        }
        case 'r': {
          // Rook ("泰山壓頂鎚"): deep horse stance -> high acrobatic flip leap -> earth-shattering hammer drop
          if (t < 0.24) {
            const p = t / 0.24;
            anim.attackerMesh.position.copy(anim.from).addScaledVector(dir, -p * 0.38);
            anim.attackerMesh.position.y = 0;
            anim.attackerMesh.rotation.x = 0.22 * p;
          } else if (t < 0.68) {
            const p = (t - 0.24) / 0.44;
            const ease = p * p * (3 - 2 * p);
            anim.attackerMesh.position.lerpVectors(
              anim.from.clone().addScaledVector(dir, -0.38),
              anim.to,
              ease,
            );
            anim.attackerMesh.position.y = Math.sin(p * Math.PI) * 2.55;
            // Forward martial somersault slam
            anim.attackerMesh.rotation.x = -p * Math.PI * 2;
            if (p >= 0.92) this.triggerImpact(anim);
          } else {
            this.triggerImpact(anim);
            const p = (t - 0.68) / 0.32;
            anim.attackerMesh.position.copy(anim.to);
            anim.attackerMesh.position.y = Math.sin(p * Math.PI) * 0.14 * (1 - p);
            anim.attackerMesh.rotation.x = -0.28 * (1 - p);
          }
          break;
        }
        case 'n': {
          // Knight ("踏雲奔雷槍"): warhorse rears high -> qinggong cloud-stepping arc -> diving thunder lance strike
          if (t < 0.24) {
            const p = t / 0.24;
            anim.attackerMesh.position.copy(anim.from);
            anim.attackerMesh.position.y = p * 0.34;
            anim.attackerMesh.rotation.x = 0.42 * p;
          } else if (t < 0.72) {
            const p = (t - 0.24) / 0.48;
            const ease = p * p * (3 - 2 * p);
            anim.attackerMesh.position.lerpVectors(anim.from, anim.to, ease);
            anim.attackerMesh.position.y = Math.sin(p * Math.PI) * 3.35;
            anim.attackerMesh.rotation.x = p < 0.45 ? 0.34 : -0.42 * Math.sin(((p - 0.45) / 0.55) * Math.PI);
            if (!anim.specialFired && p >= 0.35) {
              anim.specialFired = true;
              this.fx.spawnRing(anim.attackerMesh.position, 0xffd27a, 1.8, 0.45, anim.attackerMesh.position.y);
            }
            if (p >= 0.9) this.triggerImpact(anim);
          } else {
            this.triggerImpact(anim);
            const p = (t - 0.72) / 0.28;
            anim.attackerMesh.position.copy(anim.to);
            anim.attackerMesh.position.y = 0;
            anim.attackerMesh.rotation.x = -0.22 * (1 - p);
          }
          break;
        }
        case 'b': {
          // Bishop ("太極八卦陣"): levitate -> manifest spinning Taiji Bagua array under victim -> Yin-Yang sky beams -> glide
          if (!anim.specialFired && t >= 0.14) {
            anim.specialFired = true;
            this.fx.spawnBaguaArray(fxPos, anim.duration * 0.72);
          }
          if (t < 0.58) {
            const p = t / 0.58;
            anim.attackerMesh.position.copy(anim.from);
            anim.attackerMesh.position.y = Math.sin(p * Math.PI) * 0.95;
            anim.attackerMesh.rotation.y = anim.duelYaw + Math.sin(p * Math.PI * 2) * 0.28;
            if (t >= 0.48) this.triggerImpact(anim);
          } else {
            this.triggerImpact(anim);
            const p = (t - 0.58) / 0.42;
            const ease = 1 - Math.pow(1 - p, 3);
            anim.attackerMesh.position.lerpVectors(anim.from, anim.to, ease);
            anim.attackerMesh.position.y = Math.sin(p * Math.PI) * 0.42;
          }
          break;
        }
        case 'q': {
          // Queen ("天女飛花劍舞"): qinggong ascent -> orbiting whirlwind dance around victim -> converging sword storm
          if (t < 0.62) {
            const p = t / 0.62;
            const orbitCenter = anim.from.clone().lerp(fxPos, Math.min(1, p * 1.45));
            const orbitRadius = (1 - p * 0.65) * 0.95;
            const ang = p * Math.PI * 3.5;
            anim.attackerMesh.position.set(
              orbitCenter.x + Math.cos(ang) * orbitRadius * Math.sin(p * Math.PI),
              Math.sin(p * Math.PI * 0.75) * 1.85,
              orbitCenter.z + Math.sin(ang) * orbitRadius * Math.sin(p * Math.PI),
            );
            anim.attackerMesh.rotation.y = anim.duelYaw + p * Math.PI * 6;
            if (!anim.specialFired && p >= 0.52) {
              anim.specialFired = true;
              this.fx.spawnQueenVortex(fxPos, anim.attackerColor);
            }
          } else {
            const p = (t - 0.62) / 0.38;
            const ease = p * p;
            const startDrop = anim.attackerMesh.position.clone();
            anim.attackerMesh.position.lerpVectors(startDrop, anim.to, Math.min(1, ease * 1.35));
            anim.attackerMesh.position.y = Math.max(0, (1 - Math.min(1, p * 1.4)) * 1.35);
            anim.attackerMesh.rotation.x = -0.26 * Math.sin(p * Math.PI);
            if (p >= 0.25) this.triggerImpact(anim);
          }
          break;
        }
        default: {
          // King ("皇極霸天斬"): regal stride -> dramatic sword-raised pause -> decisive overhead execution cleave
          const approachPos = anim.to.clone().addScaledVector(dir, -0.78);
          if (t < 0.34) {
            const p = t / 0.34;
            const ease = p * p * (3 - 2 * p);
            anim.attackerMesh.position.lerpVectors(anim.from, approachPos, ease);
            anim.attackerMesh.position.y = Math.sin(p * Math.PI) * 0.36;
            anim.attackerMesh.rotation.x = 0.22 * p;
          } else if (t < 0.52) {
            // Dramatic wuxia poise before the supreme cleave
            const p = (t - 0.34) / 0.18;
            anim.attackerMesh.position.copy(approachPos);
            anim.attackerMesh.position.y = p * 0.45;
            anim.attackerMesh.rotation.x = 0.22 + 0.24 * p;
            if (!anim.specialFired && p >= 0.35) {
              anim.specialFired = true;
              this.fx.spawnQiCharge(approachPos, anim.attackerColor, 1.35);
            }
          } else if (t < 0.76) {
            const p = (t - 0.52) / 0.24;
            const ease = p * p;
            anim.attackerMesh.position.lerpVectors(approachPos, anim.to, ease);
            anim.attackerMesh.position.y = (1 - ease) * 0.45;
            anim.attackerMesh.rotation.x = 0.46 - 0.88 * ease;
            if (p >= 0.72) this.triggerImpact(anim);
          } else {
            this.triggerImpact(anim);
            const p = (t - 0.76) / 0.24;
            anim.attackerMesh.position.copy(anim.to);
            anim.attackerMesh.position.y = 0;
            anim.attackerMesh.rotation.x = -0.42 * (1 - p);
          }
          break;
        }
      }
    }

    if (t >= 1) {
      if (isCapture) this.triggerImpact(anim);
      anim.attackerMesh.position.copy(anim.to);
      anim.attackerMesh.rotation.set(0, baseYaw, 0);

      if (isCapture && this.savedCamPos && this.savedCamTarget) {
        this.restoreCamPos = this.savedCamPos.clone();
        this.restoreCamTarget = this.savedCamTarget.clone();
        this.savedCamPos = null;
        this.savedCamTarget = null;
      }

      const done = anim.onComplete;
      this.activeAnim = null;
      done();
    }
  }

  private animate = () => {
    this.rafId = requestAnimationFrame(this.animate);
    const dt = Math.min(0.05, this.clock.getDelta());

    // Handle wuxia hit-stop (brief slow-motion freeze on impact)
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      this.fx.update(dt * 0.35);
    } else {
      this.updateAnimation(dt);
      this.fx.update(dt);
    }

    // Dynamic camera transitions: duel close-up -> restore player camera -> side flip
    if (this.activeAnim?.duelCamPos && this.activeAnim.duelCamTarget) {
      const lerpAlpha = Math.min(1, dt * 6.2);
      this.camera.position.lerp(this.activeAnim.duelCamPos, lerpAlpha);
      this.baseCamTargetOffset.lerp(this.activeAnim.duelCamTarget, lerpAlpha);
    } else if (this.restoreCamPos && this.restoreCamTarget) {
      const lerpAlpha = Math.min(1, dt * 5.2);
      this.camera.position.lerp(this.restoreCamPos, lerpAlpha);
      this.baseCamTargetOffset.lerp(this.restoreCamTarget, lerpAlpha);
      if (
        this.camera.position.distanceTo(this.restoreCamPos) < 0.08 &&
        this.baseCamTargetOffset.distanceTo(this.restoreCamTarget) < 0.05
      ) {
        this.camera.position.copy(this.restoreCamPos);
        this.baseCamTargetOffset.copy(this.restoreCamTarget);
        this.restoreCamPos = null;
        this.restoreCamTarget = null;
        this.controls.enabled = true;
      }
    } else if (this.cameraTargetPos) {
      this.camera.position.lerp(this.cameraTargetPos, Math.min(1, dt * 4.5));
      if (this.camera.position.distanceTo(this.cameraTargetPos) < 0.08) {
        this.camera.position.copy(this.cameraTargetPos);
        this.cameraTargetPos = null;
      }
    }

    this.garden.update(dt);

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
