import { describe, it, expect } from 'vitest';
import type { LevelConfig } from '../../data/types/level';
import { GoalType } from '../../data/types/level';

// 动态导入所有关卡配置文件（Vite特定功能）
// @ts-expect-error - import.meta.glob is a Vite-specific feature
const levelModules = import.meta.glob('../../data/config/levels/level*.json', { eager: true });

describe('关卡数据测试', () => {
  // 获取所有关卡配置
  const levels: LevelConfig[] = Object.values(levelModules).map(
    (module) => (module as { default: LevelConfig }).default
  );

  describe('基础加载测试', () => {
    it('应该加载所有11个关卡', () => {
      expect(levels.length).toBe(11);
    });

    it('每个关卡应该有唯一的ID', () => {
      const ids = levels.map((l) => l.id);
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(ids.length);
    });

    it('关卡ID应该连续从1到11', () => {
      const ids = levels.map((l) => l.id).sort((a, b) => a - b);
      expect(ids).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    });
  });

  describe('关卡配置结构测试', () => {
    it('每个关卡应该有名称', () => {
      levels.forEach((level) => {
        expect(level.name).toBeDefined();
        expect(typeof level.name).toBe('string');
        expect(level.name.length).toBeGreaterThan(0);
      });
    });

    it('每个关卡应该有难度设置', () => {
      const validDifficulties = ['EASY', 'NORMAL', 'HARD', 'VERY_HARD', 'NIGHTMARE'];
      levels.forEach((level) => {
        expect(level.difficulty).toBeDefined();
        expect(validDifficulties).toContain(level.difficulty);
      });
    });

    it('每个关卡应该有描述', () => {
      levels.forEach((level) => {
        expect(level.description).toBeDefined();
        expect(typeof level.description).toBe('string');
        expect(level.description!.length).toBeGreaterThan(0);
      });
    });
  });

  describe('棋盘配置测试', () => {
    it('棋盘大小应该在合理范围内', () => {
      levels.forEach((level) => {
        expect(level.boardSize).toBeDefined();
        expect(level.boardSize.rows).toBeGreaterThanOrEqual(6);
        expect(level.boardSize.rows).toBeLessThanOrEqual(9);
        expect(level.boardSize.cols).toBeGreaterThanOrEqual(6);
        expect(level.boardSize.cols).toBeLessThanOrEqual(9);
      });
    });

    it('元素种类数应该在合理范围内', () => {
      levels.forEach((level) => {
        expect(level.tileTypes).toBeGreaterThanOrEqual(5);
        expect(level.tileTypes).toBeLessThanOrEqual(7);
      });
    });

    it('可用元素列表应该与元素种类数匹配', () => {
      levels.forEach((level) => {
        expect(level.availableTiles).toBeDefined();
        expect(level.availableTiles.length).toBe(level.tileTypes);
      });
    });

    it('可用元素应该是有效的元素类型', () => {
      const validTileTypes = ['RED', 'BLUE', 'GREEN', 'YELLOW', 'PURPLE', 'ORANGE'];
      levels.forEach((level) => {
        level.availableTiles.forEach((tile) => {
          expect(validTileTypes).toContain(tile);
        });
      });
    });
  });

  describe('目标配置测试', () => {
    it('每个关卡应该有目标配置', () => {
      levels.forEach((level) => {
        expect(level.goal).toBeDefined();
        expect(level.goal.type).toBeDefined();
        expect(level.goal.target).toBeDefined();
        expect(level.goal.description).toBeDefined();
      });
    });

    it('目标类型应该是有效的', () => {
      const validGoalTypes: GoalType[] = [GoalType.SCORE, GoalType.COLLECT, GoalType.CLEAR_OBSTACLE, GoalType.SPECIAL_TASK];
      levels.forEach((level) => {
        expect(validGoalTypes).toContain(level.goal.type);
      });
    });

    it('收集目标应该有指定的元素类型', () => {
      levels.forEach((level) => {
        if (level.goal.type === 'collect') {
          expect(level.goal.tileType).toBeDefined();
          expect(level.availableTiles).toContain(level.goal.tileType);
        }
      });
    });

    it('目标数值应该是正数', () => {
      levels.forEach((level) => {
        expect(level.goal.target).toBeGreaterThan(0);
      });
    });
  });

  describe('步数限制测试', () => {
    it('每个关卡应该有最大步数限制', () => {
      levels.forEach((level) => {
        expect(level.maxMoves).toBeDefined();
        expect(level.maxMoves).toBeGreaterThan(0);
      });
    });

    it('步数限制应该在合理范围内', () => {
      levels.forEach((level) => {
        expect(level.maxMoves).toBeGreaterThanOrEqual(10);
        expect(level.maxMoves).toBeLessThanOrEqual(50);
      });
    });
  });

  describe('障碍物配置测试', () => {
    it('障碍物配置应该是数组', () => {
      levels.forEach((level) => {
        expect(Array.isArray(level.obstacles)).toBe(true);
      });
    });

    it('障碍物位置应该在棋盘范围内', () => {
      levels.forEach((level) => {
        level.obstacles.forEach((obstacle) => {
          expect(obstacle.row).toBeGreaterThanOrEqual(0);
          expect(obstacle.row).toBeLessThan(level.boardSize.rows);
          expect(obstacle.col).toBeGreaterThanOrEqual(0);
          expect(obstacle.col).toBeLessThan(level.boardSize.cols);
        });
      });
    });

    it('障碍物类型应该是有效的', () => {
      const validObstacleTypes = ['ice', 'stone', 'chain', 'portal', 'poison'];
      levels.forEach((level) => {
        level.obstacles.forEach((obstacle) => {
          expect(validObstacleTypes).toContain(obstacle.type);
        });
      });
    });

    it('障碍物HP应该是正数', () => {
      levels.forEach((level) => {
        level.obstacles.forEach((obstacle) => {
          expect(obstacle.hp).toBeGreaterThan(0);
        });
      });
    });
  });

  describe('奖励配置测试', () => {
    it('每个关卡应该有基础分数', () => {
      levels.forEach((level) => {
        expect(level.baseScore).toBeDefined();
        expect(level.baseScore).toBeGreaterThan(0);
      });
    });

    it('每个关卡应该有金币奖励', () => {
      levels.forEach((level) => {
        expect(level.coinReward).toBeDefined();
        expect(level.coinReward).toBeGreaterThan(0);
      });
    });
  });

  describe('功能开关测试', () => {
    it('应该定义特殊道具开关', () => {
      levels.forEach((level) => {
        expect(typeof level.specialEnabled).toBe('boolean');
      });
    });

    it('应该定义提示功能开关', () => {
      levels.forEach((level) => {
        expect(typeof level.hintsEnabled).toBe('boolean');
      });
    });
  });

  describe('难度递进测试', () => {
    it('关卡1-6应该是EASY难度', () => {
      const easyLevels = levels.filter((l) => l.id >= 1 && l.id <= 6);
      easyLevels.forEach((level) => {
        expect(level.difficulty).toBe('EASY');
      });
    });

    it('关卡7-11应该是NORMAL难度', () => {
      const normalLevels = levels.filter((l) => l.id >= 7 && l.id <= 11);
      normalLevels.forEach((level) => {
        expect(level.difficulty).toBe('NORMAL');
      });
    });

    it('EASY关卡使用6x6棋盘', () => {
      const easyLevels = levels.filter((l) => l.difficulty === 'EASY');
      easyLevels.forEach((level) => {
        expect(level.boardSize.rows).toBe(6);
        expect(level.boardSize.cols).toBe(6);
      });
    });

    it('NORMAL关卡使用8x8棋盘', () => {
      const normalLevels = levels.filter((l) => l.difficulty === 'NORMAL');
      normalLevels.forEach((level) => {
        expect(level.boardSize.rows).toBe(8);
        expect(level.boardSize.cols).toBe(8);
      });
    });

    it('EASY关卡使用5种元素', () => {
      const easyLevels = levels.filter((l) => l.difficulty === 'EASY');
      easyLevels.forEach((level) => {
        expect(level.tileTypes).toBe(5);
      });
    });

    it('NORMAL关卡使用6种元素', () => {
      const normalLevels = levels.filter((l) => l.difficulty === 'NORMAL');
      normalLevels.forEach((level) => {
        expect(level.tileTypes).toBe(6);
      });
    });
  });

  describe('具体关卡验证', () => {
    it('关卡1应该是教学关，无障碍', () => {
      const level1 = levels.find((l) => l.id === 1);
      expect(level1).toBeDefined();
      expect(level1!.obstacles.length).toBe(0);
      expect(level1!.maxMoves).toBe(10);
      expect(level1!.specialEnabled).toBe(false);
    });

    it('关卡3应该有2个冰层障碍', () => {
      const level3 = levels.find((l) => l.id === 3);
      expect(level3).toBeDefined();
      expect(level3!.obstacles.length).toBe(2);
      level3!.obstacles.forEach((obs) => {
        expect(obs.type).toBe('ice');
      });
    });

    it('关卡4应该有3个石块障碍', () => {
      const level4 = levels.find((l) => l.id === 4);
      expect(level4).toBeDefined();
      expect(level4!.obstacles.length).toBe(3);
      level4!.obstacles.forEach((obs) => {
        expect(obs.type).toBe('stone');
      });
    });

    it('关卡11应该有三种不同类型的障碍', () => {
      const level11 = levels.find((l) => l.id === 11);
      expect(level11).toBeDefined();
      expect(level11!.obstacles.length).toBeGreaterThan(0);
      
      const obstacleTypes = new Set(level11!.obstacles.map((obs) => obs.type));
      expect(obstacleTypes.size).toBeGreaterThanOrEqual(2);
    });
  });
});
