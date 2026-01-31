// 匹配策略接口定义
// 使用策略模式实现不同类型的匹配消除逻辑

import type { Tile } from '../Tile';
import type { SpecialTileType } from '../types/tile';

/**
 * 匹配结果接口
 */
export interface MatchResult {
  /** 匹配的棋子列表 */
  matchedTiles: Tile[];
  /** 获得的基础分数 */
  score: number;
  /** 生成的特殊棋子类型（如果有） */
  specialCreated: SpecialTileType | null;
  /** 特殊棋子生成位置 */
  specialPosition?: { row: number; col: number };
  /** 匹配类型描述 */
  matchType: string;
}

/**
 * 匹配策略接口
 * 所有匹配策略必须实现此接口
 */
export interface IMatchStrategy {
  /**
   * 策略名称
   */
  readonly name: string;

  /**
   * 执行匹配逻辑
   * @param tiles - 匹配的棋子数组
   * @param centerTile - 中心棋子（用于确定特殊棋子生成位置）
   * @returns 匹配结果
   */
  execute(tiles: Tile[], centerTile: Tile): MatchResult;

  /**
   * 检查是否满足此策略的匹配条件
   * @param tiles - 待检查的棋子数组
   * @returns 是否满足条件
   */
  canMatch(tiles: Tile[]): boolean;
}

/**
 * 匹配策略工厂
 * 根据匹配数量返回对应的策略
 */
export class MatchStrategyFactory {
  private static strategies: Map<number, IMatchStrategy> = new Map();

  /**
   * 注册策略
   */
  public static register(matchCount: number, strategy: IMatchStrategy): void {
    this.strategies.set(matchCount, strategy);
  }

  /**
   * 获取策略
   */
  public static getStrategy(matchCount: number): IMatchStrategy | null {
    return this.strategies.get(matchCount) || null;
  }

  /**
   * 获取所有已注册的策略
   */
  public static getAllStrategies(): IMatchStrategy[] {
    return Array.from(this.strategies.values());
  }

  /**
   * 清除所有策略
   */
  public static clear(): void {
    this.strategies.clear();
  }
}

/**
 * 基础匹配策略类
 * 提供通用的匹配逻辑
 */
export abstract class BaseMatchStrategy implements IMatchStrategy {
  abstract readonly name: string;

  /**
   * 基础分数计算
   */
  protected calculateBaseScore(tileCount: number, multiplier: number): number {
    return tileCount * 10 * multiplier;
  }

  /**
   * 查找中心棋子（用于确定特殊棋子生成位置）
   */
  protected findCenterTile(tiles: Tile[]): Tile {
    if (tiles.length === 0) {
      throw new Error('Cannot find center tile: empty tile array');
    }

    // 计算平均位置
    let sumRow = 0;
    let sumCol = 0;

    for (const tile of tiles) {
      sumRow += tile.row;
      sumCol += tile.col;
    }

    const avgRow = Math.round(sumRow / tiles.length);
    const avgCol = Math.round(sumCol / tiles.length);

    // 找到最接近平均位置的棋子
    let centerTile = tiles[0];
    let minDistance = Infinity;

    for (const tile of tiles) {
      const distance = Math.abs(tile.row - avgRow) + Math.abs(tile.col - avgCol);
      if (distance < minDistance) {
        minDistance = distance;
        centerTile = tile;
      }
    }

    return centerTile;
  }

  abstract execute(tiles: Tile[], centerTile: Tile): MatchResult;
  abstract canMatch(tiles: Tile[]): boolean;
}
