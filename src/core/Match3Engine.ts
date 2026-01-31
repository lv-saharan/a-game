// Match3Engine - 消除引擎核心
// 实现匹配检测、交换验证、重力下落等核心逻辑

import { Board } from './Board';
import { Tile } from './Tile';
import { NormalMatchStrategy } from './strategies/NormalMatchStrategy';
import { LTMatchStrategy } from './strategies/LTMatchStrategy';
import { FiveMatchStrategy } from './strategies/FiveMatchStrategy';
import type { IMatchStrategy, MatchResult } from './strategies/IMatchStrategy';
import { SpecialTileType, type Position } from './types/tile';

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
}
