/**
 * Interact.ts —— 射线拾取与 E／Q／F 交互分发：观察、记录、比对三件事都落到空间里的具体物体上。
 */

import * as THREE from 'three';
import type { Archive } from '../scenes/Archive';
import type { ClueId, GameState } from './GameState';
import type { Recorder } from '../systems/Recorder';
import type { Hud } from '../ui/Hud';
import type { AudioBus } from './AudioBus';

const CENTER = new THREE.Vector2(0, 0);
const REACH = 3;
const REGISTER_PAGES = 6;
const REGISTER_NAME_PAGE = 4;

/** 两次读数：第一次正常，第二次才出现对不上的地方（V1 观察：看第二眼） */
const SECOND_LOOK: Record<string, [string, string]> = {
  badge: [
    '读数：工牌　姓名栏：林澈\n有效期至：二〇二六年三月',
    '读数：签名　横画起笔偏轻，捺脚收窄',
  ],
  floorplan: [
    '读数：图纸　二层走道　尽头另有一次房间标注',
    '读数：图纸　尽头那一间没有编号',
  ],
  wallNumber: ['读数：墙面旧编号　04', '读数：编号下方有漆面补刷的痕迹'],
  doorFrame: ['读数：门框　另有三处合页孔位', '读数：孔内填胶，颜色与门框不同'],
};

export interface InteractDeps {
  camera: THREE.PerspectiveCamera;
  archive: Archive;
  state: GameState;
  recorder: Recorder;
  hud: Hud;
  audio: AudioBus;
}

export class Interact {
  private readonly raycaster = new THREE.Raycaster();
  private currentKey: string | null = null;
  private compareStep = 0;
  private page = 0;

  constructor(private readonly deps: InteractDeps) {
    this.raycaster.far = REACH;
  }

  /** 每帧：判定准星指向，更新提示 */
  update(): void {
    const key = this.pick();
    if (key !== this.currentKey) {
      this.currentKey = key;
      this.compareStep = 0;
    }
    if (!key) {
      this.deps.hud.setPrompt('');
      return;
    }
    const label = this.deps.archive.labelOf(key);
    if (this.deps.recorder.active) {
      const id = asClueId(key);
      const canCompare = id !== null && this.deps.state.has(id) && this.deps.state.clueCount >= 2;
      this.deps.hud.setPrompt(`E　记录：${label}${canCompare ? '　　F　比对' : ''}`);
    } else {
      this.deps.hud.setPrompt(`E　${label}`);
    }
  }

  /** E：记录仪关闭时是观察／拿起；打开时是扫描记录 */
  observe(): void {
    const key = this.currentKey;
    if (!key) return;
    if (this.deps.recorder.active) {
      this.scan(key);
      return;
    }
    switch (key) {
      case 'register':
        this.flipRegister();
        break;
      case 'badge':
        this.readBadge();
        break;
      case 'floorplan':
      case 'wallNumber':
      case 'doorFrame':
        this.secondLook(key);
        break;
      case 'blankRecord':
        this.takeBlankRecord();
        break;
      case 'door01':
        this.toggleDoor01();
        break;
      case 'door02':
        // 物理拒绝：门没有动，只有一声闷响
        this.deps.audio.play('reject');
        this.deps.hud.flash('reject');
        this.deps.hud.setReadout('门没有移动', 'reject');
        break;
      default:
        break;
    }
  }

  /** Q：切换记录仪 */
  toggleRecorder(): void {
    const on = this.deps.recorder.toggle();
    this.deps.hud.setRecorder(on);
    this.deps.hud.setClues(this.deps.state.list());
    this.deps.hud.showCompare(null);
    this.compareStep = 0;
    this.deps.audio.play(on ? 'record' : 'undecided');
    this.deps.hud.setReadout(on ? '记录仪：对准物体后按 E 记录\n已记录两份以上时按 F 并排比对' : '');
  }

  /** F：把当前对准的记录与另一份并排，只高亮差异 */
  compare(): void {
    if (!this.deps.recorder.active) return;
    const key = this.currentKey;
    const id = key ? asClueId(key) : null;
    if (!id || !this.deps.state.has(id)) {
      this.deps.audio.play('reject');
      this.deps.hud.setReadout('无法比对：缺少第二份记录', 'reject');
      return;
    }
    const other = this.deps.recorder.counterpart(id, this.compareStep);
    if (!other) {
      this.deps.audio.play('reject');
      this.deps.hud.setReadout('无法比对：缺少第二份记录', 'reject');
      return;
    }
    this.compareStep += 1;
    const result = this.deps.recorder.compareWith(id, other);
    this.deps.hud.showCompare(result);
    this.deps.audio.play('undecided');
    if (result.comparable) this.deps.hud.flash('undecided');
  }

  // ---------------------------------------------------------------- 内部

