import * as THREE from 'three';
import type { PieceColor, PieceType } from '../types';
import { getPiecePalette } from './pieces';

interface Shard {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  life: number;
  maxLife: number;
}

interface RingWave {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  maxScale: number;
}

interface BeamEffect {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

export class CaptureFXManager {
  private readonly group = new THREE.Group();
  private shards: Shard[] = [];
  private rings: RingWave[] = [];
  private beams: BeamEffect[] = [];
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

  spawnShatter(position: THREE.Vector3, victimColor: PieceColor, attackerType: PieceType): void {
    const palette = getPiecePalette(victimColor);
    const count = attackerType === 'q' ? 38 : attackerType === 'r' ? 32 : attackerType === 'n' ? 28 : 22;
    const speedBase = attackerType === 'q' ? 5.6 : attackerType === 'r' ? 5.1 : attackerType === 'n' ? 4.8 : 4.1;

    const shardGeo = new THREE.TetrahedronGeometry(0.11, 0);
    const chunkGeo = new THREE.BoxGeometry(0.12, 0.16, 0.1);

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
        0.2 + Math.random() * 0.95,
        position.z + (Math.random() - 0.5) * 0.4,
      );
      mesh.castShadow = true;
      this.group.add(mesh);

      const angle = Math.random() * Math.PI * 2;
      const horiz = (0.4 + Math.random() * 0.85) * speedBase;
      const up = 2.6 + Math.random() * (attackerType === 'n' ? 4.8 : 3.9);

      this.shards.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(angle) * horiz, up, Math.sin(angle) * horiz),
        rotVel: new THREE.Vector3(
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 14,
        ),
        life: 0,
        maxLife: 0.95 + Math.random() * 0.55,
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
                ? 0xff9b6a
                : 0xf4d8a2;

    this.spawnRing(position, ringColor, attackerType === 'q' ? 2.8 : 2.1, 0.52);

    if (attackerType === 'q' || attackerType === 'k') {
      this.spawnRing(position, 0xffffff, 1.9, 0.36);
    }

    this.shakeIntensity =
      attackerType === 'q' ? 0.28 : attackerType === 'r' ? 0.25 : attackerType === 'n' ? 0.22 : attackerType === 'k' ? 0.2 : 0.12;
  }

  spawnRing(position: THREE.Vector3, color: number, maxScale: number, maxLife: number): void {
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
    mesh.position.set(position.x, 0.04, position.z);
    this.group.add(mesh);
    this.rings.push({ mesh, life: 0, maxLife, maxScale });
  }

  spawnBishopBeam(position: THREE.Vector3, color: PieceColor): void {
    const geo = new THREE.CylinderGeometry(0.08, 0.38, 6.5, 16, 1, true);
    const mat = new THREE.MeshBasicMaterial({
      color: color === 'w' ? 0xffe9a8 : 0x7fd4ff,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(position.x, 3.25, position.z);
    this.group.add(mesh);
    this.beams.push({ mesh, life: 0, maxLife: 0.42 });
  }

  spawnQueenAura(position: THREE.Vector3, color: PieceColor): void {
    const geo = new THREE.TorusGeometry(0.65, 0.06, 12, 36);
    const mat = new THREE.MeshBasicMaterial({
      color: color === 'w' ? 0xffd773 : 0xc084fc,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(position.x, 0.85, position.z);
    this.group.add(mesh);
    this.rings.push({ mesh, life: 0, maxLife: 0.55, maxScale: 3.1 });
  }

  update(dt: number): void {
    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 0.95);

    const gravity = -15.5;
    this.shards = this.shards.filter((s) => {
      s.life += dt;
      if (s.life >= s.maxLife) {
        this.group.remove(s.mesh);
        (s.mesh.material as THREE.Material).dispose();
        return false;
      }

      s.vel.y += gravity * dt;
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

    this.rings = this.rings.filter((r) => {
      r.life += dt;
      if (r.life >= r.maxLife) {
        this.group.remove(r.mesh);
        r.mesh.geometry.dispose();
        (r.mesh.material as THREE.Material).dispose();
        return false;
      }
      const t = r.life / r.maxLife;
      const ease = 1 - Math.pow(1 - t, 3);
      const scale = 0.4 + ease * r.maxScale;
      r.mesh.scale.set(scale, scale, 1);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.9;
      return true;
    });

    this.beams = this.beams.filter((b) => {
      b.life += dt;
      if (b.life >= b.maxLife) {
        this.group.remove(b.mesh);
        b.mesh.geometry.dispose();
        (b.mesh.material as THREE.Material).dispose();
        return false;
      }
      const t = b.life / b.maxLife;
      b.mesh.scale.set(1 - t * 0.55, 1, 1 - t * 0.55);
      (b.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.8;
      return true;
    });
  }

  clear(): void {
    this.shards.forEach((s) => {
      this.group.remove(s.mesh);
      (s.mesh.material as THREE.Material).dispose();
    });
    this.rings.forEach((r) => {
      this.group.remove(r.mesh);
      r.mesh.geometry.dispose();
      (r.mesh.material as THREE.Material).dispose();
    });
    this.beams.forEach((b) => {
      this.group.remove(b.mesh);
      b.mesh.geometry.dispose();
      (b.mesh.material as THREE.Material).dispose();
    });
    this.shards = [];
    this.rings = [];
    this.beams = [];
    this.shakeIntensity = 0;
  }
}
