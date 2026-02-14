// 游戏状态接口定义
// 使用状态模式管理游戏流程

import type { Match3Engine } from '../Match3Engine';
import type { Board } from '../Board';
import type { EventManager } from '../utils/EventManager';

/**
 * 游戏状态类型枚举
 */
export enum GameStateType {
  IDLE = 'idle', // 等待输入
  MATCHING = 'matching', // 匹配检查中
  FALLING = 'falling', // 下落动画中
  PAUSED = 'paused', // 游戏暂停
  GAME_OVER = 'game_over', // 游戏结束
  LEVEL_COMPLETE = 'level_complete', // 关卡完成
}

/**
 * 游戏状态上下文接口
 * 传递给状态的数据和方法
 */
export interface IGameContext {
  engine: Match3Engine;
  board: Board;
  eventManager: EventManager;
  isInputEnabled: boolean;
  setInputEnabled: (enabled: boolean) => void;
  specialEnabled: boolean; // 是否允许生成特殊道具
}

/**
 * 游戏状态接口
 * 所有游戏状态必须实现此接口
 */
export interface IGameState {
  /**
   * 状态类型
   */
  readonly type: GameStateType;

  /**
   * 进入状态时调用
   * @param context - 游戏上下文
   */
  enter(context: IGameContext): void;

  /**
   * 退出状态时调用
   * @param context - 游戏上下文
   */
  exit(context: IGameContext): void;

  /**
   * 每帧更新调用
   * @param context - 游戏上下文
   * @param delta - 时间增量（毫秒）
   */
  update(context: IGameContext, delta: number): void;

  /**
   * 处理输入事件
   * @param context - 游戏上下文
   * @param event - 输入事件
   */
  handleInput?(context: IGameContext, event: unknown): void;
}

/**
 * 基础状态类
 * 提供通用的状态逻辑
 */
export abstract class BaseGameState implements IGameState {
  abstract readonly type: GameStateType;

  /**
   * 状态持续时间（用于动画状态）
   */
  protected duration: number = 0;
  protected elapsed: number = 0;

  enter(_context: IGameContext): void {
    // 子类可重写
  }

  exit(_context: IGameContext): void {
    // 子类可重写
  }

  update(_context: IGameContext, delta: number): void {
    this.elapsed += delta;
  }

  /**
   * 检查动画是否完成
   */
  protected isAnimationComplete(): boolean {
    return this.duration > 0 && this.elapsed >= this.duration;
  }

  /**
   * 重置计时器
   */
  protected resetTimer(): void {
    this.elapsed = 0;
  }
}