  private scan(key: string): void {
    const target = key === 'blankRecord' ? 'blankRecord' : key;
    const result = this.deps.recorder.scan(target);
    switch (result.kind) {
      case 'unrecognizable':
        this.deps.audio.play('unrecognizable');
        this.deps.hud.flash('unrecognizable');
        this.deps.hud.setReadout(result.text, 'unrecognizable');
        break;
      case 'recorded':
        this.deps.audio.play('record');
        this.deps.hud.flash('undecided');
        this.deps.hud.setReadout(result.text, 'undecided');
        this.deps.hud.setClues(this.deps.state.list());
        this.deps.hud.setStatus(this.deps.state.held, this.deps.state.clueCount);
        break;
      case 'already':
        this.deps.audio.play('undecided');
        this.deps.hud.setReadout('已记录（同一记录不覆盖，另存并排）', 'undecided');
        break;
      default:
        this.deps.audio.play('reject');
        this.deps.hud.setReadout(result.text, 'reject');
        break;
    }
  }

  private flipRegister(): void {
    this.page = (this.page % REGISTER_PAGES) + 1;
    this.deps.state.observe('register');
    this.deps.audio.play('page');
    if (this.page === REGISTER_NAME_PAGE) {
      this.deps.state.flags.registerFound = true;
      this.deps.audio.play('undecided');
      this.deps.hud.flash('undecided');
      this.deps.hud.setReadout(
        '读数：第 4 页／共 6 页\n姓名：林澈\n日期：二〇一四年六月十一日\n笔迹：横画起笔偏重，捺脚拖长',
        'undecided',
      );
      return;
    }
    this.deps.hud.setReadout(`读数：第 ${this.page} 页／共 6 页`);
  }

  private readBadge(): void {
    if (this.deps.state.has('badge')) {
      if (!this.deps.state.held.includes('工作证')) {
        this.deps.state.addHeld('工作证');
        this.deps.archive.hideInteractable('badge');
        this.deps.audio.play('record');
        this.deps.hud.setReadout('读数：工牌已收起');
        this.deps.hud.setStatus(this.deps.state.held, this.deps.state.clueCount);
        this.currentKey = null;
      }
      return;
    }
    const n = this.deps.state.observe('badge');
    const text = n >= 2 ? SECOND_LOOK.badge[1] : SECOND_LOOK.badge[0];
    this.deps.hud.setReadout(text, n >= 2 ? 'undecided' : undefined);
    if (n >= 2) {
      this.deps.audio.play('undecided');
      this.deps.hud.flash('undecided');
    } else {
      this.deps.audio.play('page');
    }
  }

  private secondLook(key: string): void {
    const pair = SECOND_LOOK[key];
    if (!pair) return;
    const n = this.deps.state.observe(key);
    const second = n >= 2;
    this.deps.hud.setReadout(second ? pair[1] : pair[0], second ? 'undecided' : undefined);
    if (second) {
      this.deps.audio.play('undecided');
      this.deps.hud.flash('undecided');
    } else {
      this.deps.audio.play('page');
    }
  }

  private takeBlankRecord(): void {
    this.deps.state.observe('blankRecord');
    if (!this.deps.state.held.includes('空白记录')) {
      this.deps.state.addHeld('空白记录');
      this.deps.hud.setStatus(this.deps.state.held, this.deps.state.clueCount);
    }
    this.deps.audio.play('page');
    this.deps.hud.setReadout('读数：纸张　无编号　无来源　无记录者');
  }

  private toggleDoor01(): void {
    const open = !this.deps.state.flags.door01Open;
    this.deps.state.flags.door01Open = open;
    this.deps.archive.setDoor01Open(open);
    this.deps.audio.play('door');
    this.deps.hud.setReadout(open ? '读数：门向内打开' : '读数：门回到原位');
  }

  private pick(): string | null {
    // 相机世界矩阵在本帧由 Player 更新，射线前先刷新，避免用上一帧的朝向拾取
    this.deps.camera.updateMatrixWorld();
    this.raycaster.setFromCamera(CENTER, this.deps.camera);
    const hits = this.raycaster.intersectObjects(this.deps.archive.scene.children, true);
    for (const hit of hits) {
      if (!isEffectivelyVisible(hit.object)) continue;
      const key = this.deps.archive.interactKeyOf(hit.object);
      if (key) return key;
      if ((hit.object as THREE.Mesh).isMesh) return null;
    }
    return null;
  }
}

function asClueId(key: string): ClueId | null {
  if (key === 'register' || key === 'badge' || key === 'floorplan' || key === 'wallNumber' || key === 'doorFrame') {
    return key;
  }
  return null;
}

function isEffectivelyVisible(object: THREE.Object3D): boolean {
  let o: THREE.Object3D | null = object;
  while (o) {
    if (!o.visible) return false;
    o = o.parent;
  }
  return true;
}
