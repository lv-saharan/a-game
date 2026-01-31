// Match3Engine - 消除引擎核心
// 实现匹配检测、交换验证、重力下落等核心逻辑

import { Board } from './Board';
import { Tile } from './Tile';
import { NormalMatchStrategy } from './strategies/NormalMatchStrategy';
import { LTMatchStrategy } from './strategies/LTMatchStrategy';
import { FiveMatchStrategy } from './strategies/FiveMatchStrategy';
import type { IMatchStrategy, MatchResult } from './strategies/IMatchStrategy';
import { SpecialTileType, type Position, TileType } from './types/tile';

/**
 * 匹配检测配置
 */
export interface MatchEngineConfig {
  minMatchCount: number;  // 最小匹配数量（默认3）
  maxMatchCount: number;  // 最大匹配数量（默认5）
}

/**
 * 交换结果
 */
export interface SwapResult {
  success: boolean;
  matches: MatchResult[];
  score: number;
  specialTiles: Array<{ type: SpecialTileType; position: Position }>;
}

/**
 * Match3Engine 类
 * 消除游戏的核心引擎
 */
export class Match3Engine {
  private board: Board;
  private strategies: Map<number, IMatchStrategy>;
  private config: MatchEngineConfig;

  constructor(board: Board, config: Partial<MatchEngineConfig> = {}) {
    this.board = board;
    this.config = {
      minMatchCount: config.minMatchCount ?? 3,
      maxMatchCount: config.maxMatchCount ?? 5
    };

    // 初始化策略
    this.strategies = new Map();
    this.registerDefaultStrategies();
  }

  /**
   * 注册默认匹配策略
   */
  private registerDefaultStrategies(): void {
    this.strategies.set(3, new NormalMatchStrategy());
    this.strategies.set(4, new NormalMatchStrategy()); // 4连也使用普通策略，但分数更高
    this.strategies.set(4, new LTMatchStrategy());     // L/T型4连
    this.strategies.set(5, new FiveMatchStrategy());
  }

  /**
   * 注册自定义策略
   */
  public registerStrategy(matchCount: number, strategy: IMatchStrategy): void {
    this.strategies.set(matchCount, strategy);
  }

  /**
   * 查找所有匹配
   */
  public findMatches(): MatchResult[] {
    const matches: MatchResult[] = [];
    const matchedTileIds = new Set<string>();

    // 查找横向匹配
    const horizontalMatches = this.findHorizontalMatches();
    for (const match of horizontalMatches) {
      // 避免重复添加已匹配的棋子
      const newMatch = match.filter(tile => !matchedTileIds.has(tile.id));
      if (newMatch.length >= this.config.minMatchCount) {
        const result = this.processMatch(newMatch);
        if (result) {
          matches.push(result);
          newMatch.forEach(tile => matchedTileIds.add(tile.id));
        }
      }
    }

    // 查找纵向匹配
    const verticalMatches = this.findVerticalMatches();
    for (const match of verticalMatches) {
      // 避免重复添加已匹配的棋子
      const newMatch = match.filter(tile => !matchedTileIds.has(tile.id));
      if (newMatch.length >= this.config.minMatchCount) {
        const result = this.processMatch(newMatch);
        if (result) {
          matches.push(result);
          newMatch.forEach(tile => matchedTileIds.add(tile.id));
        }
      }
    }

    return matches;
  }

  /**
   * 查找横向匹配
   */
  private findHorizontalMatches(): Tile[][] {
    const matches: Tile[][] = [];
    const size = this.board.getSize();

    for (let row = 0; row < size.rows; row++) {
      let currentMatch: Tile[] = [];
      let currentType = '';

      for (let col = 0; col < size.cols; col++) {
        const tile = this.board.getTile(row, col);

        if (tile && !tile.isObstacle && tile.type === currentType) {
          currentMatch.push(tile);
        } else {
          // 保存当前匹配（如果长度>=3）
          if (currentMatch.length >= this.config.minMatchCount) {
            matches.push([...currentMatch]);
          }

          // 开始新匹配
          if (tile && !tile.isObstacle) {
            currentMatch = [tile];
            currentType = tile.type;
          } else {
            currentMatch = [];
            currentType = '';
          }
        }
      }

      // 检查行尾
      if (currentMatch.length >= this.config.minMatchCount) {
        matches.push([...currentMatch]);
      }
    }

    return matches;
  }

