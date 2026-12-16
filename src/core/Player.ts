/**
 * Player.ts —— 第一人称移动与碰撞：WASD 位移、鼠标视角、Shift 快走；无跳跃、无下蹲。
 * 碰撞采用墙体 AABB + 逐轴推回（先解 X 再解 Z），保证不穿墙也不会卡死。
 */

import * as THREE from 'three';
import type { Collider } from '../scenes/Archive';

export interface WalkWorld {
  colliders: Collider[];
  floorHeightAt(x: number, z: number): number;
}

const RADIUS = 0.33;
const EYE_HEIGHT = 1.62;
const BODY_HEIGHT = 1.7;
const WALK_SPEED = 2.4;
const RUN_SPEED = 4.2;
const ACCEL = 12;

export class Player {
  readonly camera: THREE.PerspectiveCamera;
  /** 脚底平面坐标，y 分量不使用 */
  readonly pos = new THREE.Vector3(0, 0, 3.5);
  yaw = 0;
  pitch = 0;
  feetY = 0;

  private readonly velocity = new THREE.Vector2();
  private readonly euler = new THREE.Euler(0, 0, 0, 'YXZ');
  private prevX = 0;
  private prevZ = 3.5;

  constructor() {
    this.camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.06, 80);
    this.syncCamera();
  }

  look(dx: number, dy: number): void {
    this.yaw -= dx * 0.0022;
    this.pitch -= dy * 0.0022;
    const limit = Math.PI / 2 - 0.06;
    this.pitch = Math.max(-limit, Math.min(limit, this.pitch));
    this.syncCamera();
  }

  /** 供自动化验收脚本设置朝向（与鼠标输入等价） */
  faceTo(x: number, z: number, targetY: number): void {
    const dx = x - this.pos.x;
    const dz = z - this.pos.z;
    const horizontal = Math.hypot(dx, dz) || 0.0001;
    this.yaw = Math.atan2(-dx, -dz);
    this.pitch = Math.atan2(targetY - (this.feetY + EYE_HEIGHT), horizontal);
    this.pitch = Math.max(-1.4, Math.min(1.4, this.pitch));
    this.syncCamera();
  }

  resize(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  update(dt: number, keys: Set<string>, world: WalkWorld): void {
    const speed = keys.has('ShiftLeft') || keys.has('ShiftRight') ? RUN_SPEED : WALK_SPEED;

    let forward = 0;
    let strafe = 0;
    if (keys.has('KeyW')) forward += 1;
    if (keys.has('KeyS')) forward -= 1;
    if (keys.has('KeyD')) strafe += 1;
    if (keys.has('KeyA')) strafe -= 1;

    const sin = Math.sin(this.yaw);
    const cos = Math.cos(this.yaw);
    let wishX = -sin * forward + cos * strafe;
    let wishZ = -cos * forward - sin * strafe;
    const len = Math.hypot(wishX, wishZ);
    if (len > 0.0001) {
      wishX = (wishX / len) * speed;
      wishZ = (wishZ / len) * speed;
    } else {
      wishX = 0;
      wishZ = 0;
    }

    const k = Math.min(1, dt * ACCEL);
    this.velocity.x += (wishX - this.velocity.x) * k;
    this.velocity.y += (wishZ - this.velocity.y) * k;

    this.prevX = this.pos.x;
    this.prevZ = this.pos.z;

    this.pos.x += this.velocity.x * dt;
    this.resolveAxis('x', world);
    this.pos.z += this.velocity.y * dt;
    this.resolveAxis('z', world);

    const target = world.floorHeightAt(this.pos.x, this.pos.z);
    this.feetY += (target - this.feetY) * Math.min(1, dt * 14);
    this.syncCamera();
  }

  private resolveAxis(axis: 'x' | 'z', world: WalkWorld): void {
    const feet = this.feetY;
    for (const c of world.colliders) {
      // 高度不重叠则忽略（楼梯扶手、门楣等）
      if (feet + BODY_HEIGHT <= c.minY || feet >= c.maxY) continue;
      const minX = c.minX - RADIUS;
      const maxX = c.maxX + RADIUS;
      const minZ = c.minZ - RADIUS;
      const maxZ = c.maxZ + RADIUS;
      if (this.pos.x <= minX || this.pos.x >= maxX) continue;
      if (this.pos.z <= minZ || this.pos.z >= maxZ) continue;
      if (axis === 'x') {
        if (this.prevX <= minX) this.pos.x = minX;
        else if (this.prevX >= maxX) this.pos.x = maxX;
        else this.pos.x = this.pos.x < (minX + maxX) / 2 ? minX : maxX;
        this.velocity.x = 0;
      } else {
        if (this.prevZ <= minZ) this.pos.z = minZ;
        else if (this.prevZ >= maxZ) this.pos.z = maxZ;
        else this.pos.z = this.pos.z < (minZ + maxZ) / 2 ? minZ : maxZ;
        this.velocity.y = 0;
      }
    }
  }

  private syncCamera(): void {
    this.camera.position.set(this.pos.x, this.feetY + EYE_HEIGHT, this.pos.z);
    this.euler.set(this.pitch, this.yaw, 0, 'YXZ');
    this.camera.quaternion.setFromEuler(this.euler);
  }
}
