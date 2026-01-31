// Match3Engine 单元测试

import { describe, it, expect, beforeEach } from 'vitest';
import { Match3Engine } from './Match3Engine';
import { Board } from './Board';
import { Tile } from './Tile';
import { TileType, SpecialTileType } from './types/tile';
import { NormalMatchStrategy } from './strategies/NormalMatchStrategy';

describe('Match3Engine', () => {
  let board: Board;
  let engine: Match3Engine;

  beforeEach(() => {
    board = new Board(8, 8);
    engine = new Match3Engine(board);
  });

  describe('基本匹配检测', () => {
    it('应该检测到横向3连', () => {
      // 设置横向3连
      board.setTile(0, 0, new Tile('t1', 0, 0, TileType.RED, 'gem_red'));
      board.setTile(0, 1, new Tile('t2', 0, 1, TileType.RED, 'gem_red'));
      board.setTile(0, 2, new Tile('t3', 0, 2, TileType.RED, 'gem_red'));

      const matches = engine.findMatches();

      expect(matches).toHaveLength(1);
      expect(matches[0].matchedTiles).toHaveLength(3);
      expect(matches[0].matchType).toBe('normal');
    });

    it('应该检测到纵向3连', () => {
      // 设置纵向3连
      board.setTile(0, 0, new Tile('t1', 0, 0, TileType.BLUE, 'gem_blue'));
      board.setTile(1, 0, new Tile('t2', 1, 0, TileType.BLUE, 'gem_blue'));
      board.setTile(2, 0, new Tile('t3', 2, 0, TileType.BLUE, 'gem_blue'));

      const matches = engine.findMatches();

      expect(matches).toHaveLength(1);
      expect(matches[0].matchedTiles).toHaveLength(3);
    });

    it('应该同时检测到横向和纵向匹配', () => {
      // 设置十字形匹配
      board.setTile(1, 0, new Tile('t1', 1, 0, TileType.RED, 'gem_red'));
      board.setTile(1, 1, new Tile('t2', 1, 1, TileType.RED, 'gem_red'));
      board.setTile(1, 2, new Tile('t3', 1, 2, TileType.RED, 'gem_red'));
      board.setTile(0, 1, new Tile('t4', 0, 1, TileType.RED, 'gem_red'));
      board.setTile(2, 1, new Tile('t5', 2, 1, TileType.RED, 'gem_red'));

      const matches = engine.findMatches();

      expect(matches.length).toBeGreaterThanOrEqual(1);
    });

    it('不应该检测到不连续的匹配', () => {
      // 设置不连续的同色棋子
      board.setTile(0, 0, new Tile('t1', 0, 0, TileType.RED, 'gem_red'));
      board.setTile(0, 1, new Tile('t2', 0, 1, TileType.BLUE, 'gem_blue'));
      board.setTile(0, 2, new Tile('t3', 0, 2, TileType.RED, 'gem_red'));

      const matches = engine.findMatches();

      expect(matches).toHaveLength(0);
    });
  });

  describe('交换验证', () => {
    it('应该成功交换相邻棋子并形成匹配', () => {
      // 设置可交换形成匹配的情况
      board.setTile(0, 0, new Tile('t1', 0, 0, TileType.RED, 'gem_red'));
      board.setTile(0, 1, new Tile('t2', 0, 1, TileType.RED, 'gem_red'));
      board.setTile(0, 2, new Tile('t3', 0, 2, TileType.BLUE, 'gem_blue'));
      board.setTile(0, 3, new Tile('t4', 0, 3, TileType.RED, 'gem_red'));

      const tile2 = board.getTile(0, 2)!;
      const tile3 = board.getTile(0, 3)!;

      const result = engine.swapTiles(tile2, tile3);

      expect(result.success).toBe(true);
      expect(result.matches.length).toBeGreaterThan(0);
    });

    it('应该拒绝不相邻的交换', () => {
      board.fill();

      const tile1 = board.getTile(0, 0)!;
      const tile2 = board.getTile(2, 2)!;

      const result = engine.swapTiles(tile1, tile2);

      expect(result.success).toBe(false);
    });

    it('无效交换应该恢复原位', () => {
      // 设置不会形成匹配的情况
      board.setTile(0, 0, new Tile('t1', 0, 0, TileType.RED, 'gem_red'));
      board.setTile(0, 1, new Tile('t2', 0, 1, TileType.BLUE, 'gem_blue'));

      const tile1 = board.getTile(0, 0)!;
      const tile2 = board.getTile(0, 1)!;
      const originalType1 = tile1.type;
      const originalType2 = tile2.type;

      const result = engine.swapTiles(tile1, tile2);

      expect(result.success).toBe(false);
      // 棋子应该恢复原位
      expect(board.getTile(0, 0)?.type).toBe(originalType1);
      expect(board.getTile(0, 1)?.type).toBe(originalType2);
    });
  });

  describe('特殊棋子生成', () => {
    it('5连应该生成彩虹炸弹', () => {
      // 设置5连
      board.setTile(0, 0, new Tile('t1', 0, 0, TileType.RED, 'gem_red'));
      board.setTile(0, 1, new Tile('t2', 0, 1, TileType.RED, 'gem_red'));
      board.setTile(0, 2, new Tile('t3', 0, 2, TileType.RED, 'gem_red'));
      board.setTile(0, 3, new Tile('t4', 0, 3, TileType.RED, 'gem_red'));
      board.setTile(0, 4, new Tile('t5', 0, 4, TileType.RED, 'gem_red'));

      const matches = engine.findMatches();

      expect(matches).toHaveLength(1);
      expect(matches[0].specialCreated).toBe(SpecialTileType.RAINBOW);
    });
  });

  describe('分数计算', () => {
    it('3连应该计算正确的基础分数', () => {
      board.setTile(0, 0, new Tile('t1', 0, 0, TileType.RED, 'gem_red'));
      board.setTile(0, 1, new Tile('t2', 0, 1, TileType.RED, 'gem_red'));
      board.setTile(0, 2, new Tile('t3', 0, 2, TileType.RED, 'gem_red'));

      const matches = engine.findMatches();

      expect(matches[0].score).toBe(30); // 3 * 10 * 1
    });

    it('5连应该有更高的分数倍率', () => {
      board.setTile(0, 0, new Tile('t1', 0, 0, TileType.RED, 'gem_red'));
      board.setTile(0, 1, new Tile('t2', 0, 1, TileType.RED, 'gem_red'));
      board.setTile(0, 2, new Tile('t3', 0, 2, TileType.RED, 'gem_red'));
      board.setTile(0, 3, new Tile('t4', 0, 3, TileType.RED, 'gem_red'));
      board.setTile(0, 4, new Tile('t5', 0, 4, TileType.RED, 'gem_red'));

      const matches = engine.findMatches();

      expect(matches[0].score).toBe(100); // 5 * 10 * 2
    });
  });

  describe('有效移动检查', () => {
    it('应该检测到存在有效移动', () => {
      // 设置一个可以形成匹配的棋盘
      board.setTile(0, 0, new Tile('t1', 0, 0, TileType.RED, 'gem_red'));
      board.setTile(0, 1, new Tile('t2', 0, 1, TileType.BLUE, 'gem_blue'));
      board.setTile(0, 2, new Tile('t3', 0, 2, TileType.RED, 'gem_red'));
      board.setTile(0, 3, new Tile('t4', 0, 3, TileType.RED, 'gem_red'));

      expect(engine.hasValidMoves()).toBe(true);
    });

    it('应该正确获取提示', () => {
      // 设置一个可以形成匹配的棋盘
      board.setTile(0, 0, new Tile('t1', 0, 0, TileType.RED, 'gem_red'));
      board.setTile(0, 1, new Tile('t2', 0, 1, TileType.BLUE, 'gem_blue'));
      board.setTile(0, 2, new Tile('t3', 0, 2, TileType.RED, 'gem_red'));
      board.setTile(0, 3, new Tile('t4', 0, 3, TileType.RED, 'gem_red'));

      const hint = engine.getHint();

      expect(hint).not.toBeNull();
      expect(hint?.tile1).toBeDefined();
      expect(hint?.tile2).toBeDefined();
    });
  });

  describe('消除和重力', () => {
    it('应该正确消除匹配的棋子', () => {
      board.setTile(0, 0, new Tile('t1', 0, 0, TileType.RED, 'gem_red'));
      board.setTile(0, 1, new Tile('t2', 0, 1, TileType.RED, 'gem_red'));
      board.setTile(0, 2, new Tile('t3', 0, 2, TileType.RED, 'gem_red'));

      const matches = engine.findMatches();
      engine.eliminateMatches(matches);

      expect(board.getTile(0, 0)).toBeNull();
      expect(board.getTile(0, 1)).toBeNull();
      expect(board.getTile(0, 2)).toBeNull();
    });

    it('应该正确应用重力并填充', () => {
      // 在底部设置一些棋子
      board.setTile(7, 0, new Tile('t1', 7, 0, TileType.RED, 'gem_red'));
      board.setTile(6, 0, new Tile('t2', 6, 0, TileType.BLUE, 'gem_blue'));

      const result = engine.applyGravityAndFill();

      // 应该生成新的棋子
      expect(result.newTiles.length).toBeGreaterThan(0);
    });
  });

  describe('策略注册', () => {
    it('应该允许注册自定义策略', () => {
      const customStrategy = new NormalMatchStrategy();
      engine.registerStrategy(6, customStrategy);

      // 应该能正常执行
      expect(() => engine.findMatches()).not.toThrow();
    });
  });

  describe('障碍物处理', () => {
    it('不应该匹配障碍物', () => {
      const obstacle = new Tile('obs', 0, 0, TileType.RED, 'obstacle_ice');
      obstacle.isObstacle = true;

      board.setTile(0, 0, obstacle);
      board.setTile(0, 1, new Tile('t2', 0, 1, TileType.RED, 'gem_red'));
      board.setTile(0, 2, new Tile('t3', 0, 2, TileType.RED, 'gem_red'));

      const matches = engine.findMatches();

      // 只有2个非障碍物棋子，不构成匹配
      expect(matches).toHaveLength(0);
    });
  });
});
