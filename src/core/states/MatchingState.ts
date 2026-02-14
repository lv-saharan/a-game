// MatchingState.ts
// 标准消消乐匹配消除状态 - 纯逻辑状态，立即执行数据更新

import { BaseGameState, GameStateType, type IGameContext } from './IGameState';
import { GameEvents } from '../types/events';
import type { MatchResult } from '../strategies/IMatchStrategy';
import { TileFactory } from '../factories/TileFactory';

/**
 * MatchingState
 *
 * 消除状态设计：
 * 1. 进入状态立即执行消除（数据更新）
 * 2. 发出 TILE_MATCHED 事件让 GameScene 播放动画（视觉效果，并行）
 * 3. 不立即发出 ELIMINATION_COMPLETE，等待动画完成后再发出
 *
 * 关键设计原则：
 * - 逻辑先行：数据更新立即完成
 * - 动画跟随：GameScene 独立播放动画，不阻塞状态机
 * - 事件解耦：ELIMINATION_COMPLETE 在动画完成后由 GameStateMachine 发出
 */
export class MatchingState extends BaseGameState {
  readonly type = GameStateType.MATCHING;

  private matches: MatchResult[] = [];

  enter(context: IGameContext): void {
    super.enter(context);

    // 1. 查找匹配
    this.matches = context.engine.findMatches();

    if (this.matches.length === 0) {
      console.log('[MatchingState] No matches found');
      // 没有匹配，直接回到 IdleState（通过发出逻辑事件）
      context.eventManager.emit(GameEvents.ELIMINATION_COMPLETE);
      return;
    }

    const matchedTiles = this.matches.flatMap((m) => m.matchedTiles);
    console.log(
      `[MatchingState] Found ${this.matches.length} matches, ${matchedTiles.length} tiles to eliminate`
    );

    // 2. 立即执行消除（数据更新！）
    console.log('[MatchingState] Executing elimination...');
    context.engine.eliminateMatches(this.matches);
    console.log('[MatchingState] Elimination complete, board has empty spaces');

    // 2.5 创建特殊棋子（如果启用）
    if (context.specialEnabled) {
      this.createSpecialTiles(context);
    }

    // 3. 通知 GameScene 播放动画（视觉效果，不影响数据流）
    // 去重以避免同一个棋子因为多个匹配而被重复动画处理
    const uniquePositionMap = new Map<string, { row: number; col: number; type: string }>();
    for (const t of matchedTiles) {
      const key = `${t.row},${t.col}`;
      if (!uniquePositionMap.has(key)) {
        uniquePositionMap.set(key, { row: t.row, col: t.col, type: t.type });
      }
    }
    const positions = Array.from(uniquePositionMap.values());

    // 统计各类型棋子消除数量（用于收集目标检查）
    const collectedTiles: Record<string, number> = {};
    for (const pos of positions) {
      collectedTiles[pos.type] = (collectedTiles[pos.type] || 0) + 1;
    }

    context.eventManager.emit(GameEvents.TILE_MATCHED, {
      positions,
      score: this.matches.reduce((sum, m) => sum + m.score, 0),
      collectedTiles, // 新增：传递消除的棋子类型统计
    });

    // 4. 等待消除动画完成后发出 ELIMINATION_COMPLETE
    // 注意：现在由 GameStateMachine 监听 ELIMINATE_ANIMATION_COMPLETE 事件
    console.log('[MatchingState] Waiting for elimination animation to complete...');
  }

  update(_context: IGameContext, _delta: number): void {
    // 空实现 - 纯逻辑状态，不等待动画
  }

  exit(context: IGameContext): void {
    super.exit(context);
    this.matches = [];
  }

  /**
   * 获取当前匹配的棋子信息（供测试使用）
   */
  getMatches(): MatchResult[] {
    return this.matches;
  }

  /**
   * 检查是否已完成（供测试使用）
   * 如果没有匹配，则视为已完成
   */
  isComplete(): boolean {
    return this.matches.length === 0;
  }

  /**
   * 创建特殊棋子
   * 根据匹配结果创建对应的特殊道具
   */
  private createSpecialTiles(context: IGameContext): void {
    const tileFactory = TileFactory.getInstance();

    for (const match of this.matches) {
      if (match.specialCreated && match.specialPosition) {
        // 找到匹配棋子的基础类型
        const baseTile = match.matchedTiles[0];
        if (!baseTile) continue;

        // 创建特殊棋子
        const specialTile = tileFactory.createSpecial(
          match.specialPosition.row,
          match.specialPosition.col,
          match.specialCreated,
          baseTile.type
        );

        // 放置到棋盘上
        context.board.setTile(match.specialPosition.row, match.specialPosition.col, specialTile);

        console.log(
          `[MatchingState] Created special tile: ${match.specialCreated} at (${match.specialPosition.row}, ${match.specialPosition.col})`
        );
      }
    }
  }
}
