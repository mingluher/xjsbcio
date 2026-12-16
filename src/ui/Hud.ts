/**
 * Hud.ts —— 极简 HUD：准星、当前持有、线索计数、读数行与记录仪面板。
 * 不做任务箭头、不做选项框、不做对话框；只呈现读数与仪器状态。
 */

import type { ClueRecord } from '../core/GameState';
import type { CompareResult } from '../systems/Recorder';

export type SignalTone = 'reject' | 'undecided' | 'converge' | 'unrecognizable';

export class Hud {
  private readonly root: HTMLElement;
  private readonly heldEl: HTMLElement;
  private readonly clueEl: HTMLElement;
  private readonly promptEl: HTMLElement;
  private readonly readoutEl: HTMLElement;
  private readonly recorderEl: HTMLElement;
  private readonly recListEl: HTMLElement;
  private readonly recCompareEl: HTMLElement;
  private readonly recModeEl: HTMLElement;
  private readonly flashEl: HTMLElement;
  private readonly lockHintEl: HTMLElement;
  private flashTimer: number | null = null;

  constructor(root: HTMLElement) {
    this.root = root;
    this.heldEl = this.node('held');
    this.clueEl = this.node('clues');
    this.promptEl = this.node('prompt');
    this.readoutEl = this.node('readout');
    this.recorderEl = this.node('recorder');
    this.recListEl = this.node('rec-list');
    this.recCompareEl = this.node('rec-compare');
    this.recModeEl = this.node('rec-mode');
    this.flashEl = this.node('flash');
    this.lockHintEl = this.node('lock-hint');
  }

  setPrompt(text: string): void {
    this.promptEl.textContent = text;
    this.promptEl.classList.toggle('on', text.length > 0);
  }

  /** 读数行：只写读数与状态，不写评价 */
  setReadout(text: string, tone?: SignalTone): void {
    this.readoutEl.textContent = text;
    this.readoutEl.className = text.length > 0 ? `on${tone ? ` signal-${tone}` : ''}` : '';
  }

  setStatus(held: string[], clueCount: number): void {
    this.heldEl.textContent = `持有：${held.length > 0 ? held.join('、') : '—'}`;
    this.clueEl.textContent = `线索 ${clueCount}`;
  }

  setLocked(locked: boolean): void {
    this.lockHintEl.classList.toggle('hidden', locked);
  }

  setRecorder(on: boolean): void {
    this.recorderEl.classList.toggle('hidden', !on);
    this.root.classList.toggle('recorder-on', on);
    this.recModeEl.textContent = on ? '扫描／比对' : '关闭';
  }

  setClues(list: ClueRecord[]): void {
    this.recListEl.textContent = '';
    if (list.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty';
      empty.textContent = '尚无记录';
      this.recListEl.appendChild(empty);
      return;
    }
    for (const clue of list) {
      const card = document.createElement('div');
      card.className = 'card';
      const title = document.createElement('b');
      title.textContent = clue.label;
      card.appendChild(title);
      for (const line of [`来源：${clue.source}`, `时间：${clue.time}`, `地点：${clue.place}`, `状态：${clue.state}`]) {
        const row = document.createElement('div');
        row.textContent = line;
        card.appendChild(row);
      }
      this.recListEl.appendChild(card);
    }
  }

  /** 比对面板：差异字段高亮，相同字段压暗，不出现结论性文案 */
  showCompare(result: CompareResult | null): void {
    this.recCompareEl.textContent = '';
    if (!result) {
      this.recCompareEl.classList.remove('on');
      return;
    }
    this.recCompareEl.classList.add('on');
    if (result.left && result.right) {
      const head = document.createElement('div');
      head.className = 'cmp-head';
      head.textContent = `比对：${result.left.label} ↔ ${result.right.label}`;
      this.recCompareEl.appendChild(head);
    }
    for (const row of result.rows) {
      const line = document.createElement('div');
      line.className = `cmp-row ${row.differs ? 'diff' : 'same'}`;
      const key = document.createElement('span');
      key.className = 'k';
      key.textContent = row.key;
      const value = document.createElement('span');
      value.className = 'v';
      const a = document.createElement('span');
      a.textContent = row.a;
      const b = document.createElement('span');
      b.textContent = row.b;
      value.appendChild(a);
      value.appendChild(b);
      line.appendChild(key);
      line.appendChild(value);
      this.recCompareEl.appendChild(line);
    }
    if (result.note) {
      const note = document.createElement('div');
      note.className = 'cmp-note';
      note.textContent = result.note;
      this.recCompareEl.appendChild(note);
    }
  }

  /** 三档信号的画面通道：只有极简光影脉冲，没有文字 */
  flash(tone: SignalTone): void {
    this.flashEl.className = '';
    void this.flashEl.offsetWidth;
    this.flashEl.classList.add(tone);
    if (this.flashTimer !== null) window.clearTimeout(this.flashTimer);
    this.flashTimer = window.setTimeout(() => {
      this.flashEl.className = '';
    }, 1200);
  }

  private node(id: string): HTMLElement {
    const el = this.root.querySelector(`#${id}`);
    if (!el) throw new Error(`HUD 缺少节点 #${id}`);
    return el as HTMLElement;
  }
}
