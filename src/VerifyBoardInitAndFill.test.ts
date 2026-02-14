// VerifyBoardInitAndFill.test.ts - 验证棋盘初始化无匹配和填充无空位
// 测试修复的两个问题：
// 1. 初始化时不会存在可以直接消除的小球
// 2. 下落后不会出现空白位置

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { Board } from './core/Board';
import { Match3Engine } from './core/Match3Engine';
import { TileFactory } from './core/factories/TileFactory';

describe('棋盘初始化和填充验证', () => {
  let board: Board;
  let engine: Match3Engine;

  beforeEach(() => {
    // 重置 TileFactory 单例，确保每次测试都是干净的状态
    TileFactory.reset();
    board = new Board(8, 8);
    engine = new Match3Engine(board);
  });

  afterEach(() => {
    TileFactory.reset();
  });

  describe('问题1修复：初始化无匹配', () => {
    it('fillWithoutMatches 应该创建没有初始匹配的棋盘', () => {
      // 使用无匹配填充
      board.fillWithoutMatches();

      // 检查是否有匹配
      const matches = engine.findMatches();

      console.log(`初始匹配数: ${matches.length}`);

      // 应该没有初始匹配
      expect(matches.length).toBe(0);
    });

    it('多次初始化都应该没有初始匹配', () => {
      // 测试多次初始化
      for (let i = 0; i < 10; i++) {
        // 重置单例
        TileFactory.reset();
        board = new Board(8, 8);
        engine = new Match3Engine(board);
        board.fillWithoutMatches();

        const matches = engine.findMatches();

        // 如果有匹配，打印详细信息
        if (matches.length > 0) {
          console.log(`迭代 ${i} 发现 ${matches.length} 个匹配`);
          // 打印棋盘
          const size = board.getSize();
          for (let row = 0; row < size.rows; row++) {
            let rowStr = '';
            for (let col = 0; col < size.cols; col++) {
              const tile = board.getTile(row, col);
              rowStr += tile ? tile.type[0].toUpperCase() + ' ' : '. ';
            }
            console.log(`Row ${row}: ${rowStr}`);
          }
        }

        expect(matches.length).toBe(0);
      }
    });

    it('fillWithoutMatches 应该填满整个棋盘', () => {
      board.fillWithoutMatches();

      // 检查棋盘是否填满
      let filledCount = 0;
      const size = board.getSize();
      for (let row = 0; row < size.rows; row++) {
        for (let col = 0; col < size.cols; col++) {
          if (board.getTile(row, col)) {
            filledCount++;
          }
        }
      }

      const totalCells = size.rows * size.cols;
      console.log(`填充单元格数: ${filledCount}/${totalCells}`);

      expect(filledCount).toBe(totalCells);
    });
  });

  describe('问题2修复：填充无空位', () => {
    it('fillTopEmptySpaces 后棋盘应该没有空位', () => {
      // 先填充初始棋盘
      board.fillWithoutMatches();

      // 模拟消除一些棋子
      const size = board.getSize();
      for (let col = 0; col < 3; col++) {
        board.setTile(0, col, null);
        board.setTile(1, col, null);
      }

      console.log('消除前3列顶部2行后:');

      // 应用重力
      board.applyGravity();

      // 填充空位
      board.fillTopEmptySpaces();

      // 检查是否有空位
      let emptyCount = 0;
      for (let row = 0; row < size.rows; row++) {
        for (let col = 0; col < size.cols; col++) {
          if (!board.getTile(row, col)) {
            emptyCount++;
          }
        }
      }

      console.log(`空位数量: ${emptyCount}`);
      expect(emptyCount).toBe(0);
    });

    it('fillEmptySpaces 应该填满所有空位', () => {
      board.fillWithoutMatches();

      // 清空一些位置
      const size = board.getSize();
      for (let row = 0; row < size.rows; row++) {
        for (let col = 0; col < size.cols; col++) {
          if ((row + col) % 2 === 0) {
            board.setTile(row, col, null);
          }
        }
      }

      console.log('清空约一半棋子后:');

      // 使用 fillEmptySpaces 填充
      board.fillEmptySpaces();

      // 检查是否有空位
      let emptyCount = 0;
      for (let row = 0; row < size.rows; row++) {
        for (let col = 0; col < size.cols; col++) {
          if (!board.getTile(row, col)) {
            emptyCount++;
          }
        }
      }

      console.log(`空位数量: ${emptyCount}`);
      expect(emptyCount).toBe(0);
    });
  });

  describe('验证 isFull 方法', () => {
    it('新初始化的棋盘应该 isFull 返回 true', () => {
      board.fillWithoutMatches();
      expect(board.isFull()).toBe(true);
    });

    it('有空位的棋盘应该 isFull 返回 false', () => {
      board.fillWithoutMatches();
      board.setTile(0, 0, null);
      expect(board.isFull()).toBe(false);
    });

    it('填充后 isFull 应该返回 true', () => {
      board.fillWithoutMatches();
      board.setTile(0, 0, null);
      board.setTile(1, 1, null);
      expect(board.isFull()).toBe(false);

      board.fillEmptySpaces();
      expect(board.isFull()).toBe(true);
    });
  });
});
