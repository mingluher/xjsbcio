/**
 * Archive.ts —— 档案馆场景：一层大厅（接待台／登记簿／时钟）＋ 二层走廊（三扇门，条件满足后出现第四扇）。
 * 全部几何为程序化长方体，编号与平面图使用程序化画布贴图，不加载任何外部资源。
 */

import * as THREE from 'three';
import type { Zone } from '../core/GameState';

/** 轴对齐碰撞盒：走廊侧墙、门板、家具等都以此推回玩家 */
export interface Collider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY: number;
  maxY: number;
}

export interface Interactable {
  key: string;
  label: string;
  object: THREE.Object3D;
}

// 场景尺度（米）
const HALL = { x1: -10, x2: 9, z1: -7, z2: 8 };
const UPPER_FLOOR = 3.2;
const UPPER_CEIL = 6;
const STAIR = { x1: 4, x2: 9, z1: 5, z2: 8, steps: 10 };
const CORR = { x1: 12, x2: 26, z1: 5, z2: 8 };
const WALL_T = 0.3;
const END_X_INITIAL = 21.5;
const ROOM_A = { x1: 13, x2: 17, z1: 0.5, z2: 5 - WALL_T / 2 };
const ROOM_D = { x1: 22, x2: 26, z1: 0.5, z2: 5 - WALL_T / 2 };
/** 走廊侧墙（z=5）上的门洞：01 普通档案室 / 02 员工办公室 / 03 锁住的门 / 04 条件满足后出现 */
const DOOR_OPENINGS: Array<[number, number]> = [
  [14.45, 15.55],
  [16.95, 18.05],
  [19.45, 20.55],
  [22.95, 24.05],
];

const MAT = {
  floor: new THREE.MeshStandardMaterial({ color: 0x2a2e32, roughness: 0.95, metalness: 0.02 }),
  wall: new THREE.MeshStandardMaterial({ color: 0x474d53, roughness: 0.96 }),
  wallDark: new THREE.MeshStandardMaterial({ color: 0x353a3f, roughness: 0.96 }),
  trim: new THREE.MeshStandardMaterial({ color: 0x6b7379, roughness: 0.85 }),
  desk: new THREE.MeshStandardMaterial({ color: 0x3b4045, roughness: 0.8 }),
  door: new THREE.MeshStandardMaterial({ color: 0x50575d, roughness: 0.9 }),
  doorFrame: new THREE.MeshStandardMaterial({ color: 0x5b6269, roughness: 0.9 }),
  paper: new THREE.MeshStandardMaterial({ color: 0xd6d3c9, roughness: 0.95 }),
  paperDim: new THREE.MeshStandardMaterial({ color: 0xb4b1a6, roughness: 0.95 }),
  mark: new THREE.MeshStandardMaterial({ color: 0x8d8676, roughness: 0.9 }),
  metal: new THREE.MeshStandardMaterial({ color: 0x7b838a, roughness: 0.5, metalness: 0.4 }),
  lamp: new THREE.MeshStandardMaterial({ color: 0xdfe8ef, emissive: 0x9fb6c8, emissiveIntensity: 0.9 }),
};

export class Archive {
  readonly scene = new THREE.Scene();
  readonly colliders: Collider[] = [];
  readonly interactables: Interactable[] = [];

  private elapsed = 0;
  private revealed = false;
  private clockSecond: THREE.Object3D | null = null;
  private clockMinute: THREE.Object3D | null = null;
  private door01Group: THREE.Group | null = null;
  private door01Collider: Collider | null = null;
  private endWallA: THREE.Mesh | null = null;
  private endWallACollider: Collider | null = null;
  private fourthDoorGroup: THREE.Group | null = null;
  private plaque05: THREE.Mesh | null = null;
  private hiddenLight: THREE.PointLight | null = null;
  private farLight: THREE.PointLight | null = null;

  constructor() {
    this.scene.background = new THREE.Color(0x111417);
    this.scene.fog = new THREE.Fog(0x111417, 16, 46);
    this.buildLights();
    this.buildHall();
    this.buildStair();
    this.buildCorridor();
    this.buildArchiveRoom();
    this.buildHiddenRoom();
  }

