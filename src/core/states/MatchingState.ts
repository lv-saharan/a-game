// MatchingState - 匹配检查状态
// 检查并处理棋子匹配，播放消除动画

import { BaseGameState, GameStateType, type IGameContext } from './IGameState';
import { GameEvents } from '../types/events';
import type { MatchResult } from '../strategies/IMatchStrategy';

/**
 * MatchingState 类
 * 处理匹配检查和消除逻辑的状态
 */
export class MatchingState extends BaseGameState {
  readonly type = GameStateType.MATCHING;

  /**
   * 匹配结果列表
   */
  private matches: MatchResult[] = [];

  /**
   * 是否已完成匹配处理
   */
  private isProcessingComplete: boolean = false;

  /**
   * 动画持续时间（毫秒）
   */
  private readonly ANIMATION_DURATION: number = 500;

  /**
   * 进入状态 - 执行匹配检查
   */
  enter(context: IGameContext): void {
    super.enter(context);
    this.isProcessingComplete = false;
    this.elapsed = 0;

    // 查找匹配
    this.matches = context.engine.findMatches();

    if (this.matches.length === 0) {
      // 没有匹配，直接标记完成
      this.isProcessingComplete = true;
    } else {
      // 有匹配，消除棋子
      this.processMatches(context);
    }

    // 发送状态改变事件
    context.eventManager.emit(GameEvents.STATE_CHANGED, {
      previousState: GameStateType.IDLE,
      currentState: this.type
    });
  }

  /**
   * 处理匹配
   */
  private processMatches(context: IGameContext): void {
    let totalScore = 0;
    const specialTiles: Array<{ type: string; position: { row: number; col: number } }> = [];

    for (const match of this.matches) {
      totalScore += match.score;

      // 标记棋子为匹配中
      for (const tile of match.matchedTiles) {
        tile.markForMatch();
      }

      // 收集特殊棋子信息
      if (match.specialCreated && match.specialPosition) {
        specialTiles.push({
          type: match.specialCreated,
          position: match.specialPosition
        });
      }
    }

    // 发送匹配事件
    context.eventManager.emit(GameEvents.TILE_MATCHED, {
      matchedTiles: this.matches.flatMap(m => m.matchedTiles.map(t => ({
        tileId: t.id,
        row: t.row,
        col: t.col,
        type: t.type
      }))),
      score: totalScore,
      combo: 1, // 基础连击数
      specialTiles
    });

    // 发送分数更新事件
    context.eventManager.emit(GameEvents.SCORE_UPDATED, {
      currentScore: totalScore,
      addedScore: totalScore,
      combo: 1
    });
  }

  /**
   * 退出状态
   */
  exit(context: IGameContext): void {
    super.exit(context);

    // 执行实际的消除
    if (this.matches.length > 0) {
      context.engine.eliminateMatches(this.matches);
    }

    // 清除匹配结果
    this.matches = [];
    this.isProcessingComplete = false;
  }

  /**
   * 更新状态 - 等待动画完成
   */
  update(context: IGameContext, delta: number): void {
    super.update(context, delta);

    // 如果没有匹配，立即完成
    if (this.matches.length === 0) {
      this.isProcessingComplete = true;
      return;
    }

    // 等待动画完成
    if (this.elapsed >= this.ANIMATION_DURATION && !this.isProcessingComplete) {
      this.isProcessingComplete = true;

      // 发送动画完成事件，通知状态机切换到 FallingState
      context.eventManager.emit(GameEvents.ELIMINATE_COMPLETE, {
        animationType: 'eliminate',
        tileIds: this.matches.flatMap(m => m.matchedTiles.map(t => t.id))
      });
    }
  }

  /**
   * 检查是否处理完成
   */
  public isComplete(): boolean {
    return this.isProcessingComplete;
  }

  /**
   * 获取匹配结果
   */
  public getMatches(): MatchResult[] {
    return [...this.matches];
  }
}
