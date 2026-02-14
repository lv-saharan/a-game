// Board 类 - 棋盘管理
// 管理 8x8（或其他尺寸）的二维棋子数组

import { Tile } from './Tile';
import { TileFactory } from './factories/TileFactory';
import type { TileType, BoardSize, Position, ObstacleType } from './types/tile';

/**
 * 障碍物接口
 */
export interface Obstacle {
  id: string;
  type: ObstacleType;
  row: number;
  col: number;
  hp: number; // 当前HP
  maxHp: number; // 最大HP
  isDestroyed: boolean;
}

/**
 * Board 类
 * 管理游戏棋盘上的所有棋子
 */
export class Board {
  // 棋盘网格（二维数组）
  private grid: (Tile | null)[][];

  // 棋盘尺寸
  private size: BoardSize;

  // 棋子工厂
  private tileFactory: TileFactory;

  // 障碍物管理
  private obstacles: Map<string, Obstacle>; // key: "row,col"

  /**
   * 构造函数
   * @param rows - 行数（默认8）
   * @param cols - 列数（默认8）
   */
  constructor(rows: number = 8, cols: number = 8) {
    this.size = { rows, cols };
    this.grid = [];
    this.tileFactory = TileFactory.getInstance();
    this.obstacles = new Map();
    this.initializeGrid();
  }

  /**
   * 初始化空棋盘
   */
  private initializeGrid(): void {
    this.grid = Array(this.size.rows)
      .fill(null)
      .map(() => Array(this.size.cols).fill(null));
  }

  /**
   * 获取棋盘尺寸
   */
  public getSize(): BoardSize {
    return { ...this.size };
  }

  /**
   * 获取指定位置的棋子
   */
  public getTile(row: number, col: number): Tile | null {
    if (!this.isValidPosition(row, col)) {
      return null;
    }
    return this.grid[row][col];
  }

  /**
   * 设置指定位置的棋子
   */
  public setTile(row: number, col: number, tile: Tile | null): void {
    if (!this.isValidPosition(row, col)) {
      throw new Error(`Invalid position: (${row}, ${col})`);
    }

    if (tile) {
      tile.setPosition(row, col);
    }

    this.grid[row][col] = tile;
  }

  /**
   * 检查位置是否在棋盘范围内
   */
  public isValidPosition(row: number, col: number): boolean {
    return row >= 0 && row < this.size.rows && col >= 0 && col < this.size.cols;
  }

  /**
   * 交换两个棋子位置
   */
  public swapTiles(tile1: Tile, tile2: Tile): void {
    const pos1 = tile1.getPosition();
    const pos2 = tile2.getPosition();

    // 交换位置
    this.grid[pos1.row][pos1.col] = tile2;
    this.grid[pos2.row][pos2.col] = tile1;

    // 更新棋子坐标
    tile1.setPosition(pos2.row, pos2.col);
    tile2.setPosition(pos1.row, pos1.col);
  }

  /**
   * 移除棋子
   */
  public removeTile(row: number, col: number): Tile | null {
    const tile = this.getTile(row, col);
    if (tile) {
      tile.destroy();
      this.grid[row][col] = null;
    }
    return tile;
  }

  /**
   * 清空棋盘
   */
  public clear(): void {
    for (let row = 0; row < this.size.rows; row++) {
      for (let col = 0; col < this.size.cols; col++) {
        const tile = this.grid[row][col];
        if (tile) {
          tile.destroy();
        }
        this.grid[row][col] = null;
      }
    }
  }

  /**
   * 填充棋盘（随机生成棋子）
   * 注意：此方法可能产生初始匹配，建议使用 fillWithoutMatches() 进行游戏初始化
   */
  public fill(): void {
    for (let row = 0; row < this.size.rows; row++) {
      for (let col = 0; col < this.size.cols; col++) {
        if (!this.grid[row][col]) {
          this.grid[row][col] = this.tileFactory.createRandom(row, col);
        }
      }
    }
  }

