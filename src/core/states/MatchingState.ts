// MatchingState - 匹配检查状态
// 简化版本：立即执行消除，动画并行播放

import { BaseGameState, GameStateType, type IGameContext } from './IGameState';
import { GameEvents } from '../types/events';
import type { MatchResult } from '../strategies/IMatchStrategy';

/**
 * MatchingState 类
 * 处理匹配检查和消除逻辑的状态
 *
 * 简化流程：
 * 1. 进入状态立即执行消除（数据更新）
 * 2. 发出 TILE_MATCHED 事件让 GameScene 播放动画（视觉效果）
 * 3. 等待动画完成后进入 FallingState
 */
export class MatchingState extends BaseGameState {
  readonly type = GameStateType.MATCHING;

  private matches: MatchResult[] = [];
  private isProcessingComplete: boolean = false;

  enter(context: IGameContext): void {
    super.enter(context);
    this.isProcessingComplete = false;
    this.elapsed = 0;

    // 查找匹配
    this.matches = context.engine.findMatches();

    if (this.matches.length === 0) {
      this.isProcessingComplete = true;
      console.log('[MatchingState] No matches, completing immediately');
    } else {
      console.log(
        `[MatchingState] Found ${this.matches.length} matches with ${this.matches.flatMap((m) => m.matchedTiles).length} total tiles`
      );

      // 立即执行消除（数据更新）
      this.executeElimination(context);

      // 发出事件让 GameScene 播放动画（视觉效果，不影响数据）
      this.notifyElimination(context);
    }

    context.eventManager.emit(GameEvents.STATE_CHANGED, {
      previousState: GameStateType.IDLE,
      currentState: this.type,
    });
  }

  /**
   * 立即执行消除（数据更新）
   */
  private executeElimination(context: IGameContext): void {
    console.log('[MatchingState] Executing elimination immediately...');
    context.engine.eliminateMatches(this.matches);
    console.log('[MatchingState] Elimination complete, board has empty spaces now');
  }

  /**
   * 通知 GameScene 播放消除动画
   */
  private notifyElimination(context: IGameContext): void {
    const matchedTiles = this.matches.flatMap((m) =>
      m.matchedTiles.map((t) => ({
        row: t.row,
        col: t.col,
      }))
    );

    const totalScore = this.matches.reduce((sum, m) => sum + m.score, 0);

    console.log(
      `[MatchingState] Notifying GameScene to play elimination animation for ${matchedTiles.length} tiles`
    );

    context.eventManager.emit(GameEvents.TILE_MATCHED, {
      matchedTiles,
      score: totalScore,
      combo: 1,
    });

    context.eventManager.emit(GameEvents.SCORE_UPDATED, {
      currentScore: totalScore,
      addedScore: totalScore,
      combo: 1,
    });
  }

  update(context: IGameContext, delta: number): void {
    super.update(context, delta);

    if (this.matches.length === 0) {
      this.isProcessingComplete = true;
      return;
    }

    // 等待动画完成后发出 ELIMINATE_COMPLETE
    // 动画时长约 400ms，加上一些缓冲
    if (this.elapsed >= 500 && !this.isProcessingComplete) {
      this.isProcessingComplete = true;
      console.log('[MatchingState] Animation wait complete, emitting ELIMINATE_COMPLETE');
      context.eventManager.emit(GameEvents.ELIMINATE_COMPLETE, {
        tileCount: this.matches.flatMap((m) => m.matchedTiles).length,
      });
    }
  }

  exit(context: IGameContext): void {
    super.exit(context);
    this.matches = [];
    this.isProcessingComplete = false;
  }

  isComplete(): boolean {
    return this.isProcessingComplete;
  }

  /**
   * 获取匹配结果（供测试使用）
   */
  getMatches(): MatchResult[] {
    return [...this.matches];
  }
}