  /**
   * 查找纵向匹配
   */
  private findVerticalMatches(): Tile[][] {
    const matches: Tile[][] = [];
    const size = this.board.getSize();

    for (let col = 0; col < size.cols; col++) {
      let currentMatch: Tile[] = [];
      let currentType = '';

      for (let row = 0; row < size.rows; row++) {
        const tile = this.board.getTile(row, col);

        if (tile && !tile.isObstacle && tile.type === currentType) {
          currentMatch.push(tile);
        } else {
          // 保存当前匹配（如果长度>=3）
          if (currentMatch.length >= this.config.minMatchCount) {
            matches.push([...currentMatch]);
          }

          // 开始新匹配
          if (tile && !tile.isObstacle) {
            currentMatch = [tile];
            currentType = tile.type;
          } else {
            currentMatch = [];
            currentType = '';
          }
        }
      }

      // 检查列尾
      if (currentMatch.length >= this.config.minMatchCount) {
        matches.push([...currentMatch]);
      }
    }

    return matches;
  }

  /**
   * 处理匹配，生成匹配结果
   */
  private processMatch(tiles: Tile[]): MatchResult | null {
    if (tiles.length < this.config.minMatchCount) {
      return null;
    }

    // 获取中心棋子
    const centerTile = this.findCenterTile(tiles);

    // 根据匹配数量选择策略
    const strategy = this.strategies.get(tiles.length);

    if (strategy && strategy.canMatch(tiles)) {
      return strategy.execute(tiles, centerTile);
    }

    // 默认使用普通匹配策略
    const defaultStrategy = new NormalMatchStrategy();
    return defaultStrategy.execute(tiles, centerTile);
  }

