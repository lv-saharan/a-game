// FiveMatchStrategy - 五连匹配策略
// 5个相同元素连成一线，生成彩虹炸弹

import { BaseMatchStrategy, type MatchResult } from './IMatchStrategy';
import type { Tile } from '../Tile';
import { SpecialTileType } from '../types/tile';

/**
 * 五连匹配策略
 * 5个相同元素连成一线，生成彩虹炸弹，分数x2
 */
export class FiveMatchStrategy extends BaseMatchStrategy {
  readonly name = 'FiveMatch';

  /**
   * 检查是否满足5连匹配条件
   */
  canMatch(tiles: Tile[]): boolean {
    if (tiles.length !== 5) {
      return false;
    }

    // 所有棋子类型必须相同
    const firstType = tiles[0].type;
    if (!tiles.every(tile => tile.type === firstType)) {
      return false;
    }

    // 检查是否连成一线（横向或纵向）
    return this.isStraightLine(tiles);
  }

  /**
   * 检查是否连成一线
   */
  private isStraightLine(tiles: Tile[]): boolean {
    if (tiles.length === 0) return false;

    // 检查是否在同一行
    const firstRow = tiles[0].row;
    const sameRow = tiles.every(tile => tile.row === firstRow);

    // 检查是否在同一列
    const firstCol = tiles[0].col;
    const sameCol = tiles.every(tile => tile.col === firstCol);

    return sameRow || sameCol;
  }

  /**
   * 执行5连匹配逻辑
   */
  execute(tiles: Tile[], centerTile: Tile): MatchResult {
    if (!this.canMatch(tiles)) {
      throw new Error('Invalid match: tiles do not satisfy five match condition');
    }

    // 分数倍率2.0，生成彩虹炸弹
    const score = this.calculateBaseScore(tiles.length, 2);

    return {
      matchedTiles: tiles,
      score,
      specialCreated: SpecialTileType.RAINBOW,
      specialPosition: { row: centerTile.row, col: centerTile.col },
      matchType: 'five'
    };
  }
}