  /**
   * 填充棋盘并确保没有初始匹配
   *
   * 标准算法（基于 Candy Crush 最佳实践）：
   * 逐个位置填充，每次放置前检查是否会形成匹配
   * 如果会形成匹配，尝试其他类型
   *
   * 这种方法比"填充后修复"更可靠，因为：
   * 1. 不会出现不可修复的匹配
   * 2. 不需要复杂的重试逻辑
   * 3. 保证100%无初始匹配（只要类型数>=3）
   */
  public fillWithoutMatches(): void {
    this.clear();
    const availableTypes = this.tileFactory.getAvailableTypes();

    // 逐个位置填充
    for (let row = 0; row < this.size.rows; row++) {
      for (let col = 0; col < this.size.cols; col++) {
        // 跳过障碍物位置
        if (this.hasObstacle(row, col)) continue;

        // 尝试所有类型，找到不会形成匹配的类型
        let placed = false;

        // 打乱类型顺序，增加随机性
        const shuffledTypes = this.shuffleArray([...availableTypes]);

        for (const type of shuffledTypes) {
          // 临时放置
          const tempTile = this.tileFactory.create(row, col, type);
          this.grid[row][col] = tempTile;

          // 检查是否会形成匹配（使用完整的匹配检测）
          const matchCheck = this.checkMatchAt(row, col);
          if (!matchCheck.hasMatch) {
            placed = true;
            break;
          }

          // 会形成匹配，移除临时放置
          this.grid[row][col] = null;
        }

        // 如果所有类型都会形成匹配（理论上不会发生，因为类型数>=3）
        // 使用最后尝试的类型
        if (!placed) {
          this.grid[row][col] = this.tileFactory.createRandom(row, col);
        }
      }
    }

    // 最终验证
    const finalMatches = this.findAllMatches();
    if (finalMatches.length > 0) {
      console.warn(
        `[Board] fillWithoutMatches: ${finalMatches.length} matches found after fill, regenerating...`
      );
      // 极少数情况下仍有匹配，递归重试
      this.fillWithoutMatches();
    }
  }

  /**
   * 打乱数组（Fisher-Yates 算法）
   */
  private shuffleArray<T>(array: T[]): T[] {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
  }

  /**
   * 查找所有匹配（用于后验证）
   */
  public findAllMatches(): Array<{
    positions: Array<{ row: number; col: number }>;
    type: string;
  }> {
    const matches: Array<{ positions: Array<{ row: number; col: number }>; type: string }> = [];
    const visited = new Set<string>();

    // 检查水平匹配
    for (let row = 0; row < this.size.rows; row++) {
      for (let col = 0; col < this.size.cols - 2; col++) {
        const tile = this.grid[row][col];
        if (!tile) continue;

        const key = `${row},${col}`;
        if (visited.has(key)) continue;

        const matchPositions: Array<{ row: number; col: number }> = [{ row, col }];
        let c = col + 1;

        while (c < this.size.cols) {
          const nextTile = this.grid[row][c];
          if (nextTile && nextTile.type === tile.type) {
            matchPositions.push({ row, col: c });
            c++;
          } else {
            break;
          }
        }

        if (matchPositions.length >= 3) {
          for (const pos of matchPositions) {
            visited.add(`${pos.row},${pos.col}`);
          }
          matches.push({ positions: matchPositions, type: tile.type });
        }
      }
    }

    // 检查垂直匹配
    for (let col = 0; col < this.size.cols; col++) {
      for (let row = 0; row < this.size.rows - 2; row++) {
        const tile = this.grid[row][col];
        if (!tile) continue;

        const key = `${row},${col}`;
        if (visited.has(key)) continue;

        const matchPositions: Array<{ row: number; col: number }> = [{ row, col }];
        let r = row + 1;

        while (r < this.size.rows) {
          const nextTile = this.grid[r][col];
          if (nextTile && nextTile.type === tile.type) {
            matchPositions.push({ row: r, col });
            r++;
          } else {
            break;
          }
        }

        if (matchPositions.length >= 3) {
          for (const pos of matchPositions) {
            visited.add(`${pos.row},${pos.col}`);
          }
          matches.push({ positions: matchPositions, type: tile.type });
        }
      }
    }

    return matches;
  }

