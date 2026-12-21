import * as THREE from 'three';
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

  spawnShatter(
    position: THREE.Vector3,
    victimColor: PieceColor,
    attackerType: PieceType,
    attackDir?: THREE.Vector3,
  ): void {
    const palette = getPiecePalette(victimColor);
    const count = attackerType === 'q' ? 42 : attackerType === 'r' ? 34 : attackerType === 'n' ? 30 : 24;
    const speedBase = attackerType === 'q' ? 5.8 : attackerType === 'r' ? 5.3 : attackerType === 'n' ? 5.0 : 4.2;

    const shardGeo = new THREE.TetrahedronGeometry(0.11, 0);
    const chunkGeo = new THREE.BoxGeometry(0.12, 0.16, 0.1);
    const dir = attackDir && attackDir.lengthSq() > 0.001 ? attackDir.clone().normalize() : null;

    for (let i = 0; i < count; i++) {
      const useChunk = i % 3 === 0;
      const isTrim = i % 5 === 0;
      const mat = new THREE.MeshStandardMaterial({
        color: isTrim ? palette.trim : palette.body,
        roughness: isTrim ? 0.25 : 0.35,
        metalness: isTrim ? 0.85 : 0.15,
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
      const vx = Math.cos(angle) * horiz + (dir && (attackerType === 'p' || attackerType === 'r' || attackerType === 'k') ? dir.x * 2.8 : 0);
      const vz = Math.sin(angle) * horiz + (dir && (attackerType === 'p' || attackerType === 'r' || attackerType === 'k') ? dir.z * 2.8 : 0);
      const vy =
        attackerType === 'b'
          ? 2.2 + Math.random() * 4.2
          : 2.6 + Math.random() * (attackerType === 'n' ? 5.0 : 3.9);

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
        gravityScale: attackerType === 'b' ? 0.45 : 1.0,
      });
    }

    const ringColor =
      attackerType === 'b'
        ? 0x7fd4ff
        : attackerType === 'q'
          ? 0xffcf70
          : attackerType === 'k'
            ? 0xffe49e
            : attackerType === 'r'
              ? 0xff8b5a
              : attackerType === 'n'
                ? 0xffae66
                : 0xe6f2ff;

    this.spawnRing(position, ringColor, attackerType === 'q' ? 3.1 : 2.2, 0.52);
    if (attackerType === 'q' || attackerType === 'k') {
      this.spawnRing(position, 0xffffff, 2.0, 0.36);
    }

    this.shakeIntensity =
      attackerType === 'q' ? 0.3 : attackerType === 'r' ? 0.28 : attackerType === 'n' ? 0.24 : attackerType === 'k' ? 0.22 : 0.14;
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

  // Pawn skill: piercing spear thrust cone & streak
  spawnSpearThrust(from: THREE.Vector3, to: THREE.Vector3, color: PieceColor): void {
    const dir = new THREE.Vector3().subVectors(to, from);
    const len = Math.max(0.8, dir.length());
    const mid = from.clone().lerp(to, 0.55);
    const geo = new THREE.ConeGeometry(0.24, len * 1.15, 16, 1, true);
    const mat = new THREE.MeshBasicMaterial({
      color: color === 'w' ? 0xd9f2ff : 0xff9278,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(mid.x, 0.62, mid.z);
    const quat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.clone().normalize(),
    );
    mesh.quaternion.copy(quat);
    this.addFx(mesh, 0.32, (t, m) => {
      const s = 1 - t * 0.65;
      m.scale.set(s, 1 + t * 0.2, s);
      (m.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.9;
    });
  }

  // Rook skill: ground fissure cracks radiating from heavy warhammer slam
  spawnGroundCracks(position: THREE.Vector3): void {
    const count = 8;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const len = 0.75 + Math.random() * 0.65;
      const geo = new THREE.PlaneGeometry(0.085, len);
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xff9f4a : 0x2a231c,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.rotation.z = -angle;
      mesh.position.set(
        position.x + Math.sin(angle) * (len * 0.5 + 0.12),
        0.025,
        position.z + Math.cos(angle) * (len * 0.5 + 0.12),
      );
      this.addFx(mesh, 0.95, (t, m) => {
        const grow = Math.min(1, t * 5);
        m.scale.set(1, grow, 1);
        (m.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - Math.pow(t, 1.4)) * 0.9;
      });
    }
  }

  // Knight skill: warm dust burst ring on heavy cavalry landing
  spawnDustBurst(position: THREE.Vector3): void {
    const geo = new THREE.SphereGeometry(0.22, 10, 8);
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2;
      const mat = new THREE.MeshBasicMaterial({
        color: 0xe6d6b8,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(position.x, 0.16, position.z);
      const speed = 1.6 + Math.random() * 1.1;
      this.addFx(mesh, 0.55, (t, m) => {
        m.position.x = position.x + Math.cos(ang) * t * speed;
        m.position.z = position.z + Math.sin(ang) * t * speed;
        m.position.y = 0.16 + Math.sin(t * Math.PI) * 0.48;
        const s = 0.7 + t * 1.3;
        m.scale.setScalar(s);
        (m.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.62;
      });
    }
  }

  // Bishop skill: twin descending diagonal light beams + ground rune ring
  spawnBishopJudgment(position: THREE.Vector3, color: PieceColor): void {
    const beamColor = color === 'w' ? 0xffeaa1 : 0x7fd4ff;

    for (const tilt of [-0.36, 0.36]) {
      const geo = new THREE.CylinderGeometry(0.08, 0.28, 7.2, 16, 1, true);
      const mat = new THREE.MeshBasicMaterial({
        color: beamColor,
        transparent: true,
        opacity: 0.82,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(position.x, 3.4, position.z);
      mesh.rotation.z = tilt;
      this.addFx(mesh, 0.56, (t, m) => {
        const s = 1 - t * 0.55;
        m.scale.set(s, 1, s);
        (m.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.85;
      });
    }

    // Floating holy rune ring
    const ringGeo = new THREE.RingGeometry(0.46, 0.58, 6);
    const ringMat = new THREE.MeshBasicMaterial({
      color: beamColor,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(position.x, 0.06, position.z);
    this.addFx(ring, 0.68, (t, m) => {
      m.rotation.z = t * Math.PI * 2;
      const s = 0.8 + t * 0.9;
      m.scale.set(s, s, 1);
      (m.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.9;
    });

    // Rising holy motes
    const moteGeo = new THREE.OctahedronGeometry(0.065, 0);
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const moteMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      });
      const mote = new THREE.Mesh(moteGeo, moteMat);
      const rad = 0.25 + Math.random() * 0.35;
      mote.position.set(position.x + Math.cos(ang) * rad, 0.2, position.z + Math.sin(ang) * rad);
      const rise = 2.0 + Math.random() * 2.2;
      this.addFx(mote, 0.72, (t, m) => {
        m.position.y = 0.2 + t * rise;
        m.rotation.y = t * 6;
        (m.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.9;
      });
    }
  }

  // Queen skill: orbiting starfire blades converging into royal burst
  spawnQueenVortex(position: THREE.Vector3, color: PieceColor): void {
    const auraColor = color === 'w' ? 0xffd773 : 0xc084fc;
    this.spawnRing(position, auraColor, 3.2, 0.58, 0.75);
    this.spawnRing(position, 0xffffff, 2.4, 0.45, 0.45);

    const bladeGeo = new THREE.OctahedronGeometry(0.11, 0);
    for (let i = 0; i < 8; i++) {
      const startAng = (i / 8) * Math.PI * 2;
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? auraColor : 0xffffff,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
      });
      const blade = new THREE.Mesh(bladeGeo, mat);
      blade.scale.set(0.6, 2.1, 0.6);
      this.addFx(blade, 0.55, (t, m) => {
        const ang = startAng + t * Math.PI * 3.2;
        const rad = (1 - t) * 1.45;
        m.position.set(
          position.x + Math.cos(ang) * rad,
          0.55 + (1 - t) * 1.1,
          position.z + Math.sin(ang) * rad,
        );
        m.rotation.set(0, -ang, t * 8);
        (m.material as THREE.MeshBasicMaterial).opacity = 1 - Math.pow(t, 2);
      });
    }
  }

  // King skill: giant golden curved greatsword slash arc
  spawnSlashArc(position: THREE.Vector3, dir: THREE.Vector3, color: PieceColor, scale = 1): void {
    const arcGeo = new THREE.TorusGeometry(0.95 * scale, 0.095 * scale, 8, 28, Math.PI * 0.92);
    const arcMat = new THREE.MeshBasicMaterial({
      color: color === 'w' ? 0xffe48a : 0xff7060,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const arc = new THREE.Mesh(arcGeo, arcMat);
    arc.position.set(position.x, 0.85, position.z);
    const yaw = Math.atan2(dir.x, dir.z);
    arc.rotation.set(0.28, yaw + Math.PI / 2, -Math.PI * 0.15);
    this.addFx(arc, 0.44, (t, m) => {
      const s = 0.75 + t * 0.95;
      m.scale.setScalar(s);
      m.rotation.z = -Math.PI * 0.15 + t * 1.65;
      (m.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.95;
    });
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
