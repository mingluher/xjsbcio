/**
 * main.ts —— 入口：渲染器、主循环、输入接线，以及"观察／记录／比对／连通"四件事的状态机装配。
 */

import * as THREE from 'three';
import { Archive } from './scenes/Archive';
import { Player } from './core/Player';
import { GameState } from './core/GameState';
import { Recorder } from './systems/Recorder';
import { Interact } from './core/Interact';
import { Hud } from './ui/Hud';
import { AudioBus } from './core/AudioBus';

const canvas = document.getElementById('scene') as HTMLCanvasElement | null;
const hudRoot = document.getElementById('hud');
if (!canvas || !hudRoot) throw new Error('页面缺少 #scene 或 #hud 节点');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;

const archive = new Archive();
const player = new Player();
const state = new GameState();
const recorder = new Recorder(state);
const audio = new AudioBus();
const hud = new Hud(hudRoot);
const interact = new Interact({ camera: player.camera, archive, state, recorder, hud, audio });

hud.setStatus(state.held, state.clueCount);
hud.setClues(state.list());
hud.setRecorder(false);

const keys = new Set<string>();
let locked = false;

window.addEventListener('keydown', (event) => {
  audio.init();
  if (event.repeat) return;
  if (event.code === 'KeyE') {
    interact.observe();
    return;
  }
  if (event.code === 'KeyQ') {
    interact.toggleRecorder();
    return;
  }
  if (event.code === 'KeyF') {
    interact.compare();
    return;
  }
  keys.add(event.code);
});

window.addEventListener('keyup', (event) => {
  keys.delete(event.code);
});

window.addEventListener('blur', () => {
  keys.clear();
});

// 点一下画面进入 Pointer Lock 视角控制
canvas.addEventListener('click', () => {
  audio.init();
  if (!locked) void canvas.requestPointerLock();
});

document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === canvas;
  hud.setLocked(locked);
});

document.addEventListener('mousemove', (event) => {
  if (!locked) return;
  player.look(event.movementX, event.movementY);
});

window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  player.resize(window.innerWidth / window.innerHeight);
});

let last = performance.now();
function frame(now: number): void {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;

  player.update(dt, keys, archive);

  // V5 连通：三处记录齐备且玩家真的离开走廊再回来，走廊尽头后移，第四扇门出现
  if (state.updateZone(archive.zoneAt(player.pos.x, player.feetY)) === 'reveal') {
    archive.revealFourthDoor();
    hud.flash('converge');
    audio.play('converge');
  }

  interact.update();
  archive.update(dt);
  renderer.render(archive.scene, player.camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// 调试入口：供自动化验收脚本读取状态，不参与任何玩法逻辑
(window as unknown as { __game: unknown }).__game = { state, recorder, archive, player, interact, hud, audio };