  /**
   * 检查指定位置是否参与匹配（包括2x2检测）
   */
  private checkMatchAt(row: number, col: number): { hasMatch: boolean; matchLength: number } {
    const tile = this.grid[row][col];
    if (!tile) {
      return { hasMatch: false, matchLength: 0 };
    }

    // 检查水平方向
    let horizontalCount = 1;
    for (let c = col - 1; c >= 0 && this.grid[row][c]?.type === tile.type; c--) {
      horizontalCount++;
    }
    for (let c = col + 1; c < this.size.cols && this.grid[row][c]?.type === tile.type; c++) {
      horizontalCount++;
    }

    // 检查垂直方向
    let verticalCount = 1;
    for (let r = row - 1; r >= 0 && this.grid[r][col]?.type === tile.type; r--) {
      verticalCount++;
    }
    for (let r = row + 1; r < this.size.rows && this.grid[r][col]?.type === tile.type; r++) {
      verticalCount++;
    }

    // 检查2x2区域（LT匹配检测）
    const has2x2 = this.wouldForm2x2(row, col, tile.type);

    const hasMatch = horizontalCount >= 3 || verticalCount >= 3 || has2x2;
    const matchLength = Math.max(horizontalCount, verticalCount);

    return { hasMatch, matchLength };
  }

  /**
   * 检查放置棋子是否会形成2x2同色区域
   */
  private wouldForm2x2(row: number, col: number, type: string): boolean {
    // 检查以当前位置为左上角的2x2
    if (row < this.size.rows - 1 && col < this.size.cols - 1) {
      const right = this.grid[row][col + 1];
      const down = this.grid[row + 1][col];
      const diag = this.grid[row + 1][col + 1];
      if (right?.type === type && down?.type === type && diag?.type === type) {
        return true;
      }
    }

    // 检查以当前位置为右上角的2x2
    if (row < this.size.rows - 1 && col >= 1) {
      const left = this.grid[row][col - 1];
      const down = this.grid[row + 1][col];
      const diag = this.grid[row + 1][col - 1];
      if (left?.type === type && down?.type === type && diag?.type === type) {
        return true;
      }
    }

    // 检查以当前位置为左下角的2x2
    if (row >= 1 && col < this.size.cols - 1) {
      const right = this.grid[row][col + 1];
      const up = this.grid[row - 1][col];
      const diag = this.grid[row - 1][col + 1];
      if (right?.type === type && up?.type === type && diag?.type === type) {
        return true;
      }
    }

    // 检查以当前位置为右下角的2x2
    if (row >= 1 && col >= 1) {
      const left = this.grid[row][col - 1];
      const up = this.grid[row - 1][col];
      const diag = this.grid[row - 1][col - 1];
      if (left?.type === type && up?.type === type && diag?.type === type) {
        return true;
      }
    }

    return false;
  }

  /**
   * 应用重力 - 标准"收集-重放"算法
   *
   * 算法步骤（每列独立处理）：
   * 1. 从下往上扫描，收集所有非空、非障碍物棋子
   * 2. 清空该列所有非障碍物位置
   * 3. 从底部开始重新放置收集的棋子
   *
   * 障碍物处理：障碍物视为"墙"，棋子下落到障碍物上方停止
   *
   * @returns 发生下落的棋子列表（用于动画）
   */
  public applyGravity(): Array<{ tile: Tile; fromRow: number; toRow: number }> {
    const fallingTiles: Array<{ tile: Tile; fromRow: number; toRow: number }> = [];

    for (let col = 0; col < this.size.cols; col++) {
      // 步骤1：收集该列所有非空、非障碍物棋子
      const tiles: Array<{ tile: Tile; originalRow: number }> = [];
      const obstacleRows: number[] = [];

      for (let row = this.size.rows - 1; row >= 0; row--) {
        const tile = this.grid[row][col];
        if (tile) {
          if (tile.isObstacle) {
            obstacleRows.push(row);
          } else {
            tiles.push({ tile, originalRow: row });
          }
        }
      }

      // 步骤2：清空该列（保留障碍物）
      for (let row = 0; row < this.size.rows; row++) {
        const tile = this.grid[row][col];
        if (tile && !tile.isObstacle) {
          this.grid[row][col] = null;
        }
      }

      // 步骤3：从底部开始重新放置棋子
      // 考虑障碍物：棋子不能穿过障碍物
      let writeRow = this.size.rows - 1;
      let obstacleIndex = 0;

      for (const { tile, originalRow } of tiles) {
        // 检查是否会穿过障碍物
        while (obstacleIndex < obstacleRows.length && writeRow >= obstacleRows[obstacleIndex]) {
          // 跳过障碍物位置
          writeRow = obstacleRows[obstacleIndex] - 1;
          obstacleIndex++;
        }

        if (writeRow < 0) break; // 没有更多空间

        if (originalRow !== writeRow) {
          fallingTiles.push({ tile, fromRow: originalRow, toRow: writeRow });
          tile.markForFall?.();
        }

        this.grid[writeRow][col] = tile;
        tile.setPosition(writeRow, col);
        writeRow--;
      }
    }

    return fallingTiles;
  }

