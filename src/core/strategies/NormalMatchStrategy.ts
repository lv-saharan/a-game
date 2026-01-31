// NormalMatchStrategy - 普通三消策略
// 3个相同元素横向或纵向相连消除

import { BaseMatchStrategy, type MatchResult } from './IMatchStrategy';
import type { Tile } from '../Tile';

/**
 * 普通三消策略
 * 3个相同元素匹配，基础分数
 */
export class NormalMatchStrategy extends BaseMatchStrategy {
  readonly name = 'NormalMatch';

  /**
   * 检查是否满足3连匹配条件
   */
  canMatch(tiles: Tile[]): boolean {
    // 至少需要3个棋子
    if (tiles.length < 3) {
      return false;
    }

    // 所有棋子类型必须相同
    const firstType = tiles[0].type;
    return tiles.every(tile => tile.type === firstType);
  }

  /**
   * 执行3连匹配逻辑
   */
  execute(tiles: Tile[], _centerTile: Tile): MatchResult {
    if (!this.canMatch(tiles)) {
      throw new Error('Invalid match: tiles do not satisfy normal match condition');
    }

    // 基础分数：每个棋子10分
    const score = this.calculateBaseScore(tiles.length, 1);

    return {
      matchedTiles: tiles,
      score,
      specialCreated: null,
      specialPosition: undefined,
      matchType: 'normal'
    };
  }
}
