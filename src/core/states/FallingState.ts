// FallingState - 下落状态
// 处理棋子重力下落和填充新棋子

import { BaseGameState, GameStateType, type IGameContext } from './IGameState';
import { GameEvents } from '../types/events';
import type { Board } from '../Board';

/**
 * FallingState 类
 * 处理重力下落和填充新棋子的状态
 */
export class FallingState extends BaseGameState {
  readonly type = GameStateType.FALLING;

  /**
   * 是否已完成下落处理
   */
  private isFallingComplete: boolean = false;



  /**
   * 下落信息
   */
  private fallingInfo: Array<{ tileId: string; from: { row: number; col: number }; to: { row: number; col: number } }> = [];

  /**
   * 新棋子列表
   */
  private newTiles: Array<{ tileId: string; row: number; col: number }> = [];

  /**
   * 进入状态 - 执行重力下落
   */
  enter(context: IGameContext): void {
    super.enter(context);
    this.isFallingComplete = false;
    this.elapsed = 0;

    console.log('[FallingState] ==========================================');
    console.log('[FallingState] ENTERING FALLING STATE');
    console.log('[FallingState] ==========================================');
    console.log('[FallingState] Board state BEFORE gravity:');
    this.logBoardState(context.board);

    // 执行重力下落和填充
    const result = context.engine.applyGravityAndFill();

    console.log(`[FallingState] Gravity applied: ${result.falling.length} tiles falling, ${result.newTiles.length} new tiles`);
    console.log('[FallingState] Board after gravity:');
    this.logBoardState(context.board);

    // 记录下落信息
    this.fallingInfo = result.falling.map(f => ({
      tileId: f.tile.id,
      from: { row: f.fromRow, col: f.tile.col },
      to: { row: f.toRow, col: f.tile.col }
    }));

    // 记录新棋子信息
    this.newTiles = result.newTiles.map(t => ({
      tileId: t.id,
      row: t.row,
      col: t.col
    }));

    // 发送下落开始事件
    context.eventManager.emit(GameEvents.TILE_FALLING, {
      fallingTiles: this.fallingInfo,
      newTiles: this.newTiles
    });

    // 发送新棋子生成事件
    if (this.newTiles.length > 0) {
      context.eventManager.emit(GameEvents.TILE_CREATED, {
        tiles: this.newTiles.map(t => ({
          position: { row: t.row, col: t.col },
          tile: context.board.getTile(t.row, t.col)
        })).filter(t => t.tile !== null)
      });
    }

    // 发送状态改变事件
    context.eventManager.emit(GameEvents.STATE_CHANGED, {
      previousState: GameStateType.MATCHING,
      currentState: this.type
    });
  }

  private logBoardState(board: Board): void {
    const size = board.getSize();
    for (let row = 0; row < size.rows; row++) {
      let rowStr = `[${row}] `;
      for (let col = 0; col < size.cols; col++) {
        const tile = board.getTile(row, col);
        rowStr += tile ? `${tile.type[0].toUpperCase()} ` : '. ';
      }
      console.log(rowStr);
    }
  }

  /**
   * 退出状态
   */
  exit(context: IGameContext): void {
    super.exit(context);

    // 清除下落信息
    this.fallingInfo = [];
    this.newTiles = [];
    this.isFallingComplete = false;
  }

  /**
   * 更新状态 - 等待动画完成
   * 注意：FALL_COMPLETE 事件由 GameScene 在动画完成后发出
   */
  update(context: IGameContext, delta: number): void {
    super.update(context, delta);

    // 等待 GameScene 的动画完成事件
    // 不在这里发出 FALL_COMPLETE，由 GameScene 在 animateFalling 完成后发出
  }

  /**
   * 标记下落完成（由 GameScene 调用）
   */
  public markComplete(): void {
    if (!this.isFallingComplete) {
      this.isFallingComplete = true;
      console.log('[FallingState] Marked as complete by GameScene');
    }
  }

  /**
   * 检查是否下落完成
   */
  public isComplete(): boolean {
    return this.isFallingComplete;
  }

  /**
   * 获取下落信息
   */
  public getFallingInfo(): Array<{ tileId: string; from: { row: number; col: number }; to: { row: number; col: number } }> {
    return [...this.fallingInfo];
  }

  /**
   * 获取新棋子信息
   */
  public getNewTiles(): Array<{ tileId: string; row: number; col: number }> {
    return [...this.newTiles];
  }
}
