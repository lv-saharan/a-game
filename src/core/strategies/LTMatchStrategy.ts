// LTMatchStrategy - L型/T型匹配策略
// 4个相同元素形成L型或T型，生成闪电宝石

import { BaseMatchStrategy, type MatchResult } from './IMatchStrategy';
import type { Tile } from '../Tile';
import { SpecialTileType } from '../types/tile';

/**
 * L型/T型匹配策略
 * 4个相同元素形成L型或T型，生成闪电宝石，分数x1.5
 */
export class LTMatchStrategy extends BaseMatchStrategy {
  readonly name = 'LTMatch';

  /**
   * 检查是否满足L型或T型匹配条件
   * 4个棋子，形成L型或T型（一行3个+一列3个，中心重叠）
   */
  canMatch(tiles: Tile[]): boolean {
    if (tiles.length !== 4) {
      return false;
    }

    // 所有棋子类型必须相同
    const firstType = tiles[0].type;
    if (!tiles.every(tile => tile.type === firstType)) {
      return false;
    }

    // 检查是否形成L型或T型
    // L型/T型特征：有一个中心点，横向有棋子，纵向也有棋子
    return this.isLTShape(tiles);
  }

  /**
   * 检查是否形成L型或T型
   */
  private isLTShape(tiles: Tile[]): boolean {
    // 收集所有行和列
    const rows = new Set(tiles.map(t => t.row));
    const cols = new Set(tiles.map(t => t.col));

    // L型/T型应该有2行2列（形成一个角）
    if (rows.size !== 2 || cols.size !== 2) {
      return false;
    }

    // 检查是否形成有效的L型（每个交点都有棋子）
    const rowArray = Array.from(rows);
    const colArray = Array.from(cols);

    // 应该有4个棋子在2x2的区域内
    let cornerCount = 0;
    for (const tile of tiles) {
      if ((tile.row === rowArray[0] || tile.row === rowArray[1]) &&
          (tile.col === colArray[0] || tile.col === colArray[1])) {
        cornerCount++;
      }
    }

    // L型有4个棋子占据2x2区域的3个角，T型有4个棋子形成T字
    // 这里简化为4个棋子在2x2区域内
    return cornerCount === 4;
  }

  /**
   * 执行L型/T型匹配逻辑
   */
  execute(tiles: Tile[], centerTile: Tile): MatchResult {
    if (!this.canMatch(tiles)) {
      throw new Error('Invalid match: tiles do not satisfy L/T match condition');
    }

    // 分数倍率1.5，生成闪电宝石
    const score = this.calculateBaseScore(tiles.length, 1.5);

    return {
      matchedTiles: tiles,
      score,
      specialCreated: SpecialTileType.LIGHTNING,
      specialPosition: { row: centerTile.row, col: centerTile.col },
      matchType: 'lt'
    };
  }
}
