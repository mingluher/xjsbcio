/**
 * Recorder.ts —— 记录仪：扫描（含"无法识别"）与两两比对（只高亮差异，不给结论）。
 * 纯逻辑，不依赖 three 与 DOM，便于独立验证。
 */

import type { ClueId, ClueRecord, GameState } from '../core/GameState';

export type ScanKind = 'recorded' | 'already' | 'notReady' | 'unrecognizable';

export interface ScanResult {
  kind: ScanKind;
  text: string;
  clue?: ClueRecord;
}

export interface CompareRow {
  key: string;
  a: string;
  b: string;
  differs: boolean;
}

export interface CompareResult {
  comparable: boolean;
  left: ClueRecord | null;
  right: ClueRecord | null;
  rows: CompareRow[];
  note: string;
}

const UNRECOGNIZABLE = '无法识别';

export class Recorder {
  active = false;

  constructor(private readonly state: GameState) {}

  toggle(): boolean {
    this.active = !this.active;
    return this.active;
  }

  /** 扫描：目标可以是线索表中的条目，也可以是空白记录 */
  scan(target: ClueId | 'blankRecord' | string): ScanResult {
    // 空白记录：八栏全空，仪器只承认自己读不出，不附加任何解释
    if (target === 'blankRecord') {
      return { kind: 'unrecognizable', text: UNRECOGNIZABLE };
    }
    if (target !== 'register' && target !== 'badge' && target !== 'floorplan' && target !== 'wallNumber' && target !== 'doorFrame') {
      return { kind: 'notReady', text: '记录仪：没有可读的读数' };
    }
    const id: ClueId = target;
    if (this.state.has(id)) {
      const clue = this.state.clues.get(id);
      return { kind: 'already', text: '已记录', clue };
    }
    const outcome = this.state.record(id);
    if (outcome === 'notReady') {
      return { kind: 'notReady', text: '记录仪：没有可读的读数' };
    }
    const clue = this.state.clues.get(id);
    return {
      kind: 'recorded',
      text: `已记录\n来源：${clue?.source ?? ''}\n时间：${clue?.time ?? ''}\n地点：${clue?.place ?? ''}\n状态：${clue?.state ?? ''}`,
      clue,
    };
  }

  /** 在已记录的线索里，为 target 找"另一份"（重复按 F 依次轮换） */
  counterpart(target: ClueId, step: number): ClueId | null {
    const others = this.state
      .list()
      .map((c) => c.id)
      .filter((id) => id !== target);
    if (others.length === 0) return null;
    return others[((step % others.length) + others.length) % others.length];
  }

  /** 并排比对：只返回逐字段的差异，不下结论、不排序、不评分 */
  compareWith(leftId: ClueId, rightId: ClueId): CompareResult {
    const left = this.state.clues.get(leftId) ?? null;
    const right = this.state.clues.get(rightId) ?? null;
    if (!left || !right || leftId === rightId) {
      return { comparable: false, left, right, rows: [], note: '无法比对：缺少第二份记录' };
    }
    const rightMap = new Map(right.compare.map((f) => [f.key, f.value]));
    const rows: CompareRow[] = [];
    for (const field of left.compare) {
      const other = rightMap.get(field.key);
      if (other === undefined) continue;
      rows.push({ key: field.key, a: field.value, b: other, differs: field.value !== other });
    }
    if (rows.length === 0) {
      return { comparable: false, left, right, rows: [], note: '无法比对：缺少共同字段' };
    }
    return { comparable: true, left, right, rows, note: '' };
  }
}
