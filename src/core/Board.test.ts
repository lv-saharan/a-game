// Board 类单元测试

import { describe, it, expect, beforeEach } from 'vitest';
import { Board } from './Board';
import { Tile } from './Tile';
import { TileType, ObstacleType } from './types/tile';
import { TileFactory } from './factories/TileFactory';

describe('Board', () => {
  let board: Board;

  beforeEach(() => {
    TileFactory.reset();
    board = new Board(8, 8);
  });

  describe('初始化', () => {
    it('应该创建指定尺寸的棋盘', () => {
      const customBoard = new Board(6, 6);
      const size = customBoard.getSize();
      
      expect(size.rows).toBe(6);
      expect(size.cols).toBe(6);
    });

    it('默认应该创建 8x8 棋盘', () => {
      const defaultBoard = new Board();
      const size = defaultBoard.getSize();
      
      expect(size.rows).toBe(8);
      expect(size.cols).toBe(8);
    });

    it('新棋盘应该是空的', () => {
      expect(board.isEmpty()).toBe(true);
      expect(board.getEmptyCount()).toBe(64); // 8x8
    });
  });

  describe('棋子操作', () => {
    it('应该能设置和获取棋子', () => {
      const tile = new Tile('test-1', 0, 0, TileType.RED, 'gem_red');
      
      board.setTile(0, 0, tile);
      const retrieved = board.getTile(0, 0);
      
      expect(retrieved).toBe(tile);
      expect(retrieved?.row).toBe(0);
      expect(retrieved?.col).toBe(0);
    });

    it('应该能移除棋子', () => {
      const tile = new Tile('test-1', 0, 0, TileType.RED, 'gem_red');
      board.setTile(0, 0, tile);
      
      const removed = board.removeTile(0, 0);
      
      expect(removed).toBe(tile);
      expect(board.getTile(0, 0)).toBeNull();
      expect(removed?.state).toBe('destroyed');
    });

    it('获取无效位置应该返回 null', () => {
      expect(board.getTile(-1, 0)).toBeNull();
      expect(board.getTile(0, -1)).toBeNull();
      expect(board.getTile(8, 0)).toBeNull();
      expect(board.getTile(0, 8)).toBeNull();
    });

    it('设置无效位置应该抛出错误', () => {
      const tile = new Tile('test-1', 0, 0, TileType.RED, 'gem_red');
      
      expect(() => board.setTile(-1, 0, tile)).toThrow();
      expect(() => board.setTile(0, 8, tile)).toThrow();
    });
  });

  describe('位置验证', () => {
    it('应该正确验证有效位置', () => {
      expect(board.isValidPosition(0, 0)).toBe(true);
      expect(board.isValidPosition(7, 7)).toBe(true);
      expect(board.isValidPosition(4, 4)).toBe(true);
    });

    it('应该正确验证无效位置', () => {
      expect(board.isValidPosition(-1, 0)).toBe(false);
      expect(board.isValidPosition(0, -1)).toBe(false);
      expect(board.isValidPosition(8, 0)).toBe(false);
      expect(board.isValidPosition(0, 8)).toBe(false);
    });
  });

  describe('交换棋子', () => {
    it('应该能交换两个棋子位置', () => {
      const tile1 = new Tile('test-1', 0, 0, TileType.RED, 'gem_red');
      const tile2 = new Tile('test-2', 0, 1, TileType.BLUE, 'gem_blue');
      
      board.setTile(0, 0, tile1);
      board.setTile(0, 1, tile2);
      
      board.swapTiles(tile1, tile2);
      
      expect(board.getTile(0, 0)).toBe(tile2);
      expect(board.getTile(0, 1)).toBe(tile1);
      expect(tile1.row).toBe(0);
      expect(tile1.col).toBe(1);
      expect(tile2.row).toBe(0);
      expect(tile2.col).toBe(0);
    });
  });

  describe('相邻检查', () => {
    it('应该正确判断相邻位置', () => {
      expect(board.isAdjacent({ row: 0, col: 0 }, { row: 0, col: 1 })).toBe(true);
      expect(board.isAdjacent({ row: 0, col: 0 }, { row: 1, col: 0 })).toBe(true);
      expect(board.isAdjacent({ row: 0, col: 0 }, { row: 0, col: 2 })).toBe(false);
      expect(board.isAdjacent({ row: 0, col: 0 }, { row: 1, col: 1 })).toBe(false);
    });

    it('应该能获取相邻棋子', () => {
      const center = new Tile('center', 4, 4, TileType.RED, 'gem_red');
      const top = new Tile('top', 3, 4, TileType.BLUE, 'gem_blue');
      const bottom = new Tile('bottom', 5, 4, TileType.GREEN, 'gem_green');
      const left = new Tile('left', 4, 3, TileType.YELLOW, 'gem_yellow');
      const right = new Tile('right', 4, 5, TileType.PURPLE, 'gem_purple');
      
      board.setTile(4, 4, center);
      board.setTile(3, 4, top);
      board.setTile(5, 4, bottom);
      board.setTile(4, 3, left);
      board.setTile(4, 5, right);
      
      const adjacent = board.getAdjacentTiles(4, 4);
      
      expect(adjacent).toHaveLength(4);
      expect(adjacent).toContain(top);
      expect(adjacent).toContain(bottom);
      expect(adjacent).toContain(left);
      expect(adjacent).toContain(right);
    });
  });

  describe('填充棋盘', () => {
    it('fill 应该填满整个棋盘', () => {
      board.fill();
      
      expect(board.isFull()).toBe(true);
      expect(board.getEmptyCount()).toBe(0);
      expect(board.getAllTiles()).toHaveLength(64);
    });

    it('fillEmptySpaces 应该只填充空位', () => {
      board.fill();
      board.removeTile(0, 0);
      board.removeTile(1, 1);
      
      const newTiles = board.fillEmptySpaces();
      
      expect(newTiles).toHaveLength(2);
      expect(board.getTile(0, 0)).not.toBeNull();
      expect(board.getTile(1, 1)).not.toBeNull();
    });
  });

  describe('重力下落', () => {
    it('applyGravity 应该让上方棋子下落', () => {
      // 创建一个 3x3 小棋盘便于测试
      const smallBoard = new Board(3, 3);
      const tile1 = new Tile('t1', 0, 0, TileType.RED, 'gem_red');
      const tile2 = new Tile('t2', 1, 0, TileType.BLUE, 'gem_blue');
      
      smallBoard.setTile(0, 0, tile1);
      smallBoard.setTile(1, 0, tile2);
      // 位置 (2,0) 为空
      
      const falling = smallBoard.applyGravity();
      
      expect(falling).toHaveLength(2);
      expect(smallBoard.getTile(2, 0)).toBe(tile2);
      expect(smallBoard.getTile(1, 0)).toBe(tile1);
      expect(smallBoard.getTile(0, 0)).toBeNull();
    });

    it('障碍物不应该下落', () => {
      const smallBoard = new Board(3, 3);
      const obstacle = new Tile('obs', 2, 0, TileType.RED, 'obstacle_ice');
      obstacle.isObstacle = true;
      obstacle.lock();
      
      const tile = new Tile('t1', 0, 0, TileType.BLUE, 'gem_blue');
      
      smallBoard.setTile(2, 0, obstacle);
      smallBoard.setTile(0, 0, tile);
      
      const falling = smallBoard.applyGravity();
      
      // 障碍物不移动，tile 应该下落到障碍物上方 (row 1)
      expect(smallBoard.getTile(2, 0)).toBe(obstacle);
      expect(smallBoard.getTile(1, 0)).toBe(tile);
      expect(falling).toHaveLength(1);
      expect(falling[0].tile).toBe(tile);
    });
  });

  describe('行列操作', () => {
    it('应该能获取整行', () => {
      const tile1 = new Tile('t1', 0, 0, TileType.RED, 'gem_red');
      const tile2 = new Tile('t2', 0, 1, TileType.BLUE, 'gem_blue');
      
      board.setTile(0, 0, tile1);
      board.setTile(0, 1, tile2);
      
      const row = board.getRow(0);
      
      expect(row[0]).toBe(tile1);
      expect(row[1]).toBe(tile2);
    });

    it('应该能获取整列', () => {
      const tile1 = new Tile('t1', 0, 0, TileType.RED, 'gem_red');
      const tile2 = new Tile('t2', 1, 0, TileType.BLUE, 'gem_blue');
      
      board.setTile(0, 0, tile1);
      board.setTile(1, 0, tile2);
      
      const col = board.getCol(0);
      
      expect(col[0]).toBe(tile1);
      expect(col[1]).toBe(tile2);
    });
  });

  describe('按类型获取', () => {
    it('应该能获取指定类型的所有棋子', () => {
      const red1 = new Tile('r1', 0, 0, TileType.RED, 'gem_red');
      const red2 = new Tile('r2', 1, 1, TileType.RED, 'gem_red');
      const blue = new Tile('b1', 2, 2, TileType.BLUE, 'gem_blue');
      
      board.setTile(0, 0, red1);
      board.setTile(1, 1, red2);
      board.setTile(2, 2, blue);
      
      const redTiles = board.getTilesByType(TileType.RED);
      
      expect(redTiles).toHaveLength(2);
      expect(redTiles).toContain(red1);
      expect(redTiles).toContain(red2);
    });
  });

  describe('清空棋盘', () => {
    it('clear 应该移除所有棋子', () => {
      board.fill();
      expect(board.isEmpty()).toBe(false);
      
      board.clear();
      
      expect(board.isEmpty()).toBe(true);
      expect(board.getAllTiles()).toHaveLength(0);
    });
  });

  describe('克隆棋盘', () => {
    it('clone 应该创建独立的副本', () => {
      const tile = new Tile('t1', 0, 0, TileType.RED, 'gem_red');
      board.setTile(0, 0, tile);
      
      const cloned = board.clone();
      
      expect(cloned.getSize()).toEqual(board.getSize());
      expect(cloned.getTile(0, 0)).not.toBe(tile); // 不同对象
      expect(cloned.getTile(0, 0)?.type).toBe(tile.type); // 相同类型
      
      // 修改原棋盘不应影响克隆
      board.removeTile(0, 0);
      expect(cloned.getTile(0, 0)).not.toBeNull();
    });
  });

  describe('棋盘状态检查', () => {
    it('isFull 应该正确判断棋盘是否已满', () => {
      expect(board.isFull()).toBe(false);
      board.fill();
      expect(board.isFull()).toBe(true);
    });

    it('isEmpty 应该正确判断棋盘是否为空', () => {
      expect(board.isEmpty()).toBe(true);
      board.fill();
      expect(board.isEmpty()).toBe(false);
    });

    it('getEmptyCount 应该返回正确数量', () => {
      expect(board.getEmptyCount()).toBe(64);
      
      board.setTile(0, 0, new Tile('t1', 0, 0, TileType.RED, 'gem_red'));
      expect(board.getEmptyCount()).toBe(63);
    });
  });

  describe('障碍物管理', () => {
    it('应该能添加障碍物', () => {
      const obstacle = board.addObstacle(3, 3, ObstacleType.ICE, 1);
      
      expect(obstacle).toBeDefined();
      expect(obstacle.row).toBe(3);
      expect(obstacle.col).toBe(3);
      expect(obstacle.type).toBe(ObstacleType.ICE);
      expect(obstacle.hp).toBe(1);
      expect(obstacle.maxHp).toBe(1);
      expect(obstacle.isDestroyed).toBe(false);
    });

    it('应该能获取障碍物', () => {
      board.addObstacle(2, 2, ObstacleType.STONE, 2);
      
      const obstacle = board.getObstacle(2, 2);
      
      expect(obstacle).not.toBeNull();
      expect(obstacle?.type).toBe(ObstacleType.STONE);
      expect(obstacle?.hp).toBe(2);
    });

    it('应该能检查位置是否有障碍物', () => {
      board.addObstacle(1, 1, ObstacleType.ICE, 1);
      
      expect(board.hasObstacle(1, 1)).toBe(true);
      expect(board.hasObstacle(0, 0)).toBe(false);
    });

    it('不能在有障碍物的位置重复添加', () => {
      board.addObstacle(3, 3, ObstacleType.ICE, 1);
      
      expect(() => {
        board.addObstacle(3, 3, ObstacleType.STONE, 2);
      }).toThrow();
    });

    it('冰层障碍物（HP=1）应该一次消除', () => {
      board.addObstacle(2, 2, ObstacleType.ICE, 1);
      
      const result = board.damageObstacle(2, 2, 1);
      
      expect(result.destroyed).toBe(true);
      expect(result.remainingHp).toBe(0);
      expect(board.hasObstacle(2, 2)).toBe(false);
    });

    it('石块障碍物（HP=2）应该两次消除', () => {
      board.addObstacle(2, 2, ObstacleType.STONE, 2);
      
      // 第一次伤害
      const result1 = board.damageObstacle(2, 2, 1);
      expect(result1.destroyed).toBe(false);
      expect(result1.remainingHp).toBe(1);
      expect(board.hasObstacle(2, 2)).toBe(true);
      
      // 第二次伤害
      const result2 = board.damageObstacle(2, 2, 1);
      expect(result2.destroyed).toBe(true);
      expect(result2.remainingHp).toBe(0);
      expect(board.hasObstacle(2, 2)).toBe(false);
    });

    it('铁链障碍物应该正常工作', () => {
      board.addObstacle(4, 4, ObstacleType.CHAIN, 1);
      
      expect(board.hasObstacle(4, 4)).toBe(true);
      
      const result = board.damageObstacle(4, 4, 1);
      expect(result.destroyed).toBe(true);
    });

    it('应该能获取所有障碍物', () => {
      board.addObstacle(0, 0, ObstacleType.ICE, 1);
      board.addObstacle(1, 1, ObstacleType.STONE, 2);
      board.addObstacle(2, 2, ObstacleType.CHAIN, 1);
      
      const obstacles = board.getAllObstacles();
      
      expect(obstacles).toHaveLength(3);
    });

    it('应该能按类型获取障碍物', () => {
      board.addObstacle(0, 0, ObstacleType.ICE, 1);
      board.addObstacle(1, 1, ObstacleType.ICE, 1);
      board.addObstacle(2, 2, ObstacleType.STONE, 2);
      
      const iceObstacles = board.getObstaclesByType(ObstacleType.ICE);
      const stoneObstacles = board.getObstaclesByType(ObstacleType.STONE);
      
      expect(iceObstacles).toHaveLength(2);
      expect(stoneObstacles).toHaveLength(1);
    });

    it('应该能移除障碍物', () => {
      board.addObstacle(3, 3, ObstacleType.ICE, 1);
      
      const removed = board.removeObstacle(3, 3);
      
      expect(removed).not.toBeNull();
      expect(board.hasObstacle(3, 3)).toBe(false);
    });

    it('应该能清除所有障碍物', () => {
      board.addObstacle(0, 0, ObstacleType.ICE, 1);
      board.addObstacle(1, 1, ObstacleType.STONE, 2);
      board.addObstacle(2, 2, ObstacleType.CHAIN, 1);
      
      board.clearObstacles();
      
      expect(board.getObstacleCount()).toBe(0);
      expect(board.hasActiveObstacles()).toBe(false);
    });

    it('应该能检查是否有存活的障碍物', () => {
      board.addObstacle(0, 0, ObstacleType.ICE, 1);
      
      expect(board.hasActiveObstacles()).toBe(true);
      
      board.damageObstacle(0, 0, 1);
      
      expect(board.hasActiveObstacles()).toBe(false);
    });

    it('应该能获取障碍物数量', () => {
      expect(board.getObstacleCount()).toBe(0);
      
      board.addObstacle(0, 0, ObstacleType.ICE, 1);
      board.addObstacle(1, 1, ObstacleType.STONE, 2);
      
      expect(board.getObstacleCount()).toBe(2);
    });

    it('应该能批量添加障碍物', () => {
      const configs = [
        { row: 0, col: 0, type: ObstacleType.ICE, hp: 1 },
        { row: 1, col: 1, type: ObstacleType.STONE, hp: 2 },
        { row: 2, col: 2, type: ObstacleType.CHAIN, hp: 1 }
      ];
      
      const obstacles = board.addObstaclesFromConfig(configs);
      
      expect(obstacles).toHaveLength(3);
      expect(board.getObstacleCount()).toBe(3);
    });

    it('应该能检查位置是否可以放置棋子', () => {
      board.addObstacle(3, 3, ObstacleType.ICE, 1);
      
      expect(board.canPlaceTile(3, 3)).toBe(false);
      expect(board.canPlaceTile(0, 0)).toBe(true);
    });

    it('应该能获取障碍物破坏进度', () => {
      board.addObstacle(2, 2, ObstacleType.STONE, 2);
      
      // 初始状态
      let progress = board.getObstacleDamageProgress(2, 2);
      expect(progress).toBe(0);
      
      // 造成1点伤害
      board.damageObstacle(2, 2, 1);
      progress = board.getObstacleDamageProgress(2, 2);
      expect(progress).toBe(50);
      
      // 完全破坏
      board.damageObstacle(2, 2, 1);
      progress = board.getObstacleDamageProgress(2, 2);
      expect(progress).toBeNull(); // 障碍物已移除
    });

    it('无效位置应该返回null', () => {
      const obstacle = board.getObstacle(-1, -1);
      expect(obstacle).toBeNull();
    });

    it('对不存在的障碍物造成伤害应该安全处理', () => {
      const result = board.damageObstacle(5, 5, 1);
      
      expect(result.obstacle).toBeNull();
      expect(result.destroyed).toBe(false);
      expect(result.remainingHp).toBe(0);
    });

    it('障碍物应该阻止棋子放置', () => {
      board.addObstacle(3, 3, ObstacleType.ICE, 1);
      
      // 障碍物位置应该已经有Tile（障碍物Tile）
      expect(board.getTile(3, 3)).not.toBeNull();
      expect(board.getTile(3, 3)?.isObstacle).toBe(true);
    });

    it('障碍物被破坏后应该可以放置棋子', () => {
      board.addObstacle(3, 3, ObstacleType.ICE, 1);
      
      // 破坏障碍物
      board.damageObstacle(3, 3, 1);
      
      // 现在应该可以放置棋子
      expect(board.canPlaceTile(3, 3)).toBe(true);
      expect(board.getTile(3, 3)).toBeNull();
    });
  });
});
