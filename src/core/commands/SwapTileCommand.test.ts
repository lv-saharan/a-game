// SwapTileCommand 单元测试

import { describe, it, expect, beforeEach } from 'vitest';
import { SwapTileCommand } from './SwapTileCommand';
import { Board } from '../Board';
import { Tile } from '../Tile';
import { TileType } from '../types/tile';

describe('SwapTileCommand', () => {
  let board: Board;

  beforeEach(() => {
    board = new Board(8, 8);
  });

  describe('基本交换', () => {
    it('应该能执行交换', () => {
      const tile1 = new Tile('t1', 0, 0, TileType.RED, 'gem_red');
      const tile2 = new Tile('t2', 0, 1, TileType.BLUE, 'gem_blue');
      board.setTile(0, 0, tile1);
      board.setTile(0, 1, tile2);

      const command = new SwapTileCommand(board, tile1, tile2);
      const result = command.execute();

      expect(result.success).toBe(true);
      expect(board.getTile(0, 0)).toBe(tile2);
      expect(board.getTile(0, 1)).toBe(tile1);
    });

    it('应该能撤销交换', () => {
      const tile1 = new Tile('t1', 0, 0, TileType.RED, 'gem_red');
      const tile2 = new Tile('t2', 0, 1, TileType.BLUE, 'gem_blue');
      board.setTile(0, 0, tile1);
      board.setTile(0, 1, tile2);

      const command = new SwapTileCommand(board, tile1, tile2);
      command.execute();

      const result = command.undo();

      expect(result.success).toBe(true);
      expect(board.getTile(0, 0)).toBe(tile1);
      expect(board.getTile(0, 1)).toBe(tile2);
    });

    it('执行后应该标记为已执行', () => {
      const tile1 = new Tile('t1', 0, 0, TileType.RED, 'gem_red');
      const tile2 = new Tile('t2', 0, 1, TileType.BLUE, 'gem_blue');
      board.setTile(0, 0, tile1);
      board.setTile(0, 1, tile2);

      const command = new SwapTileCommand(board, tile1, tile2);
      command.execute();

      expect(command.canExecute()).toBe(false);
      expect(command.canUndo()).toBe(true);
    });

    it('撤销后应该标记为未执行', () => {
      const tile1 = new Tile('t1', 0, 0, TileType.RED, 'gem_red');
      const tile2 = new Tile('t2', 0, 1, TileType.BLUE, 'gem_blue');
      board.setTile(0, 0, tile1);
      board.setTile(0, 1, tile2);

      const command = new SwapTileCommand(board, tile1, tile2);
      command.execute();
      command.undo();

      expect(command.canExecute()).toBe(true);
      expect(command.canUndo()).toBe(false);
    });
  });

  describe('边界检查', () => {
    it('不应该交换不相邻的棋子', () => {
      const tile1 = new Tile('t1', 0, 0, TileType.RED, 'gem_red');
      const tile2 = new Tile('t2', 2, 2, TileType.BLUE, 'gem_blue');
      board.setTile(0, 0, tile1);
      board.setTile(2, 2, tile2);

      const command = new SwapTileCommand(board, tile1, tile2);
      const result = command.execute();

      expect(result.success).toBe(false);
    });

    it('不应该交换已锁定的棋子', () => {
      const tile1 = new Tile('t1', 0, 0, TileType.RED, 'gem_red');
      const tile2 = new Tile('t2', 0, 1, TileType.BLUE, 'gem_blue');
      tile1.lock();
      board.setTile(0, 0, tile1);
      board.setTile(0, 1, tile2);

      const command = new SwapTileCommand(board, tile1, tile2);
      const result = command.execute();

      expect(result.success).toBe(false);
    });

    it('不应该重复执行', () => {
      const tile1 = new Tile('t1', 0, 0, TileType.RED, 'gem_red');
      const tile2 = new Tile('t2', 0, 1, TileType.BLUE, 'gem_blue');
      board.setTile(0, 0, tile1);
      board.setTile(0, 1, tile2);

      const command = new SwapTileCommand(board, tile1, tile2);
      command.execute();
      const result = command.execute();

      expect(result.success).toBe(false);
    });

    it('不应该在未执行时撤销', () => {
      const tile1 = new Tile('t1', 0, 0, TileType.RED, 'gem_red');
      const tile2 = new Tile('t2', 0, 1, TileType.BLUE, 'gem_blue');
      board.setTile(0, 0, tile1);
      board.setTile(0, 1, tile2);

      const command = new SwapTileCommand(board, tile1, tile2);
      const result = command.undo();

      expect(result.success).toBe(false);
    });
  });

  describe('获取信息', () => {
    it('应该能获取棋子', () => {
      const tile1 = new Tile('t1', 0, 0, TileType.RED, 'gem_red');
      const tile2 = new Tile('t2', 0, 1, TileType.BLUE, 'gem_blue');
      board.setTile(0, 0, tile1);
      board.setTile(0, 1, tile2);

      const command = new SwapTileCommand(board, tile1, tile2);
      const tiles = command.getTiles();

      expect(tiles.tile1).toBe(tile1);
      expect(tiles.tile2).toBe(tile2);
    });

    it('应该能获取原始位置', () => {
      const tile1 = new Tile('t1', 0, 0, TileType.RED, 'gem_red');
      const tile2 = new Tile('t2', 0, 1, TileType.BLUE, 'gem_blue');
      board.setTile(0, 0, tile1);
      board.setTile(0, 1, tile2);

      const command = new SwapTileCommand(board, tile1, tile2);
      command.execute();

      const positions = command.getOriginalPositions();

      expect(positions.tile1.row).toBe(0);
      expect(positions.tile1.col).toBe(0);
      expect(positions.tile2.row).toBe(0);
      expect(positions.tile2.col).toBe(1);
    });

    it('应该能获取描述', () => {
      const tile1 = new Tile('t1', 0, 0, TileType.RED, 'gem_red');
      const tile2 = new Tile('t2', 0, 1, TileType.BLUE, 'gem_blue');
      board.setTile(0, 0, tile1);
      board.setTile(0, 1, tile2);

      const command = new SwapTileCommand(board, tile1, tile2);
      const description = command.getDescription();

      expect(description).toContain('Swap');
      expect(description).toContain('0');
      expect(description).toContain('1');
    });
  });
});
