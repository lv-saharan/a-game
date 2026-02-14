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
  specialEnabled?: boolean; // 是否允许生成特殊道具，默认 true
}

/**
 * GameStateMachine 类
 * 管理游戏状态的切换和更新
 *
 * 新流程设计：
 * 1. TILE_SWAPPED -> 执行 swapTiles()（数据更新）
 * 2. 等待 SWAP_ANIMATION_COMPLETE（交换动画完成）
 * 3. 检查匹配
 * 4. 有匹配 -> MatchingState（执行消除，数据更新）
 * 5. 发出 TILE_MATCHED -> GameScene 播放消除动画
 * 6. 等待 ELIMINATE_ANIMATION_COMPLETE
 * 7. 发出 ELIMINATION_COMPLETE -> 禁用下落（根据标志）
 */
export class GameStateMachine {
  private currentState: IGameState | null = null;
  private context: IGameContext;
  private isRunning: boolean = false;
  // 存储事件取消订阅函数，确保在 stop/销毁时移除监听器，避免旧实例残留监听器
  private unsubscribeFunctions: Array<() => void> = [];

  // 等待动画完成的状态
  private pendingSwapTile1: { row: number; col: number } | null = null;
  private pendingSwapTile2: { row: number; col: number } | null = null;
  private isWaitingForSwapAnimation: boolean = false;

  // 等待消除动画完成
  private isWaitingForEliminationAnimation: boolean = false;

  // 禁用下落标志
  public static disableFalling: boolean = false;

  // 测试模式标志 - 在测试模式下同步处理状态转换，不等待动画
  public static testMode: boolean = false;

  constructor(config: StateMachineConfig) {
    this.context = {
      engine: config.engine,
      board: config.board,
      eventManager: config.eventManager,
      isInputEnabled: false,
      setInputEnabled: (enabled: boolean) => {
        this.context.isInputEnabled = enabled;
      },
      specialEnabled: config.specialEnabled ?? true,
    };

    // 注册事件监听器
    this.registerEventListeners();
  }

