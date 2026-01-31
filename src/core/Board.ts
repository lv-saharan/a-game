// Board 类 - 棋盘管理
// 管理 8x8（或其他尺寸）的二维棋子数组

import { Tile } from './Tile';
import { TileFactory } from './factories/TileFactory';
import type { TileType, BoardSize, Position } from './types/tile';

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

  /**
   * 构造函数
   * @param rows - 行数（默认8）
   * @param cols - 列数（默认8）
   */
  constructor(rows: number = 8, cols: number = 8) {
    this.size = { rows, cols };
    this.grid = [];
    this.tileFactory = TileFactory.getInstance();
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
   * 应用重力（上方棋子下落）
   * @returns 发生下落的棋子列表（用于动画）
   */
  public applyGravity(): Array<{ tile: Tile; fromRow: number; toRow: number }> {
    const fallingTiles: Array<{ tile: Tile; fromRow: number; toRow: number }> = [];

    for (let col = 0; col < this.size.cols; col++) {
      let emptyRow = this.size.rows - 1;

      // 从底部向上扫描
      for (let row = this.size.rows - 1; row >= 0; row--) {
        const tile = this.grid[row][col];

        if (tile && !tile.isObstacle) {
          if (row !== emptyRow) {
            // 记录下落
            fallingTiles.push({
              tile,
              fromRow: row,
              toRow: emptyRow
            });

            // 移动棋子
            this.grid[emptyRow][col] = tile;
            this.grid[row][col] = null;
            tile.setPosition(emptyRow, col);
            tile.markForFall();
          }
          emptyRow--;
        } else if (tile?.isObstacle) {
          // 障碍物不移动，直接跳过
          emptyRow = row - 1;
        }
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
    return this.getAllTiles().filter(tile => tile.type === type);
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
    return this.grid.map(row => row[col]);
  }

  /**
   * 获取相邻棋子
   */
  public getAdjacentTiles(row: number, col: number): Tile[] {
    const adjacent: Tile[] = [];
    const directions = [
      [-1, 0], [1, 0], [0, -1], [0, 1] // 上、下、左、右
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
        .map(tile => tile ? tile.type[0].toUpperCase() : '.')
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
}
