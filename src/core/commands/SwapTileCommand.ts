// SwapTileCommand - 交换棋子命令
// 实现两个棋子的交换和撤销功能

import { BaseCommand, type CommandResult } from './ICommand';
import type { Board } from '../Board';
import type { Tile } from '../Tile';

/**
 * SwapTileCommand 类
 * 交换两个相邻棋子的命令
 */
export class SwapTileCommand extends BaseCommand {
  readonly name = 'SwapTile';

  private tile1: Tile;
  private tile2: Tile;

  // 保存交换前的位置
  private tile1OriginalRow: number = 0;
  private tile1OriginalCol: number = 0;
  private tile2OriginalRow: number = 0;
  private tile2OriginalCol: number = 0;

  /**
   * 构造函数
   * @param board - 棋盘
   * @param tile1 - 第一个棋子
   * @param tile2 - 第二个棋子
   */
  constructor(board: Board, tile1: Tile, tile2: Tile) {
    super(board);
    this.tile1 = tile1;
    this.tile2 = tile2;
  }

  /**
   * 执行交换
   */
  execute(): CommandResult {
    if (!this.canExecute()) {
      return {
        success: false,
        message: 'Command already executed'
      };
    }

    // 检查是否相邻
    if (!this.tile1.isAdjacentTo(this.tile2)) {
      return {
        success: false,
        message: 'Tiles are not adjacent'
      };
    }

    // 检查棋子是否可以交换
    if (!this.tile1.canSwap() || !this.tile2.canSwap()) {
      return {
        success: false,
        message: 'One or both tiles are locked'
      };
    }

    // 保存原始位置
    this.tile1OriginalRow = this.tile1.row;
    this.tile1OriginalCol = this.tile1.col;
    this.tile2OriginalRow = this.tile2.row;
    this.tile2OriginalCol = this.tile2.col;

    // 执行交换
    this.board.swapTiles(this.tile1, this.tile2);

    // 标记为已执行
    this.markExecuted();

    return {
      success: true,
      message: `Swapped tiles at (${this.tile1OriginalRow}, ${this.tile1OriginalCol}) and (${this.tile2OriginalRow}, ${this.tile2OriginalCol})`
    };
  }

  /**
   * 撤销交换
   */
  undo(): CommandResult {
    if (!this.canUndo()) {
      return {
        success: false,
        message: 'Command not executed yet'
      };
    }

    // 再次交换恢复原状
    this.board.swapTiles(this.tile1, this.tile2);

    // 标记为未执行
    this.markUndone();

    return {
      success: true,
      message: `Undone swap of tiles at (${this.tile1OriginalRow}, ${this.tile1OriginalCol}) and (${this.tile2OriginalRow}, ${this.tile2OriginalCol})`
    };
  }

  /**
   * 获取命令描述
   */
  getDescription(): string {
    return `Swap tiles at (${this.tile1.row}, ${this.tile1.col}) and (${this.tile2.row}, ${this.tile2.col})`;
  }

  /**
   * 获取交换的棋子
   */
  getTiles(): { tile1: Tile; tile2: Tile } {
    return { tile1: this.tile1, tile2: this.tile2 };
  }

  /**
   * 获取原始位置
   */
  getOriginalPositions(): {
    tile1: { row: number; col: number };
    tile2: { row: number; col: number };
  } {
    return {
      tile1: { row: this.tile1OriginalRow, col: this.tile1OriginalCol },
      tile2: { row: this.tile2OriginalRow, col: this.tile2OriginalCol }
    };
  }
}
