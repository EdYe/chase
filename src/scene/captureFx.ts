import * as THREE from 'three';
import { getPieceProfile } from '../chess/pieceProfile';
import type { PieceColor, PieceType } from '../types';
import { getPiecePalette } from './pieces';

interface Shard {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  life: number;
  maxLife: number;
  gravityScale: number;
}

interface ScalingFx {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  update: (t: number, mesh: THREE.Mesh) => void;
}

// Create a reusable procedural Taiji + Bagua canvas texture for the Bishop's wuxia array
let cachedBaguaTex: THREE.CanvasTexture | null = null;
function getBaguaTexture(): THREE.CanvasTexture {
  if (cachedBaguaTex) return cachedBaguaTex;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Outer golden-cyan rings
  ctx.strokeStyle = 'rgba(255, 232, 165, 0.95)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 118, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 86, 0, Math.PI * 2);
  ctx.stroke();

  // Eight Bagua trigrams around the outer ring
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((i * Math.PI) / 4);
    ctx.strokeStyle = 'rgba(255, 240, 190, 0.92)';
    ctx.lineWidth = 3.5;
    for (let bar = 0; bar < 3; bar++) {
      const y = -94 - bar * 7;
      const isBroken = ((i >> bar) & 1) === 1;
      if (isBroken) {
        ctx.beginPath();
        ctx.moveTo(-14, y);
        ctx.lineTo(-3, y);
        ctx.moveTo(3, y);
        ctx.lineTo(14, y);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(-14, y);
        ctx.lineTo(14, y);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Central Taiji (Yin-Yang) emblem
  const r = 56;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(248, 244, 230, 0.92)';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, r, -Math.PI / 2, Math.PI / 2);
  ctx.arc(cx, cy + r / 2, r / 2, Math.PI / 2, -Math.PI / 2, true);
  ctx.arc(cx, cy - r / 2, r / 2, Math.PI / 2, -Math.PI / 2, false);
  ctx.closePath();
  ctx.fillStyle = 'rgba(22, 26, 36, 0.92)';
  ctx.fill();

  // Yin-Yang dots
  ctx.beginPath();
  ctx.arc(cx, cy - r / 2, 7.5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(22, 26, 36, 0.95)';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy + r / 2, 7.5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(248, 244, 230, 0.95)';
  ctx.fill();
  ctx.restore();

  cachedBaguaTex = new THREE.CanvasTexture(c);
  return cachedBaguaTex;
}

export class CaptureFXManager {
  private readonly group = new THREE.Group();
  private shards: Shard[] = [];
  private effects: ScalingFx[] = [];
  private shakeIntensity = 0;

  constructor(parent: THREE.Scene) {
    parent.add(this.group);
  }

  getShakeOffset(): THREE.Vector3 {
    if (this.shakeIntensity <= 0.002) {
      return new THREE.Vector3();
    }
    return new THREE.Vector3(
      (Math.random() - 0.5) * this.shakeIntensity,
      (Math.random() - 0.5) * this.shakeIntensity * 0.65,
      (Math.random() - 0.5) * this.shakeIntensity,
    );
  }

  private addFx(mesh: THREE.Mesh, maxLife: number, update: (t: number, mesh: THREE.Mesh) => void): void {
    this.group.add(mesh);
    this.effects.push({ mesh, life: 0, maxLife, update });
  }

  // Wuxia ink-splash & qi aura charge ring around attacker before striking
  spawnQiCharge(position: THREE.Vector3, color: PieceColor, scale = 1): void {
    const auraColor = color === 'w' ? 0xffe49e : 0xff6b6b;
    const inkColor = 0x161922;

    // Expanding ground qi ring
    this.spawnRing(position, auraColor, 1.85 * scale, 0.42, 0.05);
    this.spawnRing(position, inkColor, 1.55 * scale, 0.36, 0.045);

    // Rising ink & golden qi wisps spiraling around the attacker
    const wispGeo = new THREE.OctahedronGeometry(0.065 * scale, 0);
    for (let i = 0; i < 10; i++) {
      const startAng = (i / 10) * Math.PI * 2;
      const isInk = i % 2 === 0;
      const mat = new THREE.MeshBasicMaterial({
        color: isInk ? inkColor : auraColor,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(wispGeo, mat);
      mesh.scale.set(0.7, 1.8, 0.7);
      const radBase = (0.35 + (i % 3) * 0.14) * scale;
      this.addFx(mesh, 0.52, (t, m) => {
        const ang = startAng + t * Math.PI * 2.8;
        const rad = radBase * (1 - t * 0.55);
        m.position.set(
          position.x + Math.cos(ang) * rad,
          0.18 + t * 1.35 * scale,
          position.z + Math.sin(ang) * rad,
        );
        m.rotation.y = -ang;
        (m.material as THREE.MeshBasicMaterial).opacity = Math.sin(t * Math.PI) * 0.92;
      });
    }
  }

  // Dramatic wuxia ink-wash splatter & glowing sparks on impact
  spawnInkBurst(position: THREE.Vector3, attackerColor: PieceColor): void {
    const qiColor = attackerColor === 'w' ? 0xffe28a : 0xff5a5a;
    const dropGeo = new THREE.SphereGeometry(0.11, 8, 6);

    for (let i = 0; i < 16; i++) {
      const isInk = i % 3 !== 0;
      const mat = new THREE.MeshBasicMaterial({
        color: isInk ? 0x151821 : qiColor,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(dropGeo, mat);
      const ang = (i / 16) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
      const speed = 1.8 + Math.random() * 2.4;
      const rise = 0.6 + Math.random() * 1.4;
      const sx = 0.6 + Math.random() * 1.2;
      mesh.scale.set(sx, sx * 0.65, sx * 1.8);
      mesh.position.set(position.x, 0.55, position.z);
      this.addFx(mesh, 0.56, (t, m) => {
        const ease = 1 - Math.pow(1 - t, 2.2);
        m.position.set(
          position.x + Math.cos(ang) * ease * speed,
          0.55 + Math.sin(t * Math.PI) * rise,
          position.z + Math.sin(ang) * ease * speed,
        );
        m.rotation.y = -ang;
        (m.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.92;
      });
    }
  }

  spawnShatter(
    position: THREE.Vector3,
    victimColor: PieceColor,
    attackerType: PieceType,
    attackDir?: THREE.Vector3,
    attackerColor: PieceColor = 'w',
  ): void {
    const palette = getPiecePalette(victimColor);
    const profile = getPieceProfile(attackerType);
    const count = profile.shardCount;
    const speedBase = profile.shardSpeed;

    const shardGeo = new THREE.TetrahedronGeometry(0.11, 0);
    const chunkGeo = new THREE.BoxGeometry(0.12, 0.16, 0.1);
    const dir = attackDir && attackDir.lengthSq() > 0.001 ? attackDir.clone().normalize() : null;

    for (let i = 0; i < count; i++) {
      const useChunk = i % 3 === 0;
      const isTrim = i % 5 === 0;
      const isInk = i % 4 === 1;
      const mat = new THREE.MeshStandardMaterial({
        color: isInk ? 0x161922 : isTrim ? palette.trim : palette.body,
        roughness: isTrim ? 0.25 : 0.38,
        metalness: isTrim ? 0.85 : 0.12,
        transparent: true,
        opacity: 1,
      });

      const mesh = new THREE.Mesh(useChunk ? chunkGeo : shardGeo, mat);
      const scale = 0.55 + Math.random() * 1.15;
      mesh.scale.set(scale, scale * (0.7 + Math.random() * 0.9), scale);
      mesh.position.set(
        position.x + (Math.random() - 0.5) * 0.4,
        0.22 + Math.random() * 1.0,
        position.z + (Math.random() - 0.5) * 0.4,
      );
      mesh.castShadow = true;
      this.group.add(mesh);

      const angle = Math.random() * Math.PI * 2;
      const horiz = (0.35 + Math.random() * 0.85) * speedBase;
      const vx = Math.cos(angle) * horiz + (dir && profile.directionalShatter ? dir.x * 3.1 : 0);
      const vz = Math.sin(angle) * horiz + (dir && profile.directionalShatter ? dir.z * 3.1 : 0);
      const vy =
        attackerType === 'b'
          ? 2.2 + Math.random() * 4.2
          : 2.6 + Math.random() * (attackerType === 'n' ? 5.2 : 4.0);

      this.shards.push({
        mesh,
        vel: new THREE.Vector3(vx, vy, vz),
        rotVel: new THREE.Vector3(
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 14,
        ),
        life: 0,
        maxLife: 0.95 + Math.random() * 0.6,
        gravityScale: profile.shardGravityScale,
      });
    }

    this.spawnRing(position, profile.ringColor, profile.ringMaxScale, 0.56);
    if (profile.doubleRing) {
      this.spawnRing(position, 0x161922, profile.ringMaxScale * 0.82, 0.44, 0.045);
      this.spawnRing(position, 0xffffff, 2.1, 0.36, 0.05);
    }
    this.spawnInkBurst(position, attackerColor);

    this.shakeIntensity = profile.shakeIntensity;
  }

  spawnRing(position: THREE.Vector3, color: number, maxScale: number, maxLife: number, y = 0.04): void {
    const geo = new THREE.RingGeometry(0.18, 0.34, 36);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(position.x, y, position.z);
    this.addFx(mesh, maxLife, (t, m) => {
      const ease = 1 - Math.pow(1 - t, 3);
      const scale = 0.35 + ease * maxScale;
      m.scale.set(scale, scale, 1);
      (m.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.9;
    });
  }

  // Pawn wuxia skill: rapid triple spear-qi thrust streaks ("回馬破甲槍")
  spawnSpearThrust(from: THREE.Vector3, to: THREE.Vector3, color: PieceColor): void {
    const dir = new THREE.Vector3().subVectors(to, from);
    const len = Math.max(0.95, dir.length());
    const norm = dir.clone().normalize();
    const perp = new THREE.Vector3(-norm.z, 0, norm.x);
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), norm);

    const offsets = [
      { side: 0, dy: 0.64, rad: 0.24, c: color === 'w' ? 0xd9f2ff : 0xff9278, dur: 0.36 },
      { side: -0.18, dy: 0.52, rad: 0.14, c: 0x161922, dur: 0.28 },
      { side: 0.18, dy: 0.76, rad: 0.14, c: 0xffe59c, dur: 0.32 },
    ];

    for (const o of offsets) {
      const mid = from.clone().lerp(to, 0.58).addScaledVector(perp, o.side);
      const geo = new THREE.ConeGeometry(o.rad, len * 1.22, 16, 1, true);
      const mat = new THREE.MeshBasicMaterial({
        color: o.c,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(mid.x, o.dy, mid.z);
      mesh.quaternion.copy(quat);
      this.addFx(mesh, o.dur, (t, m) => {
        const s = 1 - t * 0.62;
        m.scale.set(s, 1 + t * 0.28, s);
        (m.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.9;
      });
    }
  }

  // Rook wuxia skill: mountain-splitting ground fissures & shockwave ("泰山壓頂鎚")
  spawnGroundCracks(position: THREE.Vector3): void {
    const count = 10;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.22;
      const len = 0.9 + Math.random() * 0.75;
      const geo = new THREE.PlaneGeometry(0.1, len);
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xff9f4a : 0x181a22,
        transparent: true,
        opacity: 0.94,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.rotation.z = -angle;
      mesh.position.set(
        position.x + Math.sin(angle) * (len * 0.5 + 0.12),
        0.028,
        position.z + Math.cos(angle) * (len * 0.5 + 0.12),
      );
      this.addFx(mesh, 1.05, (t, m) => {
        const grow = Math.min(1, t * 5.5);
        m.scale.set(1, grow, 1);
        (m.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - Math.pow(t, 1.4)) * 0.92;
      });
    }
  }

  // Knight wuxia skill: cloud-stepping dust & thunder rings ("踏雲奔雷槍")
  spawnDustBurst(position: THREE.Vector3): void {
    const geo = new THREE.SphereGeometry(0.24, 10, 8);
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const mat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? 0xffd27a : 0xe6d6b8,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(position.x, 0.16, position.z);
      const speed = 1.8 + Math.random() * 1.25;
      this.addFx(mesh, 0.62, (t, m) => {
        m.position.x = position.x + Math.cos(ang) * t * speed;
        m.position.z = position.z + Math.sin(ang) * t * speed;
        m.position.y = 0.16 + Math.sin(t * Math.PI) * 0.58;
        const s = 0.72 + t * 1.4;
        m.scale.setScalar(s);
        (m.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.7;
      });
    }
  }

  // Bishop wuxia skill: spinning Taiji Bagua ground array ("太極八卦陣")
  spawnBaguaArray(position: THREE.Vector3, duration = 1.15): void {
    const geo = new THREE.PlaneGeometry(2.15, 2.15);
    const mat = new THREE.MeshBasicMaterial({
      map: getBaguaTexture(),
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(position.x, 0.055, position.z);
    this.addFx(mesh, duration, (t, m) => {
      const grow = Math.min(1, t * 4.5);
      const scale = 0.45 + grow * 0.68;
      m.scale.set(scale, scale, 1);
      m.rotation.z = t * Math.PI * 2.2;
      const fade = t < 0.75 ? 0.95 : ((1 - t) / 0.25) * 0.95;
      (m.material as THREE.MeshBasicMaterial).opacity = Math.max(0, fade);
    });
  }

  // Bishop wuxia skill: twin Yin-Yang sky beams + floating motes
  spawnBishopJudgment(position: THREE.Vector3, color: PieceColor): void {
    const beamColor = color === 'w' ? 0xffeaa1 : 0x7fd4ff;

    for (const [idx, tilt] of [-0.34, 0.34].entries()) {
      const geo = new THREE.CylinderGeometry(0.09, 0.3, 7.6, 16, 1, true);
      const mat = new THREE.MeshBasicMaterial({
        color: idx === 0 ? beamColor : 0x181c28,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(position.x, 3.6, position.z);
      mesh.rotation.z = tilt;
      this.addFx(mesh, 0.62, (t, m) => {
        const s = 1 - t * 0.55;
        m.scale.set(s, 1, s);
        (m.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.88;
      });
    }

    // Rising taiji motes
    const moteGeo = new THREE.OctahedronGeometry(0.07, 0);
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2;
      const moteMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xffffff : 0x181c28,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      });
      const mote = new THREE.Mesh(moteGeo, moteMat);
      const rad = 0.28 + Math.random() * 0.42;
      mote.position.set(position.x + Math.cos(ang) * rad, 0.2, position.z + Math.sin(ang) * rad);
      const rise = 2.2 + Math.random() * 2.2;
      this.addFx(mote, 0.78, (t, m) => {
        m.position.y = 0.2 + t * rise;
        m.rotation.y = t * 6;
        (m.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.92;
      });
    }
  }

  // Queen wuxia skill: orbiting flying swords + blossom petals converging ("天女飛花劍舞")
  spawnQueenVortex(position: THREE.Vector3, color: PieceColor): void {
    const auraColor = color === 'w' ? 0xffd773 : 0xf472b6;
    this.spawnRing(position, auraColor, 3.4, 0.62, 0.78);
    this.spawnRing(position, 0x161922, 2.7, 0.5, 0.46);

    const bladeGeo = new THREE.OctahedronGeometry(0.11, 0);
    for (let i = 0; i < 12; i++) {
      const startAng = (i / 12) * Math.PI * 2;
      const mat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? 0x161922 : i % 2 === 0 ? auraColor : 0xffffff,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
      });
      const blade = new THREE.Mesh(bladeGeo, mat);
      blade.scale.set(0.45, 2.6, 0.45);
      this.addFx(blade, 0.64, (t, m) => {
        const ang = startAng + t * Math.PI * 3.8;
        const rad = (1 - t) * 1.65;
        m.position.set(
          position.x + Math.cos(ang) * rad,
          0.45 + (1 - t) * 1.35,
          position.z + Math.sin(ang) * rad,
        );
        m.rotation.set(0.4, -ang, t * 9);
        (m.material as THREE.MeshBasicMaterial).opacity = 1 - Math.pow(t, 2);
      });
    }
  }

  // King & Queen wuxia skill: dual ink-brush + glowing qi crescent slash arc ("皇極霸天斬")
  spawnSlashArc(position: THREE.Vector3, dir: THREE.Vector3, color: PieceColor, scale = 1): void {
    const yaw = Math.atan2(dir.x, dir.z);
    const layers = [
      { c: color === 'w' ? 0xffe48a : 0xff6254, r: 1.02 * scale, tube: 0.1 * scale, tilt: 0.28 },
      { c: 0x141720, r: 1.18 * scale, tube: 0.068 * scale, tilt: -0.22 },
    ];

    for (const layer of layers) {
      const arcGeo = new THREE.TorusGeometry(layer.r, layer.tube, 8, 30, Math.PI * 0.96);
      const arcMat = new THREE.MeshBasicMaterial({
        color: layer.c,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const arc = new THREE.Mesh(arcGeo, arcMat);
      arc.position.set(position.x, 0.88, position.z);
      arc.rotation.set(layer.tilt, yaw + Math.PI / 2, -Math.PI * 0.18);
      this.addFx(arc, 0.5, (t, m) => {
        const s = 0.72 + t * 1.05;
        m.scale.setScalar(s);
        m.rotation.z = -Math.PI * 0.18 + t * 1.75;
        (m.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.95;
      });
    }
  }

  update(dt: number): void {
    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 0.98);

    const gravity = -15.5;
    this.shards = this.shards.filter((s) => {
      s.life += dt;
      if (s.life >= s.maxLife) {
        this.group.remove(s.mesh);
        (s.mesh.material as THREE.Material).dispose();
        return false;
      }

      s.vel.y += gravity * s.gravityScale * dt;
      s.mesh.position.addScaledVector(s.vel, dt);

      if (s.mesh.position.y < 0.06) {
        s.mesh.position.y = 0.06;
        s.vel.y *= -0.38;
        s.vel.x *= 0.76;
        s.vel.z *= 0.76;
      }

      s.mesh.rotation.x += s.rotVel.x * dt;
      s.mesh.rotation.y += s.rotVel.y * dt;
      s.mesh.rotation.z += s.rotVel.z * dt;

      const t = s.life / s.maxLife;
      const mat = s.mesh.material as THREE.MeshStandardMaterial;
      mat.opacity = Math.max(0, 1 - Math.pow(t, 1.8));
      return true;
    });

    this.effects = this.effects.filter((fx) => {
      fx.life += dt;
      if (fx.life >= fx.maxLife) {
        this.group.remove(fx.mesh);
        fx.mesh.geometry.dispose();
        (fx.mesh.material as THREE.Material).dispose();
        return false;
      }
      fx.update(fx.life / fx.maxLife, fx.mesh);
      return true;
    });
  }

  clear(): void {
    this.shards.forEach((s) => {
      this.group.remove(s.mesh);
      (s.mesh.material as THREE.Material).dispose();
    });
    this.effects.forEach((fx) => {
      this.group.remove(fx.mesh);
      fx.mesh.geometry.dispose();
      (fx.mesh.material as THREE.Material).dispose();
    });
    this.shards = [];
    this.effects = [];
    this.shakeIntensity = 0;
  }
}
