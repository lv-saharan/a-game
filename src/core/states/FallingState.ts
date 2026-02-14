// FallingState.ts
// 标准消消乐重力下落状态 - 等待动画完成后才执行后续操作

import { BaseGameState, GameStateType, type IGameContext } from './IGameState';
import { GameEvents } from '../types/events';

/**
 * FallingState
 *
 * 改进设计：
 * 1. 进入状态立即执行重力下落和填充（数据更新）
 * 2. 发出动画事件让 GameScene 播放动画
 * 3. 等待动画完成事件（FALL_ANIMATION_COMPLETE, TILE_CREATION_ANIMATION_COMPLETE）
 * 4. 动画完成后，检查是否有新的匹配（连锁反应）
 * 5. 发出 GRAVITY_COMPLETE 事件，让状态机决定下一步
 *
 * 关键改进：
 * - 等待动画完成后才进行连锁检测
 * - 确保所有空位已补全
 * - 动画和逻辑分离
 */
export class FallingState extends BaseGameState {
  readonly type = GameStateType.FALLING;

  private fallingInfo: Array<{
    from: { row: number; col: number };
    to: { row: number; col: number };
  }> = [];
  private newTiles: Array<{ row: number; col: number }> = [];
  private isWaitingForFallAnimation: boolean = false;

  /**
   * 禁用连锁反应检测标志
   * 为 true 时，填充新棋子后不检测是否形成新的匹配，直接回到 IdleState
   */
  public static disableCascadeDetection: boolean = false;

  /**
   * 测试模式标志
   * 在测试模式下，动画会立即完成，允许同步测试状态转换
   */
  public static testMode: boolean = false;

  enter(context: IGameContext): void {
    super.enter(context);

    // 1. 执行重力下落（数据更新！）
    console.log('[FallingState] Executing gravity...');
    const gravityResult = context.board.applyGravity();
    this.fallingInfo = gravityResult.map((f) => ({
      from: { row: f.fromRow, col: f.tile.col },
      to: { row: f.toRow, col: f.tile.col },
    }));
    console.log(`[FallingState] Gravity complete: ${this.fallingInfo.length} tiles fell`);

    // 2. 填充新棋子（数据更新！）- 循环填充直到所有空位被补全
    console.log('[FallingState] Filling empty spaces...');
    const maxFillAttempts = 10;
    let fillAttempt = 0;

    while (fillAttempt < maxFillAttempts) {
      const newTileObjects = context.board.fillEmptySpaces();
      if (newTileObjects.length > 0) {
        console.log(
          `[FallingState] Fill attempt ${fillAttempt + 1}: ${newTileObjects.length} new tiles created`
        );
        this.newTiles.push(...newTileObjects.map((t) => ({ row: t.row, col: t.col })));
      }

      const emptyCount = this.countEmptyTiles(context);
      if (emptyCount === 0) {
        break;
      }

      console.warn(
        `[FallingState] ${emptyCount} empty tiles remain after fill attempt ${fillAttempt + 1}`
      );
      fillAttempt++;
    }

    const finalEmptyCount = this.countEmptyTiles(context);
    if (finalEmptyCount > 0) {
      console.error(
        `[FallingState] CRITICAL: ${finalEmptyCount} empty tiles still remain after ${maxFillAttempts} fill attempts!`
      );
    }

    console.log(`[FallingState] Fill complete: ${this.newTiles.length} total new tiles created`);

    // 3. 统一下落动画 - 将新棋子也转换为下落信息
    // 新棋子从屏幕外（row = -1, -2, ...）下落到目标位置
    const unifiedFallingInfo = [...this.fallingInfo];

    // 为每列计算新棋子的起始位置（屏幕外）
    // 使用递增索引：第一个棋子从-1开始，第二个从-2，以此类推
    const colNewTileIndices = new Map<number, number>();

    // 将新棋子添加到统一下落信息中
    for (const pos of this.newTiles) {
      const tile = context.board.getTile(pos.row, pos.col);
      if (tile) {
        // 计算该列这是第几个新棋子
        const col = pos.col;
        let index = colNewTileIndices.get(col) || 0;
        index++;
        colNewTileIndices.set(col, index);

        // 起始行 = -index（屏幕外，如 -1, -2, -3...）
        const fromRow = -index;

        unifiedFallingInfo.push({
          from: { row: fromRow, col: pos.col },
          to: { row: pos.row, col: pos.col },
        });
      }
    }

    // 4. 先发送新棋子数据事件（创建精灵）
    // 注意：必须先创建精灵，再发送TILE_FALLING事件，否则动画找不到精灵
    if (this.newTiles.length > 0) {
      const newTilesWithData = this.newTiles.map((pos) => ({
        position: pos,
        tile: context.board.getTile(pos.row, pos.col)!,
      }));
      context.eventManager.emit(GameEvents.TILE_CREATED, {
        tiles: newTilesWithData,
      });
    }

    // 5. 再发送统一的下落动画事件
    if (unifiedFallingInfo.length > 0) {
      console.log(
        `[FallingState] Emitting TILE_FALLING with ${unifiedFallingInfo.length} tiles (${this.fallingInfo.length} existing + ${this.newTiles.length} new)...`
      );
      context.eventManager.emit(GameEvents.TILE_FALLING, {
        fallingTiles: unifiedFallingInfo,
      });
      this.isWaitingForFallAnimation = true;
    }

    if (unifiedFallingInfo.length === 0 || FallingState.testMode) {
      if (FallingState.testMode && unifiedFallingInfo.length > 0) {
        console.log('[FallingState] Test mode: skipping animation wait');
      } else {
        console.log('[FallingState] No animation needed, completing immediately...');
      }
      this.complete(context);
    } else {
      console.log('[FallingState] Waiting for animations to complete...');
      this.waitForAnimations(context);
    }
  }

