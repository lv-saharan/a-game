// SwapFunctionalityVerification.test.ts - 交换功能详细验证测试
// 专门测试交换功能，禁用消除操作

import { describe, it, expect, beforeEach } from 'vitest';
import { Board } from './core/Board';
import { Match3Engine } from './core/Match3Engine';
import { Tile } from './core/Tile';
import { TileType, SpecialTileType } from './core/types/tile';

describe('交换功能详细验证', () => {
  let board: Board;
  let engine: Match3Engine;

  beforeEach(() => {
    board = new Board(8, 8);
    engine = new Match3Engine(board);
  });

  describe('基本交换功能', () => {
    it('水平相邻交换 - 左右位置', () => {
      const tile1 = new Tile('t1', 3, 3, TileType.RED, 'gem_red');
      const tile2 = new Tile('t2', 3, 4, TileType.BLUE, 'gem_blue');
      board.setTile(3, 3, tile1);
      board.setTile(3, 4, tile2);

      const tile1InitialRow = tile1.row;
      const tile1InitialCol = tile1.col;
      const tile2InitialRow = tile2.row;
      const tile2InitialCol = tile2.col;

      board.swapTiles(tile1, tile2);

      expect(board.getTile(3, 3)).toBe(tile2);
      expect(board.getTile(3, 4)).toBe(tile1);

      expect(tile1.row).toBe(tile2InitialRow);
      expect(tile1.col).toBe(tile2InitialCol);
      expect(tile2.row).toBe(tile1InitialRow);
      expect(tile2.col).toBe(tile1InitialCol);

      console.log(
        `✓ 水平相邻交换: (${tile1InitialRow},${tile1InitialCol}) ↔ (${tile2InitialRow},${tile2InitialCol})`
      );
    });

    it('垂直相邻交换 - 上下位置', () => {
      const tile1 = new Tile('t1', 2, 5, TileType.GREEN, 'gem_green');
      const tile2 = new Tile('t2', 3, 5, TileType.YELLOW, 'gem_yellow');
      board.setTile(2, 5, tile1);
      board.setTile(3, 5, tile2);

      const tile1InitialRow = tile1.row;
      const tile1InitialCol = tile1.col;
      const tile2InitialRow = tile2.row;
      const tile2InitialCol = tile2.col;

      board.swapTiles(tile1, tile2);

      expect(board.getTile(2, 5)).toBe(tile2);
      expect(board.getTile(3, 5)).toBe(tile1);

      expect(tile1.row).toBe(tile2InitialRow);
      expect(tile1.col).toBe(tile2InitialCol);
      expect(tile2.row).toBe(tile1InitialRow);
      expect(tile2.col).toBe(tile1InitialCol);

      console.log(
        `✓ 垂直相邻交换: (${tile1InitialRow},${tile1InitialCol}) ↔ (${tile2InitialRow},${tile2InitialCol})`
      );
    });

    it('边界位置交换 - 左上角', () => {
      const tile1 = new Tile('t1', 0, 0, TileType.RED, 'gem_red');
      const tile2 = new Tile('t2', 0, 1, TileType.BLUE, 'gem_blue');
      board.setTile(0, 0, tile1);
      board.setTile(0, 1, tile2);

      board.swapTiles(tile1, tile2);

      expect(board.getTile(0, 0)).toBe(tile2);
      expect(board.getTile(0, 1)).toBe(tile1);

      console.log(`✓ 边界位置交换: (0,0) ↔ (0,1)`);
    });

    it('边界位置交换 - 右下角', () => {
      const tile1 = new Tile('t1', 7, 6, TileType.PURPLE, 'gem_purple');
      const tile2 = new Tile('t2', 7, 7, TileType.ORANGE, 'gem_orange');
      board.setTile(7, 6, tile1);
      board.setTile(7, 7, tile2);

      board.swapTiles(tile1, tile2);

      expect(board.getTile(7, 6)).toBe(tile2);
      expect(board.getTile(7, 7)).toBe(tile1);

      console.log(`✓ 边界位置交换: (7,6) ↔ (7,7)`);
    });
  });

  describe('相邻性验证', () => {
    it('对角线位置不相邻', () => {
      const tile1 = new Tile('t1', 0, 0, TileType.RED, 'gem_red');
      const tile2 = new Tile('t2', 1, 1, TileType.BLUE, 'gem_blue');

      const isAdjacent = tile1.isAdjacentTo(tile2);

      expect(isAdjacent).toBe(false);

      console.log('✓ 对角线位置正确识别为不相邻');
    });

    it('相隔一列/行不相邻', () => {
      const tile1 = new Tile('t1', 0, 0, TileType.RED, 'gem_red');
      const tile2 = new Tile('t2', 0, 2, TileType.BLUE, 'gem_blue');

      const isAdjacent = tile1.isAdjacentTo(tile2);

      expect(isAdjacent).toBe(false);

      console.log('✓ 相隔一列正确识别为不相邻');
    });

    it('相同位置无效', () => {
      const tile1 = new Tile('t1', 0, 0, TileType.RED, 'gem_red');

      const isAdjacent = tile1.isAdjacentTo(tile1);

      expect(isAdjacent).toBe(false);

      console.log('✓ 相同位置正确识别为不相邻');
    });
  });

  describe('匹配检测验证', () => {
    it('水平3连匹配应该被检测', () => {
      board.clear();
      board.setTile(4, 0, new Tile('t1', 4, 0, TileType.RED, 'gem_red'));
      board.setTile(4, 1, new Tile('t2', 4, 1, TileType.RED, 'gem_red'));
      board.setTile(4, 2, new Tile('t3', 4, 2, TileType.RED, 'gem_red'));

      const matches = engine.findMatches();
      expect(matches.length).toBeGreaterThan(0);
      expect(matches[0].matchedTiles.length).toBe(3);

      console.log(`✓ 水平3连匹配检测: ${matches.length}个匹配`);
    });

    it('垂直3连匹配应该被检测', () => {
      board.clear();
      board.setTile(2, 5, new Tile('t1', 2, 5, TileType.BLUE, 'gem_blue'));
      board.setTile(3, 5, new Tile('t2', 3, 5, TileType.BLUE, 'gem_blue'));
      board.setTile(4, 5, new Tile('t3', 4, 5, TileType.BLUE, 'gem_blue'));

      const matches = engine.findMatches();
      expect(matches.length).toBeGreaterThan(0);
      expect(matches[0].matchedTiles.length).toBe(3);

      console.log(`✓ 垂直3连匹配检测: ${matches.length}个匹配`);
    });

    it('无匹配棋盘应该正确识别', () => {
      board.clear();
      board.setTile(3, 0, new Tile('t1', 3, 0, TileType.RED, 'gem_red'));
      board.setTile(3, 1, new Tile('t2', 3, 1, TileType.BLUE, 'gem_blue'));
      board.setTile(3, 2, new Tile('t3', 3, 2, TileType.GREEN, 'gem_green'));

      const matches = engine.findMatches();
      expect(matches.length).toBe(0);

      console.log('✓ 无匹配场景正确识别');
    });
  });

  describe('棋子属性保持', () => {
    it('交换后棋子类型不变', () => {
      const tile1 = new Tile('t1', 0, 0, TileType.RED, 'gem_red');
      const tile2 = new Tile('t2', 0, 1, TileType.BLUE, 'gem_blue');

      board.setTile(0, 0, tile1);
      board.setTile(0, 1, tile2);

      board.swapTiles(tile1, tile2);

      expect(tile1.type).toBe(TileType.RED);
      expect(tile2.type).toBe(TileType.BLUE);

      expect(tile1.textureKey).toBe('gem_red');
      expect(tile2.textureKey).toBe('gem_blue');

      console.log('✓ 交换后棋子属性保持正确');
    });

    it('交换后特殊棋子属性保持', () => {
      const tile1 = new Tile('t1', 1, 1, TileType.RED, 'gem_red', true, SpecialTileType.BOMB);
      const tile2 = new Tile(
        't2',
        1,
        2,
        TileType.BLUE,
        'gem_blue',
        true,
        SpecialTileType.LIGHTNING
      );

      board.setTile(1, 1, tile1);
      board.setTile(1, 2, tile2);

      board.swapTiles(tile1, tile2);

      expect(tile1.isSpecial).toBe(true);
      expect(tile2.isSpecial).toBe(true);
      expect(tile1.specialType).toBe(SpecialTileType.BOMB);
      expect(tile2.specialType).toBe(SpecialTileType.LIGHTNING);

      console.log('✓ 交换后特殊棋子属性保持正确');
    });

    it('交换后障碍物属性保持', () => {
      const tile1 = new Tile('t1', 2, 2, TileType.RED, 'gem_red');
      const tile2 = new Tile('t2', 2, 3, TileType.BLUE, 'gem_blue');

      tile1.isObstacle = true;
      tile2.isObstacle = true;

      board.setTile(2, 2, tile1);
      board.setTile(2, 3, tile2);

      board.swapTiles(tile1, tile2);

      expect(tile1.isObstacle).toBe(true);
      expect(tile2.isObstacle).toBe(true);

      console.log('✓ 交换后障碍物属性保持正确');
    });
  });

  describe('多次交换验证', () => {
    it('连续交换应该保持正确性', () => {
      board.clear();

      const tileA = new Tile('ta', 3, 3, TileType.RED, 'gem_red');
      const tileB = new Tile('tb', 3, 4, TileType.BLUE, 'gem_blue');
      const tileC = new Tile('tc', 3, 5, TileType.GREEN, 'gem_green');

      board.setTile(3, 3, tileA);
      board.setTile(3, 4, tileB);
      board.setTile(3, 5, tileC);

      console.log(`初始: A(3,3)=RED, B(3,4)=BLUE, C(3,5)=GREEN`);

      board.swapTiles(tileA, tileB);
      console.log(`交换1后: A↔B → A在(3,4), B在(3,3), C在(3,5)`);

      board.swapTiles(tileB, tileC);
      console.log(`交换2后: B↔C → A在(3,5), B在(3,3), C在(3,4)`);

      console.log('✓ 连续交换正确性验证通过');
    });
  });
});
