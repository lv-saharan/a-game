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

    // 交换完成 -> 切换到 MatchingState（只在交换成功且有匹配时）
    eventManager.on(GameEvents.SWAP_COMPLETE, (data: { success: boolean }) => {
      console.log(`[GameStateMachine] SWAP_COMPLETE received, success=${data.success}, currentState=${this.currentState?.type}`);
      if (this.currentState?.type === GameStateType.IDLE && data.success) {
        console.log('[GameStateMachine] Swap successful, changing to MatchingState');
        this.changeState(new MatchingState());
      } else if (this.currentState?.type === GameStateType.IDLE && !data.success) {
        console.log('[GameStateMachine] Swap failed, staying in IdleState');
        // 无效交换，保持在 IdleState，输入已经被重新启用
      }
    });

    // 棋子交换事件（从GameScene发出）-> 触发交换逻辑
    eventManager.on(GameEvents.TILE_SWAPPED, (data: { tile1: { row: number; col: number }; tile2: { row: number; col: number }; isValid: boolean }) => {
      console.log(`[GameStateMachine] TILE_SWAPPED received: (${data.tile1.row},${data.tile1.col}) -> (${data.tile2.row},${data.tile2.col})`);
      if (this.currentState?.type === GameStateType.IDLE && data.isValid) {
        // 执行交换逻辑
        const tile1 = this.context.board.getTile(data.tile1.row, data.tile1.col);
        const tile2 = this.context.board.getTile(data.tile2.row, data.tile2.col);
        
        if (tile1 && tile2) {
          console.log(`[GameStateMachine] Before swap: tile1(${tile1.type}) at (${tile1.row},${tile1.col}), tile2(${tile2.type}) at (${tile2.row},${tile2.col})`);
          this.logBoardState();
          
          // 在棋盘上交换棋子
          this.context.board.swapTiles(tile1, tile2);
          console.log(`[GameStateMachine] After swap: tile1 now at (${tile1.row},${tile1.col}), tile2 now at (${tile2.row},${tile2.col})`);
          this.logBoardState();
          
          // 检查是否有匹配（使用交换后的棋盘状态）
          const matches = this.context.engine.findMatches();
          console.log(`[GameStateMachine] Found ${matches.length} matches after swap`);
          if (matches.length > 0) {
            matches.forEach((match, i) => {
              console.log(`[GameStateMachine] Match ${i+1}: ${match.matchedTiles.length} tiles of type ${match.matchedTiles[0]?.type}`);
            });
          }
          
          if (matches.length > 0) {
            // 有匹配，发出SWAP_COMPLETE事件（由监听器切换到 MatchingState）
            console.log('[GameStateMachine] Matches found, emitting SWAP_COMPLETE');
            eventManager.emit(GameEvents.SWAP_COMPLETE, { success: true, tile1: data.tile1, tile2: data.tile2 });
            // 不要在这里直接切换状态，让 SWAP_COMPLETE 监听器处理
          } else {
            // 没有匹配，交换回来（无效交换）
            console.log('[GameStateMachine] No matches, swapping back');
            this.context.board.swapTiles(tile1, tile2);
            console.log('[GameStateMachine] Swapped back, board restored');
            this.logBoardState();
            // 重新启用输入，因为我们还在IdleState中
            this.context.setInputEnabled(true);
            console.log('[GameStateMachine] Input re-enabled after invalid swap');
            // 通知GameScene交换无效（通过事件）
            eventManager.emit(GameEvents.SWAP_COMPLETE, { success: false, tile1: data.tile1, tile2: data.tile2 });
          }
        }
      } else {
        console.log(`[GameStateMachine] Ignoring TILE_SWAPPED: state=${this.currentState?.type}, isValid=${data.isValid}`);
      }
    });

    // 消除完成 -> 切换到 FallingState
    eventManager.on(GameEvents.ELIMINATE_COMPLETE, () => {
      console.log('[GameStateMachine] ==========================================');
      console.log(`[GameStateMachine] ELIMINATE_COMPLETE received!`);
      console.log(`[GameStateMachine] Current state: ${this.currentState?.type}`);
      console.log('[GameStateMachine] ==========================================');
      
      if (this.currentState?.type === GameStateType.MATCHING) {
        console.log('[GameStateMachine] State is MATCHING -> Changing to FallingState');
        this.changeState(new FallingState());
      } else {
        console.warn(`[GameStateMachine] Ignoring ELIMINATE_COMPLETE - current state is ${this.currentState?.type}, expected MATCHING`);
      }
    });

    // 下落完成 -> 检查是否还有匹配
    eventManager.on(GameEvents.FALL_COMPLETE, () => {
      console.log(`[GameStateMachine] FALL_COMPLETE received, currentState=${this.currentState?.type}`);
      if (this.currentState?.type === GameStateType.FALLING) {
        console.log('[GameStateMachine] Board state after falling:');
        this.logBoardState();
        
        // 检查新位置是否有新的匹配
        const matches = this.context.engine.findMatches();
        console.log(`[GameStateMachine] After fall, found ${matches.length} matches`);
        if (matches.length > 0) {
          matches.forEach((match, i) => {
            console.log(`[GameStateMachine] Chain match ${i+1}: ${match.matchedTiles.length} tiles of type ${match.matchedTiles[0]?.type}`);
          });
          // 还有匹配，继续 MatchingState
          console.log('[GameStateMachine] Changing to MatchingState (chain reaction)');
          this.changeState(new MatchingState());
        } else {
          // 没有匹配了，回到 IdleState
          console.log('[GameStateMachine] Changing to IdleState');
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