  /**
   * 查找中心棋子
   */
  private findCenterTile(tiles: Tile[]): Tile {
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

  /**
   * 交换两个棋子并验证
   */
  public swapTiles(tile1: Tile, tile2: Tile): SwapResult {
    // 检查是否相邻
    if (!tile1.isAdjacentTo(tile2)) {
      return { success: false, matches: [], score: 0, specialTiles: [] };
    }

    // 检查是否锁定
    if (!tile1.canSwap() || !tile2.canSwap()) {
      return { success: false, matches: [], score: 0, specialTiles: [] };
    }

    // 执行交换
    this.board.swapTiles(tile1, tile2);

    // 查找匹配
    const matches = this.findMatches();

    if (matches.length === 0) {
      // 没有匹配，恢复交换
      this.board.swapTiles(tile1, tile2);
      return { success: false, matches: [], score: 0, specialTiles: [] };
    }

    // 计算总分和特殊棋子
    let totalScore = 0;
    const specialTiles: Array<{ type: SpecialTileType; position: Position }> = [];

    for (const match of matches) {
      totalScore += match.score;
      if (match.specialCreated && match.specialPosition) {
        specialTiles.push({
          type: match.specialCreated,
          position: match.specialPosition
        });
      }
    }

    return {
      success: true,
      matches,
      score: totalScore,
      specialTiles
    };
  }

  /**
   * 检查是否有可行的移动
   */
  public hasValidMoves(): boolean {
    const size = this.board.getSize();

    for (let row = 0; row < size.rows; row++) {
      for (let col = 0; col < size.cols; col++) {
        const tile = this.board.getTile(row, col);
        if (!tile || tile.isObstacle) continue;

        // 检查右侧交换
        const rightTile = this.board.getTile(row, col + 1);
        if (rightTile && !rightTile.isObstacle && this.wouldMatch(tile, rightTile)) {
          return true;
        }

        // 检查下方交换
        const bottomTile = this.board.getTile(row + 1, col);
        if (bottomTile && !bottomTile.isObstacle && this.wouldMatch(tile, bottomTile)) {
          return true;
        }
      }
    }

    return false;
  }

  /**
   * 检查交换两个棋子是否会形成匹配
   */
  private wouldMatch(tile1: Tile, tile2: Tile): boolean {
    // 临时交换
    this.board.swapTiles(tile1, tile2);

    // 检查匹配
    const matches = this.findMatches();

    // 恢复交换
    this.board.swapTiles(tile1, tile2);

    return matches.length > 0;
  }

  /**
   * 获取提示（找到一个可行的移动）
   */
  public getHint(): { tile1: Tile; tile2: Tile } | null {
    const size = this.board.getSize();

    for (let row = 0; row < size.rows; row++) {
      for (let col = 0; col < size.cols; col++) {
        const tile = this.board.getTile(row, col);
        if (!tile || tile.isObstacle) continue;

        // 检查右侧
        const rightTile = this.board.getTile(row, col + 1);
        if (rightTile && !rightTile.isObstacle && this.wouldMatch(tile, rightTile)) {
          return { tile1: tile, tile2: rightTile };
        }

        // 检查下方
        const bottomTile = this.board.getTile(row + 1, col);
        if (bottomTile && !bottomTile.isObstacle && this.wouldMatch(tile, bottomTile)) {
          return { tile1: tile, tile2: bottomTile };
        }
      }
    }

    return null;
  }

  /**
   * 消除匹配的棋子
   */
  public eliminateMatches(matches: MatchResult[]): void {
    for (const match of matches) {
      for (const tile of match.matchedTiles) {
        this.board.removeTile(tile.row, tile.col);
      }
    }
  }

  /**
   * 应用重力并填充空位
   */
  public applyGravityAndFill(): {
    falling: Array<{ tile: Tile; fromRow: number; toRow: number }>;
    newTiles: Tile[];
  } {
    const falling = this.board.applyGravity();
    const newTiles = this.board.fillEmptySpaces();

    return { falling, newTiles };
  }

  // ==================== 特殊道具效果处理方法 ====================

  /**
   * 火焰宝石效果：消除 3x3 范围内的所有 Tile
   * @param centerRow 中心行
   * @param centerCol 中心列
   * @returns 被消除的 Tile 列表
   */
  public applyBombEffect(centerRow: number, centerCol: number): Tile[] {
    const eliminatedTiles: Tile[] = [];
    const size = this.board.getSize();

    // 遍历 3x3 范围
    for (let row = centerRow - 1; row <= centerRow + 1; row++) {
      for (let col = centerCol - 1; col <= centerCol + 1; col++) {
        // 检查边界
        if (row >= 0 && row < size.rows && col >= 0 && col < size.cols) {
          const tile = this.board.getTile(row, col);
          if (tile && !tile.isObstacle) {
            eliminatedTiles.push(tile);
            this.board.removeTile(row, col);
          }
        }
      }
    }

    return eliminatedTiles;
  }

  /**
   * 闪电宝石效果：消除整行和整列的所有 Tile
   * @param row 目标行
   * @param col 目标列
   * @returns 被消除的 Tile 列表
   */
  public applyLightningEffect(row: number, col: number): Tile[] {
    const eliminatedTiles: Tile[] = [];
    const size = this.board.getSize();

    // 消除整行
    for (let c = 0; c < size.cols; c++) {
      const tile = this.board.getTile(row, c);
      if (tile && !tile.isObstacle) {
        eliminatedTiles.push(tile);
        this.board.removeTile(row, c);
      }
    }

    // 消除整列（避免重复添加中心点）
    for (let r = 0; r < size.rows; r++) {
      if (r !== row) { // 避免重复消除中心点
        const tile = this.board.getTile(r, col);
        if (tile && !tile.isObstacle) {
          eliminatedTiles.push(tile);
          this.board.removeTile(r, col);
        }
      }
    }

    return eliminatedTiles;
  }

  /**
   * 彩虹炸弹效果：消除所有指定颜色的 Tile
   * @param targetType 目标颜色类型
   * @returns 被消除的 Tile 列表
   */
  public applyRainbowEffect(targetType: TileType): Tile[] {
    const eliminatedTiles: Tile[] = [];
    const size = this.board.getSize();

    // 遍历整个棋盘，消除所有同色 Tile
    for (let row = 0; row < size.rows; row++) {
      for (let col = 0; col < size.cols; col++) {
        const tile = this.board.getTile(row, col);
        if (tile && !tile.isObstacle && tile.type === targetType) {
          eliminatedTiles.push(tile);
          this.board.removeTile(row, col);
        }
      }
    }

    return eliminatedTiles;
  }

  /**
   * 处理特殊道具激活
   * 根据特殊道具类型调用对应的效果方法
   * @param tile 被激活的特殊道具 Tile
   * @param targetTile 目标 Tile（用于彩虹炸弹选择颜色）
   * @returns 被消除的 Tile 列表和分数
   */
  public activateSpecialTile(
    tile: Tile,
    targetTile?: Tile
  ): { eliminatedTiles: Tile[]; score: number } {
    let eliminatedTiles: Tile[] = [];

    switch (tile.specialType) {
      case SpecialTileType.BOMB:
        eliminatedTiles = this.applyBombEffect(tile.row, tile.col);
        break;

      case SpecialTileType.LIGHTNING:
        eliminatedTiles = this.applyLightningEffect(tile.row, tile.col);
        break;

      case SpecialTileType.RAINBOW:
        if (targetTile) {
          eliminatedTiles = this.applyRainbowEffect(targetTile.type);
        } else {
          // 如果没有目标，随机选择一种颜色
          const availableTypes = this.getAvailableTileTypes();
          if (availableTypes.length > 0) {
            const randomType = availableTypes[Math.floor(Math.random() * availableTypes.length)];
            eliminatedTiles = this.applyRainbowEffect(randomType);
          }
        }
        break;

      default:
        break;
    }

    // 计算分数（特殊道具消除的分数倍率更高）
    const score = this.calculateSpecialEliminationScore(eliminatedTiles, tile.specialType);

    return { eliminatedTiles, score };
  }

  /**
   * 获取棋盘上所有可用的 Tile 类型
   */
  private getAvailableTileTypes(): TileType[] {
    const types = new Set<TileType>();
    const size = this.board.getSize();

    for (let row = 0; row < size.rows; row++) {
      for (let col = 0; col < size.cols; col++) {
        const tile = this.board.getTile(row, col);
        if (tile && !tile.isObstacle) {
          types.add(tile.type);
        }
      }
    }

    return Array.from(types);
  }

  /**
   * 计算特殊道具消除的分数
   * @param tiles 被消除的 Tile 列表
   * @param specialType 特殊道具类型
   * @returns 计算后的分数
   */
  private calculateSpecialEliminationScore(
    tiles: Tile[],
    specialType: SpecialTileType
  ): number {
    if (tiles.length === 0) return 0;

    // 基础分数：每个 Tile 10分
    const baseScore = tiles.length * 10;

    // 根据特殊道具类型应用倍率
    switch (specialType) {
      case SpecialTileType.BOMB:
        // 火焰宝石：1.5倍
        return Math.floor(baseScore * 1.5);

      case SpecialTileType.LIGHTNING:
        // 闪电宝石：2倍
        return Math.floor(baseScore * 2);

      case SpecialTileType.RAINBOW:
        // 彩虹炸弹：2.5倍
        return Math.floor(baseScore * 2.5);

      default:
        return baseScore;
    }
  }

  /**
   * 检查两个特殊道具是否可以合成
   * 某些特殊道具组合可以产生更强的效果
   * @param tile1 第一个特殊道具
   * @param tile2 第二个特殊道具
   * @returns 是否可以合成
   */
  public canCombineSpecialTiles(tile1: Tile, tile2: Tile): boolean {
    // 两个特殊道具才能合成
    if (!tile1.isSpecial || !tile2.isSpecial) {
      return false;
    }

    // 必须相邻
    if (!tile1.isAdjacentTo(tile2)) {
      return false;
    }

    // 定义可合成的组合
    const validCombinations = [
      [SpecialTileType.BOMB, SpecialTileType.BOMB],
      [SpecialTileType.BOMB, SpecialTileType.LIGHTNING],
      [SpecialTileType.LIGHTNING, SpecialTileType.LIGHTNING],
      [SpecialTileType.RAINBOW, SpecialTileType.BOMB],
      [SpecialTileType.RAINBOW, SpecialTileType.LIGHTNING],
      [SpecialTileType.RAINBOW, SpecialTileType.RAINBOW]
    ];

    return validCombinations.some(
      ([type1, type2]) =>
        (tile1.specialType === type1 && tile2.specialType === type2) ||
        (tile1.specialType === type2 && tile2.specialType === type1)
    );
  }

  /**
   * 合成两个特殊道具，产生更强的效果
   * @param tile1 第一个特殊道具
   * @param tile2 第二个特殊道具
   * @returns 合成后的效果描述
   */
  public combineSpecialTiles(
    tile1: Tile,
    tile2: Tile
  ): { eliminatedTiles: Tile[]; score: number; combinationType: string } | null {
    if (!this.canCombineSpecialTiles(tile1, tile2)) {
      return null;
    }

    const type1 = tile1.specialType;
    const type2 = tile2.specialType;
    let eliminatedTiles: Tile[] = [];
    let score = 0;
    let combinationType = '';

    // 双炸弹：5x5 大范围爆炸
    if (type1 === SpecialTileType.BOMB && type2 === SpecialTileType.BOMB) {
      eliminatedTiles = this.applyLargeBombEffect(tile1.row, tile1.col);
      score = eliminatedTiles.length * 15;
      combinationType = 'large_bomb';
    }
    // 炸弹+闪电：3x3 范围 + 十字消除
    else if (
      (type1 === SpecialTileType.BOMB && type2 === SpecialTileType.LIGHTNING) ||
      (type1 === SpecialTileType.LIGHTNING && type2 === SpecialTileType.BOMB)
    ) {
      eliminatedTiles = this.applyBombLightningEffect(tile1.row, tile1.col);
      score = eliminatedTiles.length * 20;
      combinationType = 'bomb_lightning';
    }
    // 双闪电：3行3列消除
    else if (type1 === SpecialTileType.LIGHTNING && type2 === SpecialTileType.LIGHTNING) {
      eliminatedTiles = this.applyDoubleLightningEffect(tile1.row, tile1.col);
      score = eliminatedTiles.length * 25;
      combinationType = 'double_lightning';
    }
    // 彩虹+炸弹：将所有同色棋子变为炸弹并引爆
    else if (
      (type1 === SpecialTileType.RAINBOW && type2 === SpecialTileType.BOMB) ||
      (type1 === SpecialTileType.BOMB && type2 === SpecialTileType.RAINBOW)
    ) {
      eliminatedTiles = this.applyRainbowBombEffect(tile1.row, tile1.col);
      score = eliminatedTiles.length * 30;
      combinationType = 'rainbow_bomb';
    }
    // 彩虹+闪电：将所有同色棋子变为闪电并引爆
    else if (
      (type1 === SpecialTileType.RAINBOW && type2 === SpecialTileType.LIGHTNING) ||
      (type1 === SpecialTileType.LIGHTNING && type2 === SpecialTileType.RAINBOW)
    ) {
      eliminatedTiles = this.applyRainbowLightningEffect(tile1.row, tile1.col);
      score = eliminatedTiles.length * 35;
      combinationType = 'rainbow_lightning';
    }
    // 双彩虹：清空整个棋盘
    else if (type1 === SpecialTileType.RAINBOW && type2 === SpecialTileType.RAINBOW) {
      eliminatedTiles = this.applyDoubleRainbowEffect();
      score = eliminatedTiles.length * 50;
      combinationType = 'double_rainbow';
    }

    return { eliminatedTiles, score, combinationType };
  }

  /**
   * 大范围炸弹效果（5x5）
   */
  private applyLargeBombEffect(centerRow: number, centerCol: number): Tile[] {
    const eliminatedTiles: Tile[] = [];
    const size = this.board.getSize();

    for (let row = centerRow - 2; row <= centerRow + 2; row++) {
      for (let col = centerCol - 2; col <= centerCol + 2; col++) {
        if (row >= 0 && row < size.rows && col >= 0 && col < size.cols) {
          const tile = this.board.getTile(row, col);
          if (tile && !tile.isObstacle) {
            eliminatedTiles.push(tile);
            this.board.removeTile(row, col);
          }
        }
      }
    }

    return eliminatedTiles;
  }

  /**
   * 炸弹+闪电组合效果：3x3范围 + 十字消除
   */
  private applyBombLightningEffect(centerRow: number, centerCol: number): Tile[] {
    const eliminatedTiles: Tile[] = [];
    const size = this.board.getSize();
    const eliminatedIds = new Set<string>();

    // 3x3 范围
    for (let row = centerRow - 1; row <= centerRow + 1; row++) {
      for (let col = centerCol - 1; col <= centerCol + 1; col++) {
        if (row >= 0 && row < size.rows && col >= 0 && col < size.cols) {
          const tile = this.board.getTile(row, col);
          if (tile && !tile.isObstacle && !eliminatedIds.has(tile.id)) {
            eliminatedTiles.push(tile);
            eliminatedIds.add(tile.id);
            this.board.removeTile(row, col);
          }
        }
      }
    }

    // 十字延伸（更远距离）
    const crossDirections = [
      { row: -2, col: 0 }, { row: 2, col: 0 }, { row: 0, col: -2 }, { row: 0, col: 2 },
      { row: -3, col: 0 }, { row: 3, col: 0 }, { row: 0, col: -3 }, { row: 0, col: 3 }
    ];

    for (const dir of crossDirections) {
      const row = centerRow + dir.row;
      const col = centerCol + dir.col;
      if (row >= 0 && row < size.rows && col >= 0 && col < size.cols) {
        const tile = this.board.getTile(row, col);
        if (tile && !tile.isObstacle && !eliminatedIds.has(tile.id)) {
          eliminatedTiles.push(tile);
          eliminatedIds.add(tile.id);
          this.board.removeTile(row, col);
        }
      }
    }

    return eliminatedTiles;
  }

  /**
   * 双闪电组合效果：3行3列消除
   */
  private applyDoubleLightningEffect(centerRow: number, centerCol: number): Tile[] {
    const eliminatedTiles: Tile[] = [];
    const size = this.board.getSize();
    const eliminatedIds = new Set<string>();

    // 中心行及上下行
    const rowsToClear = [centerRow - 1, centerRow, centerRow + 1].filter(
      r => r >= 0 && r < size.rows
    );

    // 中心列及左右列
    const colsToClear = [centerCol - 1, centerCol, centerCol + 1].filter(
      c => c >= 0 && c < size.cols
    );

    // 清除行
    for (const row of rowsToClear) {
      for (let col = 0; col < size.cols; col++) {
        const tile = this.board.getTile(row, col);
        if (tile && !tile.isObstacle && !eliminatedIds.has(tile.id)) {
          eliminatedTiles.push(tile);
          eliminatedIds.add(tile.id);
          this.board.removeTile(row, col);
        }
      }
    }

    // 清除列（避免重复）
    for (const col of colsToClear) {
      for (let row = 0; row < size.rows; row++) {
        if (!rowsToClear.includes(row)) { // 避免重复清除
          const tile = this.board.getTile(row, col);
          if (tile && !tile.isObstacle && !eliminatedIds.has(tile.id)) {
            eliminatedTiles.push(tile);
            eliminatedIds.add(tile.id);
            this.board.removeTile(row, col);
          }
        }
      }
    }

    return eliminatedTiles;
  }

  /**
   * 彩虹+炸弹组合效果：将所有同色棋子变为炸弹并引爆
   */
  private applyRainbowBombEffect(_centerRow: number, _centerCol: number): Tile[] {
    // 随机选择一种颜色
    const availableTypes = this.getAvailableTileTypes();
    if (availableTypes.length === 0) return [];

    const targetType = availableTypes[Math.floor(Math.random() * availableTypes.length)];
    const eliminatedTiles: Tile[] = [];
    const size = this.board.getSize();

    // 找到所有同色棋子，并引爆它们（3x3范围）
    for (let row = 0; row < size.rows; row++) {
      for (let col = 0; col < size.cols; col++) {
        const tile = this.board.getTile(row, col);
        if (tile && !tile.isObstacle && tile.type === targetType) {
          // 移除该棋子
          eliminatedTiles.push(tile);
          this.board.removeTile(row, col);

          // 引爆周围 3x3
          for (let r = row - 1; r <= row + 1; r++) {
            for (let c = col - 1; c <= col + 1; c++) {
              if (r >= 0 && r < size.rows && c >= 0 && c < size.cols) {
                const nearbyTile = this.board.getTile(r, c);
                if (nearbyTile && !nearbyTile.isObstacle) {
                  // 检查是否已添加
                  if (!eliminatedTiles.some(t => t.id === nearbyTile.id)) {
                    eliminatedTiles.push(nearbyTile);
                    this.board.removeTile(r, c);
                  }
                }
              }
            }
          }
        }
      }
    }

    return eliminatedTiles;
  }

  /**
   * 彩虹+闪电组合效果：将所有同色棋子变为闪电并引爆
   */
  private applyRainbowLightningEffect(_centerRow: number, _centerCol: number): Tile[] {
    // 随机选择一种颜色
    const availableTypes = this.getAvailableTileTypes();
    if (availableTypes.length === 0) return [];

    const targetType = availableTypes[Math.floor(Math.random() * availableTypes.length)];
    const eliminatedTiles: Tile[] = [];
    const size = this.board.getSize();
    const eliminatedIds = new Set<string>();

    // 找到所有同色棋子，并引爆它们（行列消除）
    for (let row = 0; row < size.rows; row++) {
      for (let col = 0; col < size.cols; col++) {
        const tile = this.board.getTile(row, col);
        if (tile && !tile.isObstacle && tile.type === targetType && !eliminatedIds.has(tile.id)) {
          // 移除该棋子
          eliminatedTiles.push(tile);
          eliminatedIds.add(tile.id);
          this.board.removeTile(row, col);

          // 消除该棋子所在行和列
          // 行
          for (let c = 0; c < size.cols; c++) {
            const rowTile = this.board.getTile(row, c);
            if (rowTile && !rowTile.isObstacle && !eliminatedIds.has(rowTile.id)) {
              eliminatedTiles.push(rowTile);
              eliminatedIds.add(rowTile.id);
              this.board.removeTile(row, c);
            }
          }

          // 列
          for (let r = 0; r < size.rows; r++) {
            if (r !== row) { // 避免重复
              const colTile = this.board.getTile(r, col);
              if (colTile && !colTile.isObstacle && !eliminatedIds.has(colTile.id)) {
                eliminatedTiles.push(colTile);
                eliminatedIds.add(colTile.id);
                this.board.removeTile(r, col);
              }
            }
          }
        }
      }
    }

    return eliminatedTiles;
  }

  /**
   * 双彩虹组合效果：清空整个棋盘
   */
  private applyDoubleRainbowEffect(): Tile[] {
    const eliminatedTiles: Tile[] = [];
    const size = this.board.getSize();

    for (let row = 0; row < size.rows; row++) {
      for (let col = 0; col < size.cols; col++) {
        const tile = this.board.getTile(row, col);
        if (tile && !tile.isObstacle) {
          eliminatedTiles.push(tile);
          this.board.removeTile(row, col);
        }
      }
    }

    return eliminatedTiles;
  }
}