  /**
   * 注册事件监听器
   *
   * 新事件处理原则：
   * 1. 等待动画完成后才执行后续逻辑
   * 2. 逻辑状态在动画完成后触发
   * 3. 动画事件由 GameScene 发出，状态机监听动画完成事件
   */
  private registerEventListeners(): void {
    const { eventManager } = this.context;

    // 棋子交换事件（由IdleState发出）-> 执行交换，等待动画完成
    this.unsubscribeFunctions.push(
      eventManager.on(
        GameEvents.TILE_SWAPPED,
        (data: {
          tile1: { row: number; col: number };
          tile2: { row: number; col: number };
          isValid: boolean;
        }) => {
          if (!this.isRunning) {
            return;
          }
          console.log(
            `[GameStateMachine] TILE_SWAPPED received: (${data.tile1.row},${data.tile1.col}) -> (${data.tile2.row},${data.tile2.col})`
          );
          if (this.currentState?.type === GameStateType.IDLE && data.isValid) {
            // 执行交换逻辑
            const tile1 = this.context.board.getTile(data.tile1.row, data.tile1.col);
            const tile2 = this.context.board.getTile(data.tile2.row, data.tile2.col);

            if (tile1 && tile2) {
              console.log(
                `[GameStateMachine] Before swap: tile1(${tile1.type}) at (${tile1.row},${tile1.col}), tile2(${tile2.type}) at (${tile2.row},${tile2.col})`
              );
              this.logBoardState();

              // 在棋盘上交换棋子（数据更新）
              this.context.board.swapTiles(tile1, tile2);
              console.log(
                `[GameStateMachine] After swap: tile1 now at (${tile1.row},${tile1.col}), tile2 now at (${tile2.row},${tile2.col})`
              );
              this.logBoardState();

              // 保存交换信息，等待动画完成
              this.pendingSwapTile1 = data.tile1;
              this.pendingSwapTile2 = data.tile2;
              this.isWaitingForSwapAnimation = true;

              console.log('[GameStateMachine] Swap executed, waiting for animation...');
              // 注意：不立即检查匹配，等待 SWAP_ANIMATION_COMPLETE
            }
          } else {
            console.log(
              `[GameStateMachine] Ignoring TILE_SWAPPED: state=${this.currentState?.type}, isValid=${data.isValid}`
            );
          }
        }
      )
    );

    // 交换动画完成 -> 检查匹配
    this.unsubscribeFunctions.push(
      eventManager.on(GameEvents.SWAP_ANIMATION_COMPLETE, () => {
        if (!this.isRunning) return;
        console.log('[GameStateMachine] SWAP_ANIMATION_COMPLETE received');

        if (this.isWaitingForSwapAnimation && this.pendingSwapTile1 && this.pendingSwapTile2) {
          this.isWaitingForSwapAnimation = false;

          // 交换动画完成后，检查是否有匹配
          const matches = this.context.engine.findMatches();
          console.log(`[GameStateMachine] Found ${matches.length} matches after swap animation`);
          if (matches.length > 0) {
            matches.forEach((match, i) => {
              console.log(
                `[GameStateMachine] Match ${i + 1}: ${match.matchedTiles.length} tiles of type ${match.matchedTiles[0]?.type}`
              );
            });
          }

          if (matches.length > 0) {
            // 有匹配，发出 SWAP_VALIDATED 事件，切换到 MatchingState
            console.log('[GameStateMachine] Matches found, emitting SWAP_VALIDATED');
            eventManager.emit(GameEvents.SWAP_VALIDATED, {
              success: true,
              tile1: this.pendingSwapTile1,
              tile2: this.pendingSwapTile2,
            });
          } else {
            // 没有匹配，交换回来（无效交换）
            console.log('[GameStateMachine] No matches, swapping back');
            const tile1 = this.context.board.getTile(
              this.pendingSwapTile1.row,
              this.pendingSwapTile1.col
            );
            const tile2 = this.context.board.getTile(
              this.pendingSwapTile2.row,
              this.pendingSwapTile2.col
            );
            if (tile1 && tile2) {
              this.context.board.swapTiles(tile1, tile2);
            }
            console.log('[GameStateMachine] Swapped back, board restored');
            this.logBoardState();
            // 重新启用输入，因为我们还在IdleState中
            this.context.setInputEnabled(true);
            console.log('[GameStateMachine] Input re-enabled after invalid swap');
            // 发出 SWAP_CANCELLED 事件
            eventManager.emit(GameEvents.SWAP_CANCELLED, {
              success: false,
              tile1: this.pendingSwapTile1,
              tile2: this.pendingSwapTile2,
            });
          }

          // 清除待处理状态
          this.pendingSwapTile1 = null;
          this.pendingSwapTile2 = null;
        }
      })
    );

    // 交换验证通过 -> 切换到 MatchingState
    this.unsubscribeFunctions.push(
      eventManager.on(GameEvents.SWAP_VALIDATED, () => {
        if (!this.isRunning) return;
        console.log('[GameStateMachine] ==========================================');
        console.log(`[GameStateMachine] SWAP_VALIDATED received!`);
        console.log(`[GameStateMachine] Current state: ${this.currentState?.type}`);
        console.log('[GameStateMachine] ==========================================');

        if (this.currentState?.type === GameStateType.IDLE) {
          console.log('[GameStateMachine] Swap validated, changing to MatchingState');
          this.changeState(new MatchingState());
        } else {
          console.warn(
            `[GameStateMachine] Ignoring SWAP_VALIDATED - current state is ${this.currentState?.type}, expected IDLE`
          );
        }
      })
    );

    // 交换取消（无效交换）-> 保持在 IdleState
    this.unsubscribeFunctions.push(
      eventManager.on(GameEvents.SWAP_CANCELLED, () => {
        if (!this.isRunning) return;
        console.log('[GameStateMachine] SWAP_CANCELLED received, staying in IdleState');
        // 保持在 IdleState，输入已经重新启用
      })
    );

    // 消除动画开始 -> MatchingState 已经执行了消除，等待动画完成
    this.unsubscribeFunctions.push(
      eventManager.on(GameEvents.TILE_MATCHED, () => {
        if (!this.isRunning) return;
        console.log('[GameStateMachine] TILE_MATCHED received, elimination animation started');
        this.isWaitingForEliminationAnimation = true;

        // 测试模式下：立即发出消除动画完成事件
        if (GameStateMachine.testMode) {
          console.log('[GameStateMachine] Test mode: auto-completing elimination animation');
          eventManager.emit(GameEvents.ELIMINATE_ANIMATION_COMPLETE);
        }
      })
    );

    // 消除动画完成 -> 发出 ELIMINATION_COMPLETE
    this.unsubscribeFunctions.push(
      eventManager.on(GameEvents.ELIMINATE_ANIMATION_COMPLETE, () => {
        if (!this.isRunning) return;
        console.log('[GameStateMachine] ELIMINATE_ANIMATION_COMPLETE received');

        if (this.isWaitingForEliminationAnimation) {
          this.isWaitingForEliminationAnimation = false;
          console.log(
            '[GameStateMachine] Elimination animation complete, emitting ELIMINATION_COMPLETE'
          );
          eventManager.emit(GameEvents.ELIMINATION_COMPLETE);
        }
      })
    );

    // 消除逻辑完成 -> 切换到 FallingState（或禁用下落）
    this.unsubscribeFunctions.push(
      eventManager.on(GameEvents.ELIMINATION_COMPLETE, () => {
        if (!this.isRunning) return;
        console.log('[GameStateMachine] ==========================================');
        console.log(`[GameStateMachine] ELIMINATION_COMPLETE received!`);
        console.log(`[GameStateMachine] Current state: ${this.currentState?.type}`);
        console.log('[GameStateMachine] ==========================================');

        if (this.currentState?.type === GameStateType.MATCHING) {
          if (GameStateMachine.disableFalling) {
            // 禁用下落，直接回到 IdleState
            console.log('[GameStateMachine] Falling disabled, changing to IdleState');
            this.changeState(new IdleState());
          } else {
            // 正常流程：切换到 FallingState
            console.log('[GameStateMachine] Elimination complete, changing to FallingState');
            this.changeState(new FallingState());
          }
        } else {
          console.warn(
            `[GameStateMachine] Ignoring ELIMINATION_COMPLETE - current state is ${this.currentState?.type}, expected MATCHING`
          );
        }
      })
    );

    // 重力下落逻辑完成 -> 检查连锁反应
    this.unsubscribeFunctions.push(
      eventManager.on(GameEvents.GRAVITY_COMPLETE, (data: { hasCascade?: boolean }) => {
        if (!this.isRunning) return;
        console.log(
          `[GameStateMachine] GRAVITY_COMPLETE received, currentState=${this.currentState?.type}, hasCascade=${data?.hasCascade}`
        );

        if (this.currentState?.type === GameStateType.FALLING) {
          // FallingState 已经检查过是否有新匹配，直接根据 hasCascade 决定下一步
          if (data?.hasCascade) {
            // 还有匹配，继续 MatchingState（连锁反应）
            console.log('[GameStateMachine] Chain reaction detected, changing to MatchingState');
            this.changeState(new MatchingState());
          } else {
            // 没有匹配了，回到 IdleState
            console.log('[GameStateMachine] No cascade, changing to IdleState');
            this.changeState(new IdleState());
          }
        }
      })
    );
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
    // 移除所有通过 registerEventListeners 注册的事件监听器
    if (this.unsubscribeFunctions.length > 0) {
      for (const unsub of this.unsubscribeFunctions) {
        try {
          unsub();
        } catch (e) {
          console.warn('[GameStateMachine] Failed to unsubscribe event listener', e);
        }
      }
      this.unsubscribeFunctions = [];
    }
  }

