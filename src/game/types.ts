import type { Dir, Pos } from './dirs';

/**
 * 棋盘分层模型：
 * - base：底层，每格是墙 wall 或可走格 floor；目标点挂在可走格之上（可与玩家/箱叠加）。
 * - 占用层：玩家一个，箱子若干；实体只允许落在可走格。
 */
export type CellType = 'wall' | 'floor';

export interface LevelData {
  id: string;
  name: string;
  width: number;
  height: number;
  /** 长度 width*height，按行优先索引。 */
  base: CellType[];
  /** 目标格坐标，可与玩家或箱子重叠，箱移走后目标仍在。 */
  goals: Pos[];
  player: Pos;
  boxes: Pos[];
  createdAt: number;
  updatedAt: number;
}

/** 编辑器内部使用的逐格放置内容（互斥工具，提交时拆成分层数据）。 */
export type EditorTool = 'wall' | 'floor' | 'goal' | 'box' | 'player' | 'erase';

export interface EditorCell {
  wall: boolean;
  goal: boolean;
  box: boolean;
  player: boolean;
}

export interface EditorBoard {
  width: number;
  height: number;
  cells: EditorCell[];
}

/** 一次移动的结果记录，用于撤销与回放。 */
export interface MoveRecord {
  dir: Dir;
  /** 是否发生了推箱。 */
  pushed: boolean;
  /** 推箱时被推动的箱子序号（boxes 数组下标）。 */
  boxIndex?: number;
  from: Pos;
  to: Pos;
  /** 推箱时箱子的起点与落点。 */
  boxFrom?: Pos;
  boxTo?: Pos;
  /** 移动后是否处于通关态。 */
  wonAfter: boolean;
}

export interface GameState {
  player: Pos;
  boxes: Pos[];
  /** 历史记录，栈顶为最近一步；重开清空，撤销弹出。 */
  history: MoveRecord[];
  won: boolean;
}

/** 求解器产出的单步计划：先走一段空走，再沿 dir 推一次箱。 */
export interface PushStep {
  dir: Dir;
  boxIndex: number;
  /** 推动前玩家空走经过的格子（含起点之外的每一步落点，不含推箱落点）。 */
  walk: Pos[];
  playerFrom: Pos;
  playerTo: Pos;
  boxFrom: Pos;
  boxTo: Pos;
}

export type SolveStatus = 'solved' | 'budget' | 'unsolvable';

export interface SolveResult {
  status: SolveStatus;
  /** solved 时为完整推动计划，其余为空。 */
  steps: PushStep[];
  /** 最少推动次数；budget/unsolvable 时为 null。 */
  minPushes: number | null;
  /** budget 时给出已探到的最优候选（可能为空数组表示还没找到任何解）。 */
  candidate: PushStep[];
  candidatePushes: number | null;
  /** 统计信息，便于核对预算与证明完整性。 */
  exploredStates: number;
  budget: number;
  /** 固定求解时的棋盘快照指纹；棋盘改动后该结果立即失效。 */
  fingerprint: string;
}

/** 存入 IndexedDB 的关卡会话（试玩进度）。 */
export interface SessionRecord {
  levelId: string;
  player: Pos;
  boxes: Pos[];
  history: MoveRecord[];
  won: boolean;
  /** 棋盘纪元，随重开递增并持久化，保证重开前的提示跨会话仍不可执行。 */
  epoch: number;
  updatedAt: number;
}

/** 提示历史：只保留结果，棋盘改动后不可直接执行。 */
export interface HintRecord {
  id: string;
  levelId: string;
  createdAt: number;
  fingerprint: string;
  /**
   * 棋盘纪元：每次重开 +1。即使重开后局面坐标恰好与快照相同，
   * 纪元不同也判定为“仅历史、不可直接执行”，符合快照固定语义。
   */
  epoch: number;
  status: SolveStatus;
  minPushes: number | null;
  candidatePushes: number | null;
  exploredStates: number;
  budget: number;
  steps: PushStep[];
}