  /** 每帧更新的场景动态：只有墙上的时钟指针 */
  update(dt: number): void {
    this.elapsed += dt;
    if (this.clockSecond) this.clockSecond.rotation.z = -(this.elapsed / 60) * Math.PI * 2;
    if (this.clockMinute) this.clockMinute.rotation.z = -(this.elapsed / 3600) * Math.PI * 2;
  }

  /** 脚底高度：一层为 0，楼梯按坡面插值，二层为 3.2 */
  floorHeightAt(x: number, z: number): number {
    if (x >= STAIR.x1 && x <= STAIR.x2 && z >= STAIR.z1 && z <= STAIR.z2) {
      return ((x - STAIR.x1) / (STAIR.x2 - STAIR.x1)) * UPPER_FLOOR;
    }
    if (x > STAIR.x2 && x <= ROOM_D.x2 && z >= ROOM_A.z1 && z <= CORR.z2) return UPPER_FLOOR;
    return 0;
  }

  /** 区域判定：用于"离开走廊走到大厅再回来"这一空间动作 */
  zoneAt(x: number, feetY: number): Zone {
    if (feetY > 1.6) return x >= CORR.x1 ? 'corridor' : 'landing';
    return 'hall';
  }

  /** 条件满足且玩家已离开并再次进入走廊时调用：走廊尽头后移，第四扇无编号的门出现（幂等） */
  revealFourthDoor(): boolean {
    if (this.revealed) return false;
    this.revealed = true;
    if (this.endWallA) this.endWallA.visible = false;
    if (this.endWallACollider) {
      const i = this.colliders.indexOf(this.endWallACollider);
      if (i >= 0) this.colliders.splice(i, 1);
    }
    if (this.fourthDoorGroup) this.fourthDoorGroup.visible = true;
    if (this.plaque05) this.plaque05.visible = true;
    if (this.hiddenLight) this.hiddenLight.intensity = 18;
    if (this.farLight) this.farLight.intensity = 20;
    return true;
  }

  setDoor01Open(open: boolean): void {
    if (!this.door01Group) return;
    this.door01Group.rotation.y = open ? 1.95 : 0;
    if (!this.door01Collider) return;
    const i = this.colliders.indexOf(this.door01Collider);
    if (open && i >= 0) this.colliders.splice(i, 1);
    if (!open && i < 0) this.colliders.push(this.door01Collider);
  }

  interactKeyOf(object: THREE.Object3D): string | null {
    let o: THREE.Object3D | null = object;
    while (o) {
      const key = o.userData.interactKey;
      if (typeof key === 'string') return key;
      o = o.parent;
    }
    return null;
  }

  labelOf(key: string): string {
    return this.interactables.find((i) => i.key === key)?.label ?? '';
  }

  hideInteractable(key: string): void {
    const item = this.interactables.find((i) => i.key === key);
    if (!item) return;
    item.object.visible = false;
    item.object.traverse((o) => {
      delete o.userData.interactKey;
    });
  }

  // ---------------------------------------------------------------- 构建

  private box(
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material,
    collider = false,
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    if (collider) {
      this.colliders.push({
        minX: x - w / 2,
        maxX: x + w / 2,
        minZ: z - d / 2,
        maxZ: z + d / 2,
        minY: y - h / 2,
        maxY: y + h / 2,
      });
    }
    return mesh;
  }

  private mark(key: string, label: string, object: THREE.Object3D): void {
    object.traverse((o) => {
      o.userData.interactKey = key;
    });
    this.interactables.push({ key, label, object });
  }

  private buildLights(): void {
    this.scene.add(new THREE.HemisphereLight(0x93a1ad, 0x1b1e21, 0.58));
    this.scene.add(new THREE.AmbientLight(0x3d454c, 0.55));

    const lampAt = (x: number, y: number, z: number, intensity: number, distance = 18): THREE.PointLight => {
      const light = new THREE.PointLight(0xdfe9f2, intensity, distance, 2);
      light.position.set(x, y, z);
      this.scene.add(light);
      return light;
    };

    lampAt(-1, 5.2, -1.5, 120, 26);
    lampAt(-1, 2.9, 0.6, 22, 13);
    lampAt(-6.5, 5.2, 4.5, 55, 16);
    const corridorA = lampAt(15, 5.5, 6.5, 18, 12);
    corridorA.name = 'light-corridor-01';
    lampAt(18.8, 5.5, 6.5, 15, 12);
    this.farLight = lampAt(23.5, 5.5, 6.5, 0, 14);
    lampAt(15, 5.4, 2.6, 20, 11);
    this.hiddenLight = lampAt(24.2, 5.4, 2.6, 0, 11);

    // 楼梯口顶灯
    lampAt(7.5, 5.4, 6.5, 24, 12);
    // 灯具本体
    this.box(1.1, 0.07, 0.4, -1, 5.98, -1.5, MAT.lamp);
    this.box(1.1, 0.07, 0.4, 15, 5.98, 6.5, MAT.lamp);
    this.box(1.1, 0.07, 0.4, 18.8, 5.98, 6.5, MAT.lamp);
  }

