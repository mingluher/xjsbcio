/**
 * GameState.ts —— 单一状态源：线索库、持有物、观察次数、世界形态（门数与走廊长度）与隐藏条件位。
 * 纯 TypeScript，不依赖 three 与 DOM，可被独立测试或序列化。
 */

/** 可进入线索库的条目编号（空白记录不在其中：它只有"无法识别"这一个读数） */
export type ClueId = 'register' | 'badge' | 'floorplan' | 'wallNumber' | 'doorFrame';

/** 玩家所处区域，用于"离开再进入"这一空间动作的判定 */
export type Zone = 'hall' | 'landing' | 'corridor';

export interface CompareField {
  key: string;
  value: string;
}

/** 一条线索记录：来源／时间／地点／状态四栏，其中至少一栏保持"未确认" */
export interface ClueRecord {
  id: ClueId;
  label: string;
  source: string;
  time: string;
  place: string;
  state: string;
  /** 只有可并排比对的字段才放进这里；记录仪只比较这些字段，不比较来源 */
  compare: CompareField[];
}

export const CLUE_TABLE: Record<ClueId, ClueRecord> = {
  register: {
    id: 'register',
    label: '登记簿·第 04 页',
    source: '接待台登记簿',
    time: '二〇一四年六月十一日',
    place: '一层接待台',
    state: '来源未确认',
    compare: [
      { key: '日期', value: '二〇一四年六月十一日' },
      { key: '笔迹', value: '横画起笔偏重，捺脚拖长' },
    ],
  },
  badge: {
    id: 'badge',
    label: '工作证',
    source: '随身携带',
    time: '有效期至二〇二六年三月',
    place: '一层接待台',
    state: '来源未确认',
    compare: [
      { key: '日期', value: '二〇二六年三月二日' },
      { key: '笔迹', value: '横画起笔偏轻，捺脚收窄' },
    ],
  },
  floorplan: {
    id: 'floorplan',
    label: '旧平面图',
    source: '普通档案室图纸柜',
    time: '未标注',
    place: '二层普通档案室',
    state: '日期未确认',
    compare: [{ key: '走道', value: '尽头标注一间多余的房间' }],
  },
  wallNumber: {
    id: 'wallNumber',
    label: '墙面旧编号',
    source: '二层走道墙面',
    time: '未标注',
    place: '二层走道尽头',
    state: '来源未确认',
    compare: [{ key: '房间编号', value: '04' }],
  },
  doorFrame: {
    id: 'doorFrame',
    label: '门框安装痕迹',
    source: '第三扇门门框',
    time: '未标注',
    place: '二层走道 03 号门',
    state: '时间未确认',
    compare: [{ key: '痕迹', value: '三处合页孔，孔内填胶' }],
  },
};

/** 三处必须被记录过的线索：平面图 / 墙面旧编号 / 门框痕迹 */
export const DOOR_CLUES: ClueId[] = ['floorplan', 'wallNumber', 'doorFrame'];

export type RecordOutcome = 'recorded' | 'already' | 'notReady';

export class GameState {
  readonly clues = new Map<ClueId, ClueRecord>();
  readonly held: string[] = [];

  /** 每个对象的观察次数：V1 观察要求"看第二眼"后才出现异常读数 */
  private readonly observations = new Map<string, number>();

  readonly flags = { registerFound: false, door01Open: false };

  /** 世界形态：门数量与走廊长度由状态决定，场景据此增量搭建 */
  readonly world = { fourthDoorRevealed: false, corridorLength: 9.5, doorCount: 3 };

  /** 隐藏条件位：三处记录齐备 → pending；真的走回大厅 → armed；再进走廊才触发 */
  readonly progression = { pending: false, armed: false };

  observe(key: string): number {
    const n = (this.observations.get(key) ?? 0) + 1;
    this.observations.set(key, n);
    return n;
  }

  observationCount(key: string): number {
    return this.observations.get(key) ?? 0;
  }

  isRecordable(id: ClueId): boolean {
    if (id === 'register') return this.flags.registerFound;
    return this.observationCount(id) >= 2;
  }

  has(id: ClueId): boolean {
    return this.clues.has(id);
  }

  record(id: ClueId): RecordOutcome {
    if (this.clues.has(id)) return 'already';
    if (!this.isRecordable(id)) return 'notReady';
    this.clues.set(id, CLUE_TABLE[id]);
    if (this.hasAllDoorClues()) this.progression.pending = true;
    return 'recorded';
  }

  get clueCount(): number {
    return this.clues.size;
  }

  list(): ClueRecord[] {
    return [...this.clues.values()];
  }

  hasAllDoorClues(): boolean {
    return DOOR_CLUES.every((id) => this.clues.has(id));
  }

  /** 空白记录不进入线索库，只作为持有物（它是"什么都不是的一份记录"） */
  addHeld(name: string): void {
    if (!this.held.includes(name)) this.held.push(name);
  }

  /**
   * 每帧上报玩家所在区域。
   * 三处记录齐备 + 玩家真的走到大厅（armed）+ 再次进入走廊 → 返回 'reveal'，且只返回一次。
   */
  updateZone(zone: Zone): 'reveal' | null {
    if (this.world.fourthDoorRevealed) return null;
    if (!this.hasAllDoorClues()) return null;
    if (zone === 'hall') this.progression.armed = true;
    if (zone !== 'corridor' || !this.progression.armed) return null;
    this.world.fourthDoorRevealed = true;
    this.progression.pending = false;
    this.world.doorCount = 4;
    this.world.corridorLength = 14;
    return 'reveal';
  }
}