  /**
   * 切换状态
   */
  public changeState(newState: IGameState): void {
    const prevState = this.currentState?.type || 'null';
    const newStateType = newState.type;

    console.log(`[GameStateMachine] Changing state: ${prevState} -> ${newStateType}`);

    // 退出当前状态
    if (this.currentState) {
      console.log(`[GameStateMachine] Exiting ${prevState} state`);
      this.currentState.exit(this.context);
    }

    // 切换到新状态
    this.currentState = newState;
    console.log(`[GameStateMachine] Entering ${newStateType} state`);
    this.currentState.enter(this.context);

    console.log(`[GameStateMachine] State change complete: ${newStateType}`);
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
   * 检查输入是否启用
   */
  public isInputEnabled(): boolean {
    return this.context.isInputEnabled;
  }

  /**
   * 检查是否在运行
   */
  public isActive(): boolean {
    return this.isRunning;
  }

  /**
   * 打印棋盘状态（调试用）
   */
  private logBoardState(): void {
    const board = this.context.board;
    const size = board.getSize();
    console.log('[GameStateMachine] Current board state:');
    for (let row = 0; row < size.rows; row++) {
      let rowStr = `  [${row}] `;
      for (let col = 0; col < size.cols; col++) {
        const tile = board.getTile(row, col);
        rowStr += tile ? `${tile.type[0].toUpperCase()} ` : '. ';
      }
      console.log(rowStr);
    }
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
