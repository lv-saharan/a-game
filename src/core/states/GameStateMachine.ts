// GameStateMachine - 游戏状态机
// 管理游戏状态的切换和生命周期

import { IGameState, IGameContext, GameStateType } from './IGameState';
import { IdleState } from './IdleState';
import { MatchingState } from './MatchingState';
import { FallingState } from './FallingState';
import { GameEvents } from '../types/events';
import type { EventManager } from '../utils/EventManager';
import type { Match3Engine } from '../Match3Engine';
import type { Board } from '../Board';

/**
 * 状态机配置
 */
export interface StateMachineConfig {
  engine: Match3Engine;
  board: Board;
  eventManager: EventManager;
}

/**
 * GameStateMachine 类
 * 管理游戏状态的切换和更新
 */
export class GameStateMachine {
  private currentState: IGameState | null = null;
  private context: IGameContext;
  private isRunning: boolean = false;

  constructor(config: StateMachineConfig) {
    this.context = {
      engine: config.engine,
      board: config.board,
      eventManager: config.eventManager,
      isInputEnabled: false,
      setInputEnabled: (enabled: boolean) => {
        this.context.isInputEnabled = enabled;
      }
    };

    // 注册事件监听器
    this.registerEventListeners();
  }

  /**
   * 注册事件监听器
   */
  private registerEventListeners(): void {
    const { eventManager } = this.context;

    // 交换完成 -> 切换到 MatchingState
    eventManager.on(GameEvents.SWAP_COMPLETE, () => {
      if (this.currentState?.type === GameStateType.IDLE) {
        this.changeState(new MatchingState());
      }
    });

    // 消除完成 -> 切换到 FallingState
    eventManager.on(GameEvents.ELIMINATE_COMPLETE, () => {
      if (this.currentState?.type === GameStateType.MATCHING) {
        this.changeState(new FallingState());
      }
    });

    // 下落完成 -> 检查是否还有匹配
    eventManager.on(GameEvents.FALL_COMPLETE, () => {
      if (this.currentState?.type === GameStateType.FALLING) {
        // 检查新位置是否有新的匹配
        const matches = this.context.engine.findMatches();
        if (matches.length > 0) {
          // 还有匹配，继续 MatchingState
          this.changeState(new MatchingState());
        } else {
          // 没有匹配了，回到 IdleState
          this.changeState(new IdleState());
        }
      }
    });
  }

  /**
   * 启动状态机
   */
  public start(): void {
    if (!this.isRunning) {
      this.isRunning = true;
      // 初始状态为 IdleState
      this.changeState(new IdleState());
    }
  }

  /**
   * 停止状态机
   */
  public stop(): void {
    this.isRunning = false;
    if (this.currentState) {
      this.currentState.exit(this.context);
      this.currentState = null;
    }
  }

  /**
   * 切换状态
   */
  public changeState(newState: IGameState): void {
    // 退出当前状态
    if (this.currentState) {
      this.currentState.exit(this.context);
    }

    // 切换到新状态
    this.currentState = newState;
    this.currentState.enter(this.context);
  }

  /**
   * 更新状态机
   */
  public update(delta: number): void {
    if (!this.isRunning || !this.currentState) {
      return;
    }

    this.currentState.update(this.context, delta);
  }

  /**
   * 获取当前状态
   */
  public getCurrentState(): IGameState | null {
    return this.currentState;
  }

  /**
   * 获取当前状态类型
   */
  public getCurrentStateType(): GameStateType | null {
    return this.currentState?.type || null;
  }

  /**
   * 检查是否在运行
   */
  public isActive(): boolean {
    return this.isRunning;
  }

  /**
   * 处理输入（转发给当前状态）
   */
  public handleInput(event: unknown): void {
    if (!this.isRunning || !this.currentState) {
      return;
    }

    if (this.currentState.handleInput) {
      this.currentState.handleInput(this.context, event);
    }
  }

  /**
   * 获取游戏上下文
   */
  public getContext(): IGameContext {
    return this.context;
  }
}
