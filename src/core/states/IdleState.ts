// IdleState - 等待输入状态
// 玩家可以在此状态下选择和交换棋子

import { BaseGameState, GameStateType, type IGameContext } from './IGameState';
import { GameEvents } from '../types/events';
import type { Tile } from '../Tile';

/**
 * IdleState 类
 * 游戏等待玩家输入的状态
 */
export class IdleState extends BaseGameState {
  readonly type = GameStateType.IDLE;

  /**
   * 当前选中的棋子
   */
  private selectedTile: Tile | null = null;

  /**
   * 进入状态 - 启用输入
   */
  enter(context: IGameContext): void {
    super.enter(context);
    context.setInputEnabled(true);
    this.selectedTile = null;

    // 发送状态改变事件
    context.eventManager.emit(GameEvents.STATE_CHANGED, {
      previousState: null,
      currentState: this.type
    });
  }

  /**
   * 退出状态 - 禁用输入
   */
  exit(context: IGameContext): void {
    super.exit(context);
    context.setInputEnabled(false);

    // 清除选中状态
    if (this.selectedTile) {
      this.selectedTile.deselect();
      this.selectedTile = null;
    }
  }

  /**
   * 处理棋子选择
   */
  public selectTile(context: IGameContext, tile: Tile): void {
    if (!context.isInputEnabled) return;

    // 如果没有选中棋子，选中当前棋子
    if (!this.selectedTile) {
      this.selectedTile = tile;
      tile.select();
      context.eventManager.emit(GameEvents.TILE_SELECTED, {
        tileId: tile.id,
        row: tile.row,
        col: tile.col,
        type: tile.type
      });
      return;
    }

    // 如果点击已选中的棋子，取消选中
    if (this.selectedTile.id === tile.id) {
      this.selectedTile.deselect();
      context.eventManager.emit(GameEvents.TILE_DESELECTED, {
        tileId: tile.id,
        row: tile.row,
        col: tile.col
      });
      this.selectedTile = null;
      return;
    }

    // 如果点击相邻棋子，尝试交换
    if (this.selectedTile.isAdjacentTo(tile)) {
      context.eventManager.emit(GameEvents.TILE_SWAPPED, {
        tile1: {
          tileId: this.selectedTile.id,
          row: this.selectedTile.row,
          col: this.selectedTile.col
        },
        tile2: {
          tileId: tile.id,
          row: tile.row,
          col: tile.col
        },
        isValid: true
      });

      // 清除选中状态
      const previousSelected = this.selectedTile;
      previousSelected.deselect();
      this.selectedTile = null;

      // 触发交换完成事件，通知状态机切换到 MatchingState
      context.eventManager.emit(GameEvents.SWAP_COMPLETE, {
        tile1: previousSelected,
        tile2: tile
      });
    } else {
      // 不相邻，切换到新选中的棋子
      this.selectedTile.deselect();
      this.selectedTile = tile;
      tile.select();
      context.eventManager.emit(GameEvents.TILE_SELECTED, {
        tileId: tile.id,
        row: tile.row,
        col: tile.col,
        type: tile.type
      });
    }
  }

  /**
   * 获取当前选中的棋子
   */
  public getSelectedTile(): Tile | null {
    return this.selectedTile;
  }

  /**
   * 清除选中状态
   */
  public clearSelection(context: IGameContext): void {
    if (this.selectedTile) {
      this.selectedTile.deselect();
      context.eventManager.emit(GameEvents.TILE_DESELECTED, {
        tileId: this.selectedTile.id,
        row: this.selectedTile.row,
        col: this.selectedTile.col
      });
      this.selectedTile = null;
    }
  }
}
