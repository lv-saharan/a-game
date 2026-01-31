// FallingState - 下落状态
// 处理棋子重力下落和填充新棋子

import { BaseGameState, GameStateType, type IGameContext } from './IGameState';
import { GameEvents } from '../types/events';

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
   * 动画持续时间（毫秒）
   */
  private readonly ANIMATION_DURATION: number = 600;

  /**
   * 下落信息
   */
  private fallingInfo: Array<{ tileId: string; fromRow: number; toRow: number }> = [];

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

    // 执行重力下落和填充
    const result = context.engine.applyGravityAndFill();

    // 记录下落信息
    this.fallingInfo = result.falling.map(f => ({
      tileId: f.tile.id,
      fromRow: f.fromRow,
      toRow: f.toRow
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

    // 发送状态改变事件
    context.eventManager.emit(GameEvents.STATE_CHANGED, {
      previousState: GameStateType.MATCHING,
      currentState: this.type
    });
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
   */
  update(context: IGameContext, delta: number): void {
    super.update(context, delta);

    // 等待动画完成
    if (this.elapsed >= this.ANIMATION_DURATION && !this.isFallingComplete) {
      this.isFallingComplete = true;

      // 发送下落完成事件
      context.eventManager.emit(GameEvents.FALL_COMPLETE, {
        animationType: 'fall',
        tileIds: this.fallingInfo.map(f => f.tileId)
      });

      // 发送通用动画完成事件，通知状态机切换回 IdleState 或继续 MatchingState
      context.eventManager.emit(GameEvents.ANIMATION_COMPLETE, {
        animationType: 'fall'
      });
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
  public getFallingInfo(): Array<{ tileId: string; fromRow: number; toRow: number }> {
    return [...this.fallingInfo];
  }

  /**
   * 获取新棋子信息
   */
  public getNewTiles(): Array<{ tileId: string; row: number; col: number }> {
    return [...this.newTiles];
  }
}
