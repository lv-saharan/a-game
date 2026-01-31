// CommandHistory 单元测试

import { describe, it, expect, beforeEach } from 'vitest';
import { CommandHistory } from './CommandHistory';
import { SwapTileCommand } from './SwapTileCommand';
import { Board } from '../Board';
import { Tile } from '../Tile';
import { TileType } from '../types/tile';

describe('CommandHistory', () => {
  let history: CommandHistory;
  let board: Board;

  beforeEach(() => {
    history = new CommandHistory({ maxSize: 10 });
    board = new Board(8, 8);
  });

  describe('基本操作', () => {
    it('应该正确初始化', () => {
      expect(history.getUndoStackSize()).toBe(0);
      expect(history.getRedoStackSize()).toBe(0);
      expect(history.canUndo()).toBe(false);
      expect(history.canRedo()).toBe(false);
    });

    it('应该能执行命令', () => {
      const tile1 = new Tile('t1', 0, 0, TileType.RED, 'gem_red');
      const tile2 = new Tile('t2', 0, 1, TileType.BLUE, 'gem_blue');
      board.setTile(0, 0, tile1);
      board.setTile(0, 1, tile2);

      const command = new SwapTileCommand(board, tile1, tile2);
      const result = history.execute(command);

      expect(result.success).toBe(true);
      expect(history.getUndoStackSize()).toBe(1);
    });

    it('执行命令后应该可以撤销', () => {
      const tile1 = new Tile('t1', 0, 0, TileType.RED, 'gem_red');
      const tile2 = new Tile('t2', 0, 1, TileType.BLUE, 'gem_blue');
      board.setTile(0, 0, tile1);
      board.setTile(0, 1, tile2);

      const command = new SwapTileCommand(board, tile1, tile2);
      history.execute(command);

      expect(history.canUndo()).toBe(true);
    });
  });

  describe('撤销功能', () => {
    it('应该能撤销命令', () => {
      const tile1 = new Tile('t1', 0, 0, TileType.RED, 'gem_red');
      const tile2 = new Tile('t2', 0, 1, TileType.BLUE, 'gem_blue');
      board.setTile(0, 0, tile1);
      board.setTile(0, 1, tile2);

      const command = new SwapTileCommand(board, tile1, tile2);
      history.execute(command);

      const result = history.undo();

      expect(result.success).toBe(true);
      expect(history.getUndoStackSize()).toBe(0);
      expect(history.getRedoStackSize()).toBe(1);
    });

    it('撤销后应该可以重做', () => {
      const tile1 = new Tile('t1', 0, 0, TileType.RED, 'gem_red');
      const tile2 = new Tile('t2', 0, 1, TileType.BLUE, 'gem_blue');
      board.setTile(0, 0, tile1);
      board.setTile(0, 1, tile2);

      const command = new SwapTileCommand(board, tile1, tile2);
      history.execute(command);
      history.undo();

      expect(history.canRedo()).toBe(true);
    });

    it('没有命令时不应该能撤销', () => {
      const result = history.undo();

      expect(result.success).toBe(false);
    });
  });

  describe('重做功能', () => {
    it('应该能重做命令', () => {
      const tile1 = new Tile('t1', 0, 0, TileType.RED, 'gem_red');
      const tile2 = new Tile('t2', 0, 1, TileType.BLUE, 'gem_blue');
      board.setTile(0, 0, tile1);
      board.setTile(0, 1, tile2);

      const command = new SwapTileCommand(board, tile1, tile2);
      history.execute(command);
      history.undo();

      const result = history.redo();

      expect(result.success).toBe(true);
      expect(history.getUndoStackSize()).toBe(1);
      expect(history.getRedoStackSize()).toBe(0);
    });

    it('没有撤销命令时不应该能重做', () => {
      const result = history.redo();

      expect(result.success).toBe(false);
    });
  });

  describe('新命令清除重做栈', () => {
    it('执行新命令后应该清空重做栈', () => {
      const tile1 = new Tile('t1', 0, 0, TileType.RED, 'gem_red');
      const tile2 = new Tile('t2', 0, 1, TileType.BLUE, 'gem_blue');
      const tile3 = new Tile('t3', 1, 0, TileType.GREEN, 'gem_green');
      const tile4 = new Tile('t4', 1, 1, TileType.YELLOW, 'gem_yellow');
      
      board.setTile(0, 0, tile1);
      board.setTile(0, 1, tile2);
      board.setTile(1, 0, tile3);
      board.setTile(1, 1, tile4);

      const command1 = new SwapTileCommand(board, tile1, tile2);
      history.execute(command1);
      history.undo();

      expect(history.getRedoStackSize()).toBe(1);

      const command2 = new SwapTileCommand(board, tile3, tile4);
      history.execute(command2);

      expect(history.getRedoStackSize()).toBe(0);
    });
  });

  describe('栈大小限制', () => {
    it('应该遵守最大栈大小限制', () => {
      const smallHistory = new CommandHistory({ maxSize: 3 });

      for (let i = 0; i < 5; i++) {
        const tile1 = new Tile(`t${i}a`, i, 0, TileType.RED, 'gem_red');
        const tile2 = new Tile(`t${i}b`, i, 1, TileType.BLUE, 'gem_blue');
        board.setTile(i, 0, tile1);
        board.setTile(i, 1, tile2);

        const command = new SwapTileCommand(board, tile1, tile2);
        smallHistory.execute(command);
      }

      expect(smallHistory.getUndoStackSize()).toBe(3);
    });
  });

  describe('清空功能', () => {
    it('应该能清空所有历史', () => {
      const tile1 = new Tile('t1', 0, 0, TileType.RED, 'gem_red');
      const tile2 = new Tile('t2', 0, 1, TileType.BLUE, 'gem_blue');
      board.setTile(0, 0, tile1);
      board.setTile(0, 1, tile2);

      const command = new SwapTileCommand(board, tile1, tile2);
      history.execute(command);
      history.undo();

      history.clear();

      expect(history.getUndoStackSize()).toBe(0);
      expect(history.getRedoStackSize()).toBe(0);
    });
  });

  describe('命令描述', () => {
    it('应该能获取撤销栈描述', () => {
      const tile1 = new Tile('t1', 0, 0, TileType.RED, 'gem_red');
      const tile2 = new Tile('t2', 0, 1, TileType.BLUE, 'gem_blue');
      board.setTile(0, 0, tile1);
      board.setTile(0, 1, tile2);

      const command = new SwapTileCommand(board, tile1, tile2);
      history.execute(command);

      const descriptions = history.getUndoDescriptions();
      expect(descriptions.length).toBe(1);
      expect(descriptions[0]).toContain('Swap');
    });
  });
});