  /**
   * 填充新棋子到空位（顶部生成）
   * @returns 新生成的棋子列表
   */
  public fillEmptySpaces(): Tile[] {
    const newTiles: Tile[] = [];

    for (let col = 0; col < this.size.cols; col++) {
      for (let row = 0; row < this.size.rows; row++) {
        if (!this.grid[row][col]) {
          const tile = this.tileFactory.createRandom(row, col);
          this.grid[row][col] = tile;
          newTiles.push(tile);
        }
      }
    }

    return newTiles;
  }

  /**
   * 填充顶部空位（用于游戏过程中的重力填充）
   * 填充段内的所有空位（不只是顶部连续的）
   * 注意：在标准消消乐流程中，applyGravity 后空位应该只在段顶部
   * 但为确保健壮性，此方法会填充段内的所有空位
   * @returns 新生成的棋子列表
   */
  public fillTopEmptySpaces(): Tile[] {
    const newTiles: Tile[] = [];

    for (let col = 0; col < this.size.cols; col++) {
      // 使用与 applyGravity 相同的分段逻辑（考虑障碍物）
      const obstacleRows: number[] = [];
      for (let row = 0; row < this.size.rows; row++) {
        const tile = this.grid[row][col];
        if (tile?.isObstacle) {
          obstacleRows.push(row);
        }
      }

      const segments: Array<{ start: number; end: number }> = [];
      let currentStart = 0;
      for (const obstacleRow of obstacleRows) {
        if (obstacleRow > 0 && currentStart <= obstacleRow - 1) {
          segments.push({ start: currentStart, end: obstacleRow - 1 });
        }
        currentStart = obstacleRow + 1;
      }
      if (currentStart <= this.size.rows - 1) {
        segments.push({ start: currentStart, end: this.size.rows - 1 });
      }

      // 对每个段，填充段内的所有空位
      for (const segment of segments) {
        // 修复：填充段内的所有空位，不只是顶部连续的
        for (let row = segment.start; row <= segment.end; row++) {
          if (!this.grid[row][col]) {
            const tile = this.tileFactory.createRandom(row, col);
            this.grid[row][col] = tile;
            newTiles.push(tile);
          }
        }
      }
    }

    return newTiles;
  }

  /**
   * 获取所有棋子
   */
  public getAllTiles(): Tile[] {
    const tiles: Tile[] = [];
    for (let row = 0; row < this.size.rows; row++) {
      for (let col = 0; col < this.size.cols; col++) {
        const tile = this.grid[row][col];
        if (tile) {
          tiles.push(tile);
        }
      }
    }
    return tiles;
  }

  /**
   * 获取指定类型的所有棋子
   */
  public getTilesByType(type: TileType): Tile[] {
    return this.getAllTiles().filter((tile) => tile.type === type);
  }

  /**
   * 获取指定行中的所有棋子
   */
  public getRow(row: number): (Tile | null)[] {
    if (!this.isValidPosition(row, 0)) {
      return [];
    }
    return [...this.grid[row]];
  }

  /**
   * 获取指定列中的所有棋子
   */
  public getCol(col: number): (Tile | null)[] {
    if (!this.isValidPosition(0, col)) {
      return [];
    }
    return this.grid.map((row) => row[col]);
  }