  private buildHall(): void {
    // 地面与天花
    this.box(19, 0.2, 15, -0.5, -0.1, 0.5, MAT.floor);
    this.box(19, 0.2, 15, -0.5, 6.1, 0.5, MAT.wallDark);

    // 外墙
    this.box(WALL_T, 6.1, 15.3, HALL.x1, 3.05, 0.5, MAT.wall, true);
    this.box(19.3, 6.1, WALL_T, -0.5, 3.05, HALL.z1, MAT.wall, true);
    this.box(19.3, 6.1, WALL_T, -0.5, 3.05, HALL.z2, MAT.wall, true);

    // 右侧墙：z 5—8 留出通往楼梯平台的洞口
    this.box(WALL_T, 6.1, 12, HALL.x2, 3.05, -1, MAT.wall, true);
    // 梯段下方的墙只作视觉补面，不参与碰撞（坡面本身是可行走面）
    this.box(WALL_T, 3.16, 3, HALL.x2, 1.58, 6.5, MAT.wall);
    this.box(WALL_T, 0.9, 3, HALL.x2, 5.65, 6.5, MAT.wall);

    // 左侧档案柜
    for (const z of [-3.6, -0.4, 2.8, 5.6]) this.box(0.8, 2.2, 2.4, -9.2, 1.1, z, MAT.wallDark, true);

    // 接待台
    this.box(7, 1.1, 1.7, -1, 0.55, -3.2, MAT.desk, true);
    this.box(7.2, 0.06, 1.9, -1, 1.13, -3.2, MAT.trim);
    this.box(6.6, 1.02, 0.6, -1, 0.51, -4.5, MAT.desk, true);
    // 台后隔断
    this.box(9, 2.4, 0.16, -1.5, 1.2, -5.4, MAT.wallDark, true);

    // 登记簿（可交互）
    const register = this.box(0.52, 0.045, 0.36, -2.2, 1.185, -3.2, MAT.paper);
    this.mark('register', '登记簿', register);
    // 工作证（可交互）
    const badge = this.box(0.4, 0.022, 0.26, 0.6, 1.174, -3.2, MAT.paper);
    this.box(0.4, 0.026, 0.07, 0.6, 1.176, -3.29, MAT.paperDim);
    this.mark('badge', '工作证', badge);

    // 墙上的钟
    const clock = new THREE.Group();
    clock.position.set(-1, 3.7, -6.82);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 0.08), MAT.trim);
    clock.add(frame);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.62, 40), MAT.paperDim);
    face.position.z = 0.05;
    clock.add(face);
    const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.34, 0.012), MAT.wallDark);
    hourHand.position.set(0, 0.15, 0.07);
    clock.add(hourHand);
    this.clockMinute = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.5, 0.012), MAT.wallDark);
    this.clockMinute.position.set(0, 0.22, 0.075);
    clock.add(this.clockMinute);
    this.clockSecond = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.56, 0.01), MAT.metal);
    this.clockSecond.position.set(0, 0.24, 0.08);
    clock.add(this.clockSecond);
    this.scene.add(clock);
  }

  private buildStair(): void {
    const stepW = (STAIR.x2 - STAIR.x1) / STAIR.steps;
    const stepH = UPPER_FLOOR / STAIR.steps;
    const depth = STAIR.z2 - STAIR.z1;
    for (let i = 0; i < STAIR.steps; i += 1) {
      const top = stepH * (i + 1);
      // 每级台阶做成实心块，侧立面自然形成梯段剖面
      this.box(stepW, top, depth, STAIR.x1 + stepW * (i + 0.5), top / 2, (STAIR.z1 + STAIR.z2) / 2, MAT.floor);
    }
    // 楼梯侧挡（不可从大厅一侧跨上梯段）
    this.colliders.push({ minX: STAIR.x1, maxX: STAIR.x2, minZ: STAIR.z1 - 0.06, maxZ: STAIR.z1, minY: 0, maxY: 6 });

    // 楼梯平台
    this.box(3, 0.2, 3, 10.5, UPPER_FLOOR - 0.1, 6.5, MAT.floor);
    this.box(3, 0.2, 3, 10.5, UPPER_CEIL + 0.1, 6.5, MAT.wallDark);
    // 平台临大厅一侧的墙（防止跌落）
    this.box(3, 2.9, WALL_T, 10.5, UPPER_FLOOR + 1.45, 5, MAT.wall, true);
  }

  private buildCorridor(): void {
    // 地面、天花：一次铺到走廊尽头（第四扇门出现后露出的那一段也在其中）
    this.box(CORR.x2 - CORR.x1, 0.2, CORR.z2 - CORR.z1, (CORR.x1 + CORR.x2) / 2, UPPER_FLOOR - 0.1, 6.5, MAT.floor);
    this.box(CORR.x2 - CORR.x1, 0.2, CORR.z2 - CORR.z1, (CORR.x1 + CORR.x2) / 2, UPPER_CEIL + 0.1, 6.5, MAT.wallDark);

    // 走廊一侧外墙
    this.box(CORR.x2 - 9, 2.9, WALL_T, (CORR.x2 + 9) / 2, UPPER_FLOOR + 1.45, CORR.z2, MAT.wall, true);

    // 门洞侧墙（z=5）：按门洞切开
    let cursor = CORR.x1;
    for (const [a, b] of DOOR_OPENINGS) {
      if (a > cursor) this.box(a - cursor, 2.8, WALL_T, (a + cursor) / 2, UPPER_FLOOR + 1.4, 5, MAT.wall, true);
      // 门楣
      this.box(b - a, 0.7, WALL_T, (a + b) / 2, UPPER_FLOOR + 2.45, 5, MAT.wall);
      cursor = b;
    }
    if (cursor < CORR.x2) {
      this.box(CORR.x2 - cursor, 2.8, WALL_T, (CORR.x2 + cursor) / 2, UPPER_FLOOR + 1.4, 5, MAT.wall, true);
    }

    // 01 普通档案室：可以推开
    const door01 = this.makeDoor(14.45, 1.1, MAT.door);
    this.door01Group = door01.group;
    this.door01Collider = door01.collider;
    this.colliders.push(door01.collider);
    this.mark('door01', '普通档案室的门', door01.panel);

    // 02 员工办公室：推不动
    const door02 = this.makeDoor(16.95, 1.1, MAT.door);
    this.colliders.push(door02.collider);
    this.mark('door02', '员工办公室的门', door02.panel);

    // 03 锁住的门
    const door03 = this.makeDoor(19.45, 1.1, MAT.door);
    this.colliders.push(door03.collider);
    this.buildDoor03Frame();

    // 05 号门牌：跳号只在这里显形
    this.plaque05 = this.makePlaque('05', 24.9, 5.55);
    this.plaque05.visible = false;

    // 01 / 02 / 03 门牌
    this.makePlaque('01', 15, 5.55);
    this.makePlaque('02', 17.5, 5.55);
    this.makePlaque('03', 20, 5.55);

    // 墙面旧编号 04（可交互线索）
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.05), new THREE.MeshStandardMaterial({ map: this.labelTexture('04', { bg: '#4a4f53', fg: '#b9b3a4' }) }));
    plate.position.set(21.18, 4.35, 5.17);
    this.scene.add(plate);
    this.mark('wallNumber', '墙面旧编号', plate);

    // 走廊尽头的墙（第四扇门出现时移开）
    this.endWallA = this.box(WALL_T, 2.9, 3, END_X_INITIAL, UPPER_FLOOR + 1.45, 6.5, MAT.wall);
    this.endWallACollider = { minX: END_X_INITIAL - WALL_T / 2, maxX: END_X_INITIAL + WALL_T / 2, minZ: 5, maxZ: 8, minY: UPPER_FLOOR, maxY: UPPER_CEIL };
    this.colliders.push(this.endWallACollider);

    // 走廊最远端的墙（始终存在，第四扇门出现后成为新的尽头）
    this.box(WALL_T, 2.9, 3, CORR.x2, UPPER_FLOOR + 1.45, 6.5, MAT.wall, true);

    // 第四扇无编号的门：先隐藏，条件满足后显形且已是开着的
    const door04 = this.makeDoor(22.95, 1.1, MAT.door);
    door04.group.visible = false;
    door04.group.rotation.y = 1.95;
    this.fourthDoorGroup = door04.group;
  }

  /** 门板 + 把手；返回碰撞盒（关闭状态下由调用方决定是否加入） */
  private makeDoor(hingeX: number, width: number, material: THREE.Material): {
    group: THREE.Group;
    panel: THREE.Mesh;
    collider: Collider;
  } {
    const group = new THREE.Group();
    group.position.set(hingeX, UPPER_FLOOR, 5);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(width, 2.1, 0.07), material);
    panel.position.set(width / 2, 1.05, 0);
    group.add(panel);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.16), MAT.metal);
    handle.position.set(width - 0.12, 1.02, 0.07);
    group.add(handle);
    this.scene.add(group);
    const collider: Collider = {
      minX: hingeX,
      maxX: hingeX + width,
      minZ: 4.94,
      maxZ: 5.06,
      minY: UPPER_FLOOR,
      maxY: UPPER_FLOOR + 2.1,
    };
    return { group, panel, collider };
  }

  /** 第三扇门的门框：旁边一块旧补板，保留另一扇门的合页孔位 */
  private buildDoor03Frame(): void {
    this.box(0.1, 2.2, 0.34, 19.42, UPPER_FLOOR + 1.1, 5, MAT.doorFrame);
    this.box(0.1, 2.2, 0.34, 20.58, UPPER_FLOOR + 1.1, 5, MAT.doorFrame);
    this.box(1.2, 0.1, 0.34, 20, UPPER_FLOOR + 2.15, 5, MAT.doorFrame);

    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.62, 0.06),
      new THREE.MeshStandardMaterial({ map: this.holeMarksTexture() }),
    );
    plate.position.set(20.74, 4.3, 5.17);
    this.scene.add(plate);
    this.mark('doorFrame', '第三扇门门框', plate);
  }

  private buildArchiveRoom(): void {
    const cx = (ROOM_A.x1 + ROOM_A.x2) / 2;
    const cz = (ROOM_A.z1 + ROOM_A.z2) / 2;
    const w = ROOM_A.x2 - ROOM_A.x1;
    const d = ROOM_A.z2 - ROOM_A.z1;
    this.box(w, 0.2, d, cx, UPPER_FLOOR - 0.1, cz, MAT.floor);
    this.box(w, 0.2, d, cx, UPPER_CEIL + 0.1, cz, MAT.wallDark);
    this.box(WALL_T, 2.8, d + WALL_T, ROOM_A.x1, UPPER_FLOOR + 1.4, cz, MAT.wall, true);
    this.box(WALL_T, 2.8, d + WALL_T, ROOM_A.x2, UPPER_FLOOR + 1.4, cz, MAT.wall, true);
    this.box(w, 2.8, WALL_T, cx, UPPER_FLOOR + 1.4, ROOM_A.z1, MAT.wall, true);

    // 图纸柜与阅览桌
    this.box(0.55, 2, 2.6, 13.5, UPPER_FLOOR + 1, 2.4, MAT.wallDark, true);
    this.box(0.55, 2, 2.6, 16.5, UPPER_FLOOR + 1, 2.4, MAT.wallDark, true);
    this.box(1.6, 0.75, 1, 15, UPPER_FLOOR + 0.375, 2.2, MAT.desk, true);

    // 旧平面图（可交互）
    const plan = new THREE.Mesh(
      new THREE.PlaneGeometry(0.92, 0.69),
      new THREE.MeshStandardMaterial({ map: this.planTexture(), roughness: 0.95 }),
    );
    plan.rotation.x = -Math.PI / 2;
    plan.position.set(15, UPPER_FLOOR + 0.76, 2.2);
    this.scene.add(plan);
    this.mark('floorplan', '旧平面图', plan);
  }

  private buildHiddenRoom(): void {
    const cx = (ROOM_D.x1 + ROOM_D.x2) / 2;
    const cz = (ROOM_D.z1 + ROOM_D.z2) / 2;
    const w = ROOM_D.x2 - ROOM_D.x1;
    const d = ROOM_D.z2 - ROOM_D.z1;
    this.box(w, 0.2, d, cx, UPPER_FLOOR - 0.1, cz, MAT.floor);
    this.box(w, 0.2, d, cx, UPPER_CEIL + 0.1, cz, MAT.wallDark);
    this.box(WALL_T, 2.8, d + WALL_T, ROOM_D.x1, UPPER_FLOOR + 1.4, cz, MAT.wall, true);
    this.box(WALL_T, 2.8, d + WALL_T, ROOM_D.x2, UPPER_FLOOR + 1.4, cz, MAT.wall, true);
    this.box(w, 2.8, WALL_T, cx, UPPER_FLOOR + 1.4, ROOM_D.z1, MAT.wall, true);

    // 房间中央只有一张桌子，桌上是一份什么都不是的记录
    this.box(1.4, 0.75, 0.9, 24.4, UPPER_FLOOR + 0.375, 2.0, MAT.desk, true);
    const blank = this.box(0.42, 0.012, 0.3, 24.4, UPPER_FLOOR + 0.76, 2.0, MAT.paper);
    this.mark('blankRecord', '空白记录', blank);
  }

  // ---------------------------------------------------------------- 贴图

  private makePlaque(text: string, x: number, y: number): THREE.Mesh {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.28, 0.04), new THREE.MeshStandardMaterial({ map: this.labelTexture(text) }));
    mesh.position.set(x, y, 5.17);
    this.scene.add(mesh);
    return mesh;
  }

  private labelTexture(
    text: string,
    opts: { w?: number; h?: number; bg?: string; fg?: string } = {},
  ): THREE.CanvasTexture {
    const w = opts.w ?? 256;
    const h = opts.h ?? 160;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const g = canvas.getContext('2d');
    if (g) {
      g.fillStyle = opts.bg ?? '#4a5056';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#22272c';
      g.lineWidth = 6;
      g.strokeRect(3, 3, w - 6, h - 6);
      g.fillStyle = opts.fg ?? '#d3dae0';
      g.font = `500 ${Math.round(h * 0.5)}px "Noto Sans SC", system-ui, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(text, w / 2, h / 2 + 2);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  /** 门框旁的旧补板：三个填过胶的合页孔 */
  private holeMarksTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 256;
    const g = canvas.getContext('2d');
    if (g) {
      g.fillStyle = '#4c5257';
      g.fillRect(0, 0, 128, 256);
      g.strokeStyle = '#5e666c';
      g.lineWidth = 3;
      g.strokeRect(10, 10, 108, 236);
      g.fillStyle = '#8d8676';
      for (const y of [56, 128, 200]) {
        g.beginPath();
        g.arc(44, y, 9, 0, Math.PI * 2);
        g.fill();
        g.beginPath();
        g.arc(84, y, 9, 0, Math.PI * 2);
        g.fill();
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /** 旧平面图：二层走道与四间房，尽头那间只有虚线 */
  private planTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 384;
    const g = canvas.getContext('2d');
    if (g) {
      g.fillStyle = '#d5d2c6';
      g.fillRect(0, 0, 512, 384);
      g.strokeStyle = '#4c5155';
      g.lineWidth = 5;
      g.strokeRect(28, 28, 456, 328);

      // 走道
      g.strokeStyle = '#54595d';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(44, 150);
      g.lineTo(468, 150);
      g.moveTo(44, 234);
      g.lineTo(468, 234);
      g.stroke();

      // 三间房（走道下方）
      for (let i = 0; i < 3; i += 1) {
        const x = 56 + i * 104;
        g.strokeRect(x, 234, 84, 104);
      }
      // 尽头的第四间：虚线
      g.save();
      g.setLineDash([9, 7]);
      g.strokeStyle = '#8b8474';
      g.strokeRect(368, 234, 88, 104);
      g.restore();

      g.fillStyle = '#3f4448';
      g.font = '500 20px "Noto Sans SC", system-ui, sans-serif';
      g.fillText('二层', 44, 68);
      g.font = '400 15px "Noto Sans SC", system-ui, sans-serif';
      g.fillStyle = '#5a5f63';
      g.fillText('走道', 240, 76);
      g.fillText('01', 88, 300);
      g.fillText('02', 192, 300);
      g.fillText('03', 296, 300);
      g.fillStyle = '#8b8474';
      g.fillText('—', 404, 300);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }
}
