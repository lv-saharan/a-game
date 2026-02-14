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

    it('应该检测到 LT/T 型 2x2 匹配（4个同色棋子构成2x2方块）', () => {
      // 清空并设置一个 2x2 的同色块
      board.clear();
      board.setTile(0, 0, new Tile('t1', 0, 0, TileType.RED, 'gem_red'));
      board.setTile(0, 1, new Tile('t2', 0, 1, TileType.RED, 'gem_red'));
      board.setTile(1, 0, new Tile('t3', 1, 0, TileType.RED, 'gem_red'));
      board.setTile(1, 1, new Tile('t4', 1, 1, TileType.RED, 'gem_red'));

      const matches = engine.findMatches();
      expect(matches.length).toBeGreaterThanOrEqual(1);
      const lt = matches.find((m) => m.matchType === 'lt');
      expect(lt).toBeTruthy();
      expect(lt?.matchedTiles.length).toBe(4);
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

  describe('特殊道具效果', () => {
    describe('火焰宝石 (BOMB)', () => {
      it('应该消除3x3范围内的所有Tile', () => {
        // 设置中心点周围的Tile
        board.setTile(3, 3, new Tile('center', 3, 3, TileType.RED, 'gem_red'));
        board.setTile(2, 2, new Tile('t1', 2, 2, TileType.BLUE, 'gem_blue'));
        board.setTile(2, 3, new Tile('t2', 2, 3, TileType.GREEN, 'gem_green'));
        board.setTile(2, 4, new Tile('t3', 2, 4, TileType.YELLOW, 'gem_yellow'));
        board.setTile(3, 2, new Tile('t4', 3, 2, TileType.PURPLE, 'gem_purple'));
        board.setTile(3, 4, new Tile('t5', 3, 4, TileType.ORANGE, 'gem_orange'));
        board.setTile(4, 2, new Tile('t6', 4, 2, TileType.RED, 'gem_red'));
        board.setTile(4, 3, new Tile('t7', 4, 3, TileType.BLUE, 'gem_blue'));
        board.setTile(4, 4, new Tile('t8', 4, 4, TileType.GREEN, 'gem_green'));

        // 在(5,5)设置一个不在范围内的Tile
        board.setTile(5, 5, new Tile('outside', 5, 5, TileType.RED, 'gem_red'));

        const eliminated = engine.applyBombEffect(3, 3);

        // 应该消除9个Tile（3x3范围）
        expect(eliminated).toHaveLength(9);

        // 检查(5,5)的Tile是否还在
        expect(board.getTile(5, 5)).not.toBeNull();
      });

      it('边界处应该正确处理（不越界）', () => {
        // 在角落设置Tile
        board.setTile(0, 0, new Tile('t1', 0, 0, TileType.RED, 'gem_red'));
        board.setTile(0, 1, new Tile('t2', 0, 1, TileType.BLUE, 'gem_blue'));
        board.setTile(1, 0, new Tile('t3', 1, 0, TileType.GREEN, 'gem_green'));
        board.setTile(1, 1, new Tile('t4', 1, 1, TileType.YELLOW, 'gem_yellow'));

        const eliminated = engine.applyBombEffect(0, 0);

        // 应该只消除4个Tile（边界内的部分）
        expect(eliminated).toHaveLength(4);
      });

      it('不应该消除障碍物', () => {
        const obstacle = new Tile('obs', 3, 3, TileType.RED, 'obstacle_stone');
        obstacle.isObstacle = true;

        board.setTile(3, 3, obstacle);
        board.setTile(2, 2, new Tile('t1', 2, 2, TileType.BLUE, 'gem_blue'));
        board.setTile(2, 3, new Tile('t2', 2, 3, TileType.GREEN, 'gem_green'));

        const eliminated = engine.applyBombEffect(3, 3);

        // 障碍物不应该被消除
        expect(board.getTile(3, 3)).not.toBeNull();
        expect(eliminated.some((t) => t.id === 'obs')).toBe(false);
      });
    });

    describe('闪电宝石 (LIGHTNING)', () => {
      it('应该消除整行和整列', () => {
        const size = board.getSize();

        // 在第3行和第3列设置Tile
        for (let i = 0; i < size.cols; i++) {
          board.setTile(3, i, new Tile(`row_${i}`, 3, i, TileType.RED, 'gem_red'));
        }
        for (let i = 0; i < size.rows; i++) {
          if (i !== 3) {
            // 避免重复设置中心点
            board.setTile(i, 3, new Tile(`col_${i}`, i, 3, TileType.BLUE, 'gem_blue'));
          }
        }

        const eliminated = engine.applyLightningEffect(3, 3);

        // 应该消除整行(8) + 整列(7，不包括中心点重复) = 15个
        expect(eliminated).toHaveLength(15);

        // 检查整行是否被消除
        for (let i = 0; i < size.cols; i++) {
          expect(board.getTile(3, i)).toBeNull();
        }

        // 检查整列是否被消除
        for (let i = 0; i < size.rows; i++) {
          expect(board.getTile(i, 3)).toBeNull();
        }
      });

      it('不应该消除障碍物', () => {
        const obstacle = new Tile('obs', 3, 3, TileType.RED, 'obstacle_stone');
        obstacle.isObstacle = true;

        board.setTile(3, 3, obstacle);
        board.setTile(3, 4, new Tile('t1', 3, 4, TileType.BLUE, 'gem_blue'));
        board.setTile(4, 3, new Tile('t2', 4, 3, TileType.GREEN, 'gem_green'));

        const eliminated = engine.applyLightningEffect(3, 3);

        // 障碍物不应该被消除
        expect(board.getTile(3, 3)).not.toBeNull();
        expect(eliminated.some((t) => t.id === 'obs')).toBe(false);
      });
    });

    describe('彩虹炸弹 (RAINBOW)', () => {
      it('应该消除所有指定颜色的Tile', () => {
        // 设置多个红色Tile
        board.setTile(0, 0, new Tile('r1', 0, 0, TileType.RED, 'gem_red'));
        board.setTile(1, 1, new Tile('r2', 1, 1, TileType.RED, 'gem_red'));
        board.setTile(2, 2, new Tile('r3', 2, 2, TileType.RED, 'gem_red'));
        board.setTile(3, 3, new Tile('r4', 3, 3, TileType.RED, 'gem_red'));

        // 设置其他颜色的Tile
        board.setTile(0, 1, new Tile('b1', 0, 1, TileType.BLUE, 'gem_blue'));
        board.setTile(1, 0, new Tile('g1', 1, 0, TileType.GREEN, 'gem_green'));

        const eliminated = engine.applyRainbowEffect(TileType.RED);

        // 应该消除4个红色Tile
        expect(eliminated).toHaveLength(4);

        // 检查红色Tile是否被消除
        expect(board.getTile(0, 0)).toBeNull();
        expect(board.getTile(1, 1)).toBeNull();
        expect(board.getTile(2, 2)).toBeNull();
        expect(board.getTile(3, 3)).toBeNull();

        // 检查其他颜色的Tile是否还在
        expect(board.getTile(0, 1)).not.toBeNull();
        expect(board.getTile(1, 0)).not.toBeNull();
      });

      it('不应该消除障碍物', () => {
        const obstacle = new Tile('obs', 1, 1, TileType.RED, 'obstacle_stone');
        obstacle.isObstacle = true;

        board.setTile(1, 1, obstacle);
        board.setTile(0, 0, new Tile('r1', 0, 0, TileType.RED, 'gem_red'));

        const eliminated = engine.applyRainbowEffect(TileType.RED);

        // 障碍物不应该被消除
        expect(board.getTile(1, 1)).not.toBeNull();
        expect(eliminated.some((t) => t.id === 'obs')).toBe(false);
      });
    });

    describe('activateSpecialTile', () => {
      it('应该激活火焰宝石', () => {
        const bombTile = new Tile('bomb', 3, 3, TileType.RED, 'special_bomb');
        bombTile.isSpecial = true;
        bombTile.specialType = SpecialTileType.BOMB;

        // 设置周围的Tile
        for (let r = 2; r <= 4; r++) {
          for (let c = 2; c <= 4; c++) {
            board.setTile(r, c, new Tile(`t_${r}_${c}`, r, c, TileType.BLUE, 'gem_blue'));
          }
        }

        const result = engine.activateSpecialTile(bombTile);

        expect(result.eliminatedTiles).toHaveLength(9);
        expect(result.score).toBeGreaterThan(0);
      });

      it('应该激活闪电宝石', () => {
        const lightningTile = new Tile('lightning', 3, 3, TileType.BLUE, 'special_lightning');
        lightningTile.isSpecial = true;
        lightningTile.specialType = SpecialTileType.LIGHTNING;

        const size = board.getSize();
        for (let i = 0; i < size.cols; i++) {
          board.setTile(3, i, new Tile(`row_${i}`, 3, i, TileType.RED, 'gem_red'));
        }

        const result = engine.activateSpecialTile(lightningTile);

        expect(result.eliminatedTiles.length).toBeGreaterThan(0);
        expect(result.score).toBeGreaterThan(0);
      });

      it('应该激活彩虹炸弹', () => {
        const rainbowTile = new Tile('rainbow', 3, 3, TileType.GREEN, 'special_rainbow');
        rainbowTile.isSpecial = true;
        rainbowTile.specialType = SpecialTileType.RAINBOW;

        const targetTile = new Tile('target', 0, 0, TileType.RED, 'gem_red');

        // 设置多个红色Tile
        board.setTile(0, 0, targetTile);
        board.setTile(1, 1, new Tile('r2', 1, 1, TileType.RED, 'gem_red'));
        board.setTile(2, 2, new Tile('r3', 2, 2, TileType.RED, 'gem_red'));

        const result = engine.activateSpecialTile(rainbowTile, targetTile);

        // 应该消除所有红色Tile
        expect(result.eliminatedTiles.length).toBeGreaterThanOrEqual(3);
        expect(result.score).toBeGreaterThan(0);
      });
    });

    describe('特殊道具合成', () => {
      it('应该检测可合成的特殊道具', () => {
        const bomb1 = new Tile('bomb1', 3, 3, TileType.RED, 'special_bomb');
        bomb1.isSpecial = true;
        bomb1.specialType = SpecialTileType.BOMB;

        const bomb2 = new Tile('bomb2', 3, 4, TileType.BLUE, 'special_bomb');
        bomb2.isSpecial = true;
        bomb2.specialType = SpecialTileType.BOMB;

        expect(engine.canCombineSpecialTiles(bomb1, bomb2)).toBe(true);
      });

      it('不应该合成不相邻的特殊道具', () => {
        const bomb1 = new Tile('bomb1', 0, 0, TileType.RED, 'special_bomb');
        bomb1.isSpecial = true;
        bomb1.specialType = SpecialTileType.BOMB;

        const bomb2 = new Tile('bomb2', 5, 5, TileType.BLUE, 'special_bomb');
        bomb2.isSpecial = true;
        bomb2.specialType = SpecialTileType.BOMB;

        expect(engine.canCombineSpecialTiles(bomb1, bomb2)).toBe(false);
      });

      it('双炸弹合成应该产生大范围爆炸', () => {
        const bomb1 = new Tile('bomb1', 3, 3, TileType.RED, 'special_bomb');
        bomb1.isSpecial = true;
        bomb1.specialType = SpecialTileType.BOMB;

        const bomb2 = new Tile('bomb2', 3, 4, TileType.BLUE, 'special_bomb');
        bomb2.isSpecial = true;
        bomb2.specialType = SpecialTileType.BOMB;

        // 设置5x5范围内的Tile
        for (let r = 1; r <= 5; r++) {
          for (let c = 1; c <= 5; c++) {
            board.setTile(r, c, new Tile(`t_${r}_${c}`, r, c, TileType.GREEN, 'gem_green'));
          }
        }

        const result = engine.combineSpecialTiles(bomb1, bomb2);

        expect(result).not.toBeNull();
        expect(result!.combinationType).toBe('large_bomb');
        expect(result!.eliminatedTiles.length).toBeGreaterThanOrEqual(25);
      });

      it('双彩虹合成应该清空整个棋盘', () => {
        const rainbow1 = new Tile('r1', 3, 3, TileType.RED, 'special_rainbow');
        rainbow1.isSpecial = true;
        rainbow1.specialType = SpecialTileType.RAINBOW;

        const rainbow2 = new Tile('r2', 3, 4, TileType.BLUE, 'special_rainbow');
        rainbow2.isSpecial = true;
        rainbow2.specialType = SpecialTileType.RAINBOW;

        // 填满棋盘
        const size = board.getSize();
        for (let r = 0; r < size.rows; r++) {
          for (let c = 0; c < size.cols; c++) {
            if ((r === 3 && c === 3) || (r === 3 && c === 4)) continue; // 跳过彩虹位置
            board.setTile(r, c, new Tile(`t_${r}_${c}`, r, c, TileType.GREEN, 'gem_green'));
          }
        }

        const result = engine.combineSpecialTiles(rainbow1, rainbow2);

        expect(result).not.toBeNull();
        expect(result!.combinationType).toBe('double_rainbow');
        expect(result!.eliminatedTiles.length).toBe(64 - 2); // 64格减去2个彩虹
      });
    });

    describe('分数计算', () => {
      it('火焰宝石应该有1.5倍分数加成', () => {
        const bombTile = new Tile('bomb', 3, 3, TileType.RED, 'special_bomb');
        bombTile.isSpecial = true;
        bombTile.specialType = SpecialTileType.BOMB;

        // 设置9个Tile
        for (let r = 2; r <= 4; r++) {
          for (let c = 2; c <= 4; c++) {
            board.setTile(r, c, new Tile(`t_${r}_${c}`, r, c, TileType.BLUE, 'gem_blue'));
          }
        }

        const result = engine.activateSpecialTile(bombTile);

        // 9个Tile * 10分 * 1.5倍 = 135分
        expect(result.score).toBe(135);
      });

      it('闪电宝石应该有2倍分数加成', () => {
        const lightningTile = new Tile('lightning', 3, 3, TileType.BLUE, 'special_lightning');
        lightningTile.isSpecial = true;
        lightningTile.specialType = SpecialTileType.LIGHTNING;

        const size = board.getSize();
        for (let i = 0; i < size.cols; i++) {
          board.setTile(3, i, new Tile(`row_${i}`, 3, i, TileType.RED, 'gem_red'));
        }
        for (let i = 0; i < size.rows; i++) {
          if (i !== 3) {
            board.setTile(i, 3, new Tile(`col_${i}`, i, 3, TileType.GREEN, 'gem_green'));
          }
        }

        const result = engine.activateSpecialTile(lightningTile);

        // 15个Tile * 10分 * 2倍 = 300分
        expect(result.score).toBe(300);
      });

      it('彩虹炸弹应该有2.5倍分数加成', () => {
        const rainbowTile = new Tile('rainbow', 3, 3, TileType.GREEN, 'special_rainbow');
        rainbowTile.isSpecial = true;
        rainbowTile.specialType = SpecialTileType.RAINBOW;

        const targetTile = new Tile('target', 0, 0, TileType.RED, 'gem_red');
        board.setTile(0, 0, targetTile);
        board.setTile(1, 1, new Tile('r2', 1, 1, TileType.RED, 'gem_red'));
        board.setTile(2, 2, new Tile('r3', 2, 2, TileType.RED, 'gem_red'));

        const result = engine.activateSpecialTile(rainbowTile, targetTile);

        // 3个Tile * 10分 * 2.5倍 = 75分
        expect(result.score).toBe(75);
      });
    });
  });
});