  /**
   * 获取相邻棋子
   */
  public getAdjacentTiles(row: number, col: number): Tile[] {
    const adjacent: Tile[] = [];
    const directions = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1], // 上、下、左、右
    ];

    for (const [dRow, dCol] of directions) {
      const newRow = row + dRow;
      const newCol = col + dCol;
      const tile = this.getTile(newRow, newCol);
      if (tile) {
        adjacent.push(tile);
      }
    }

    return adjacent;
  }

  /**
   * 检查两个位置是否相邻
   */
  public isAdjacent(pos1: Position, pos2: Position): boolean {
    const rowDiff = Math.abs(pos1.row - pos2.row);
    const colDiff = Math.abs(pos1.col - pos2.col);
    return (rowDiff === 1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1);
  }

  /**
   * 克隆棋盘
   */
  public clone(): Board {
    const newBoard = new Board(this.size.rows, this.size.cols);
    for (let row = 0; row < this.size.rows; row++) {
      for (let col = 0; col < this.size.cols; col++) {
        const tile = this.grid[row][col];
        if (tile) {
          newBoard.setTile(row, col, tile.clone());
        }
      }
    }
    return newBoard;
  }

  /**
   * 打印棋盘（用于调试）
   */
  public print(): void {
    console.log('Board State:');
    for (let row = 0; row < this.size.rows; row++) {
      const rowStr = this.grid[row]
        .map((tile) => (tile ? tile.type[0].toUpperCase() : '.'))
        .join(' ');
      console.log(`Row ${row}: ${rowStr}`);
    }
  }

  /**
   * 获取空位数量
   */
  public getEmptyCount(): number {
    let count = 0;
    for (let row = 0; row < this.size.rows; row++) {
      for (let col = 0; col < this.size.cols; col++) {
        if (!this.grid[row][col]) {
          count++;
        }
      }
    }
    return count;
  }

  /**
   * 检查棋盘是否已满
   */
  public isFull(): boolean {
    return this.getEmptyCount() === 0;
  }

  /**
   * 检查棋盘是否为空
   */
  public isEmpty(): boolean {
    return this.getAllTiles().length === 0;
  }

  // ==================== 障碍物管理方法 ====================

  /**
   * 添加障碍物
   * @param row 行位置
   * @param col 列位置
   * @param type 障碍物类型
   * @param hp 初始HP
   * @returns 创建的障碍物对象
   */
  public addObstacle(row: number, col: number, type: ObstacleType, hp: number): Obstacle {
    if (!this.isValidPosition(row, col)) {
      throw new Error(`Invalid position: (${row}, ${col})`);
    }

    const key = `${row},${col}`;

    // 检查该位置是否已有障碍物
    if (this.obstacles.has(key)) {
      throw new Error(`Obstacle already exists at position (${row}, ${col})`);
    }

    const obstacle: Obstacle = {
      id: `obstacle_${row}_${col}_${Date.now()}`,
      type,
      row,
      col,
      hp,
      maxHp: hp,
      isDestroyed: false,
    };

    this.obstacles.set(key, obstacle);

    // 在该位置创建一个障碍物Tile（用于渲染）
    const textureKey = `obstacle_${type.toLowerCase()}`;
    const obstacleTile = this.tileFactory.createObstacle(row, col, type, textureKey);
    this.grid[row][col] = obstacleTile;

    return obstacle;
  }

  /**
   * 获取指定位置的障碍物
   * @param row 行位置
   * @param col 列位置
   * @returns 障碍物对象或null
   */
  public getObstacle(row: number, col: number): Obstacle | null {
    if (!this.isValidPosition(row, col)) {
      return null;
    }

    const key = `${row},${col}`;
    return this.obstacles.get(key) || null;
  }

  /**
   * 检查指定位置是否有障碍物
   * @param row 行位置
   * @param col 列位置
   * @returns 是否有障碍物
   */
  public hasObstacle(row: number, col: number): boolean {
    return this.getObstacle(row, col) !== null;
  }

  /**
   * 获取所有障碍物
   * @returns 障碍物数组
   */
  public getAllObstacles(): Obstacle[] {
    return Array.from(this.obstacles.values());
  }

  /**
   * 对障碍物造成伤害（减少HP）
   * @param row 行位置
   * @param col 列位置
   * @param damage 伤害值（默认1）
   * @returns 伤害后的障碍物状态：{ obstacle, destroyed, remainingHp }
   */
  public damageObstacle(
    row: number,
    col: number,
    damage: number = 1
  ): { obstacle: Obstacle | null; destroyed: boolean; remainingHp: number } {
    const obstacle = this.getObstacle(row, col);

    if (!obstacle || obstacle.isDestroyed) {
      return { obstacle: null, destroyed: false, remainingHp: 0 };
    }

    obstacle.hp -= damage;

    if (obstacle.hp <= 0) {
      obstacle.hp = 0;
      obstacle.isDestroyed = true;
      this.removeObstacle(row, col);
      return { obstacle, destroyed: true, remainingHp: 0 };
    }

    return { obstacle, destroyed: false, remainingHp: obstacle.hp };
  }

  /**
   * 移除障碍物
   * @param row 行位置
   * @param col 列位置
   * @returns 被移除的障碍物或null
   */
  public removeObstacle(row: number, col: number): Obstacle | null {
    if (!this.isValidPosition(row, col)) {
      return null;
    }

    const key = `${row},${col}`;
    const obstacle = this.obstacles.get(key);

    if (obstacle) {
      this.obstacles.delete(key);
      // 同时移除对应的Tile
      if (this.grid[row][col]?.isObstacle) {
        this.grid[row][col] = null;
      }
      return obstacle;
    }

    return null;
  }

  /**
   * 清除所有障碍物
   */
  public clearObstacles(): void {
    // 移除所有障碍物Tile
    for (const obstacle of this.obstacles.values()) {
      if (this.grid[obstacle.row][obstacle.col]?.isObstacle) {
        this.grid[obstacle.row][obstacle.col] = null;
      }
    }
    this.obstacles.clear();
  }

  /**
   * 获取指定类型的所有障碍物
   * @param type 障碍物类型
   * @returns 障碍物数组
   */
  public getObstaclesByType(type: ObstacleType): Obstacle[] {
    return this.getAllObstacles().filter((obs) => obs.type === type);
  }

  /**
   * 检查是否还有未清除的障碍物
   * @returns 是否有存活的障碍物
   */
  public hasActiveObstacles(): boolean {
    for (const obstacle of this.obstacles.values()) {
      if (!obstacle.isDestroyed) {
        return true;
      }
    }
    return false;
  }

  /**
   * 获取障碍物数量
   * @returns 障碍物总数
   */
  public getObstacleCount(): number {
    return this.obstacles.size;
  }

  /**
   * 批量添加障碍物（从配置）
   * @param configs 障碍物配置数组
   * @returns 创建的障碍物数组
   */
  public addObstaclesFromConfig(
    configs: Array<{ row: number; col: number; type: ObstacleType; hp: number }>
  ): Obstacle[] {
    const created: Obstacle[] = [];

    for (const config of configs) {
      try {
        const obstacle = this.addObstacle(config.row, config.col, config.type, config.hp);
        created.push(obstacle);
      } catch (error) {
        console.warn(`Failed to add obstacle at (${config.row}, ${config.col}):`, error);
      }
    }

    return created;
  }

  /**
   * 检查指定位置是否可以放置棋子（无障碍物）
   * @param row 行位置
   * @param col 列位置
   * @returns 是否可以放置
   */
  public canPlaceTile(row: number, col: number): boolean {
    return this.isValidPosition(row, col) && !this.hasObstacle(row, col);
  }

  /**
   * 获取指定障碍物的破坏进度（百分比）
   * @param row 行位置
   * @param col 列位置
   * @returns 破坏进度（0-100），如果没有障碍物返回null
   */
  public getObstacleDamageProgress(row: number, col: number): number | null {
    const obstacle = this.getObstacle(row, col);
    if (!obstacle) return null;

    const damagePercent = ((obstacle.maxHp - obstacle.hp) / obstacle.maxHp) * 100;
    return Math.round(damagePercent);
  }
}