  /**
   * 等待动画完成
   * 注意：现在新棋子的下落已合并到统一的 TILE_FALLING 事件中
   * 只需要等待 FALL_ANIMATION_COMPLETE
   */
  private waitForAnimations(context: IGameContext): void {
    if (this.isWaitingForFallAnimation) {
      const unsubscribeFall = context.eventManager.on(GameEvents.FALL_ANIMATION_COMPLETE, () => {
        console.log('[FallingState] Fall animation complete');
        this.isWaitingForFallAnimation = false;
        this.complete(context);
        unsubscribeFall();
      });
    } else {
      // 没有动画需要等待，直接完成
      this.complete(context);
    }
  }

  /**
   * 完成 FallingState，执行连锁检测
   */
  private complete(context: IGameContext): void {
    // 再次验证所有空位已被填充
    const emptyCount = this.countEmptyTiles(context);
    if (emptyCount > 0) {
      console.warn(
        `[FallingState] ${emptyCount} empty tiles found before cascade check, filling...`
      );
      const additionalTiles = context.board.fillTopEmptySpaces();
      console.log(`[FallingState] Filled ${additionalTiles.length} additional tiles`);
    }

    // 检查是否有新的匹配（连锁反应）
    let hasCascade = false;

    if (FallingState.disableCascadeDetection) {
      console.log('[FallingState] Cascade detection disabled, skipping...');
      hasCascade = false;
    } else {
      console.log('[FallingState] Checking for cascade...');
      const newMatches = context.engine.findMatches();
      hasCascade = newMatches.length > 0;

      if (hasCascade) {
        console.log(`[FallingState] Cascade detected with ${newMatches.length} matches`);
      } else {
        console.log('[FallingState] No cascade detected');
      }
    }

    // 发出完成事件
    console.log('[FallingState] Emitting GRAVITY_COMPLETE');
    context.eventManager.emit(GameEvents.GRAVITY_COMPLETE, { hasCascade });
  }

  /**
   * 统计空位数量
   */
  private countEmptyTiles(context: IGameContext): number {
    let count = 0;
    const size = context.board.getSize();
    for (let row = 0; row < size.rows; row++) {
      for (let col = 0; col < size.cols; col++) {
        if (!context.board.getTile(row, col)) {
          count++;
        }
      }
    }
    return count;
  }

  update(_context: IGameContext, _delta: number): void {
    // 等待动画完成，不需要每帧更新
  }

  exit(context: IGameContext): void {
    super.exit(context);
    this.fallingInfo = [];
    this.newTiles = [];
    this.isWaitingForFallAnimation = false;
  }

  /**
   * 获取下落信息（供测试使用）
   */
  getFallingInfo(): Array<{
    from: { row: number; col: number };
    to: { row: number; col: number };
  }> {
    return this.fallingInfo;
  }

  /**
   * 获取新创建的棋子位置（供测试使用）
   */
  getNewTiles(): Array<{ row: number; col: number }> {
    return this.newTiles;
  }
}
