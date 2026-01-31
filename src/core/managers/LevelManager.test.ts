// LevelManager 单元测试

import { describe, it, expect, beforeEach } from 'vitest';
import { LevelManager } from './LevelManager';

describe('LevelManager', () => {
  let levelManager: LevelManager;

  beforeEach(() => {
    LevelManager.reset();
    levelManager = LevelManager.getInstance();
  });

  describe('单例模式', () => {
    it('应该返回同一个实例', () => {
      const instance1 = LevelManager.getInstance();
      const instance2 = LevelManager.getInstance();
      
      expect(instance1).toBe(instance2);
    });

    it('reset 后应该创建新实例', () => {
      const instance1 = LevelManager.getInstance();
      LevelManager.reset();
      const instance2 = LevelManager.getInstance();
      
      expect(instance1).not.toBe(instance2);
    });
  });

  describe('关卡解锁', () => {
    it('前 20 关应该默认解锁', () => {
      expect(levelManager.isLevelUnlocked(1)).toBe(true);
      expect(levelManager.isLevelUnlocked(10)).toBe(true);
      expect(levelManager.isLevelUnlocked(20)).toBe(true);
    });

    it('第 21 关应该默认锁定', () => {
      expect(levelManager.isLevelUnlocked(21)).toBe(false);
    });

    it('应该能解锁关卡', () => {
      // 模拟有足够的星星
      levelManager.recordLevelComplete(1, 3, 1000, 5);
      levelManager.recordLevelComplete(2, 3, 1000, 5);
      levelManager.recordLevelComplete(3, 3, 1000, 5);
      
      const result = levelManager.unlockLevel(21);
      expect(result).toBe(true);
      expect(levelManager.isLevelUnlocked(21)).toBe(true);
    });

    it('解锁已解锁的关卡应该返回 false', () => {
      const result = levelManager.unlockLevel(1);
      expect(result).toBe(false);
    });
  });

  describe('当前关卡', () => {
    it('默认当前关卡应该是 1', () => {
      expect(levelManager.getCurrentLevel()).toBe(1);
    });

    it('应该能设置当前关卡', () => {
      levelManager.setCurrentLevel(5);
      expect(levelManager.getCurrentLevel()).toBe(5);
    });

    it('不能设置未解锁的关卡为当前关卡', () => {
      expect(() => levelManager.setCurrentLevel(100)).toThrow();
    });
  });

  describe('关卡完成记录', () => {
    it('应该能记录关卡完成', () => {
      levelManager.recordLevelComplete(1, 3, 1000, 5);
      
      const progress = levelManager.getLevelProgress(1);
      expect(progress).not.toBeNull();
      expect(progress?.stars).toBe(3);
      expect(progress?.highScore).toBe(1000);
      expect(progress?.isCompleted).toBe(true);
    });

    it('完成关卡应该自动解锁下一关', () => {
      levelManager.recordLevelComplete(1, 3, 1000, 5);
      
      expect(levelManager.isLevelUnlocked(2)).toBe(true);
    });

    it('记录更高分数应该更新最高分', () => {
      levelManager.recordLevelComplete(1, 2, 1000, 5);
      levelManager.recordLevelComplete(1, 3, 1500, 3);
      
      const progress = levelManager.getLevelProgress(1);
      expect(progress?.highScore).toBe(1500);
      expect(progress?.stars).toBe(3);
    });

    it('记录更低分数不应该更新最高分', () => {
      levelManager.recordLevelComplete(1, 3, 1500, 5);
      levelManager.recordLevelComplete(1, 2, 1000, 3);
      
      const progress = levelManager.getLevelProgress(1);
      expect(progress?.highScore).toBe(1500);
    });
  });

  describe('总星数', () => {
    it('初始总星数应该为 0', () => {
      expect(levelManager.getTotalStars()).toBe(0);
    });

    it('完成关卡应该增加总星数', () => {
      levelManager.recordLevelComplete(1, 3, 1000, 5);
      expect(levelManager.getTotalStars()).toBe(3);
    });

    it('重复完成同一关卡不应该重复计算星星', () => {
      levelManager.recordLevelComplete(1, 2, 1000, 5);
      levelManager.recordLevelComplete(1, 3, 1500, 3);
      
      // 2 -> 3，只增加了 1 颗星
      expect(levelManager.getTotalStars()).toBe(3);
    });
  });

  describe('已解锁关卡列表', () => {
    it('应该能获取已解锁关卡列表', () => {
      const unlocked = levelManager.getUnlockedLevels();
      expect(unlocked.length).toBeGreaterThan(0);
      expect(unlocked).toContain(1);
    });

    it('应该能获取已解锁关卡数量', () => {
      const count = levelManager.getUnlockedCount();
      expect(count).toBeGreaterThan(0);
    });
  });

  describe('下一个锁定关卡', () => {
    it('应该能获取下一个锁定关卡', () => {
      const nextLocked = levelManager.getNextLockedLevel();
      // 默认解锁了第1关，所以下一关是第2关
      expect(nextLocked).toBe(2);
    });
  });

  describe('存档导入导出', () => {
    it('应该能导出存档数据', () => {
      levelManager.recordLevelComplete(1, 3, 1000, 5);
      
      const saveData = levelManager.exportForSave();
      expect(saveData.unlockedLevels).toContain(1);
      expect(saveData.levelStars[1]).toBe(3);
      expect(saveData.levelScores[1]).toBe(1000);
    });

    it('应该能从存档数据恢复', () => {
      const saveData = {
        unlockedLevels: [1, 2, 3],
        levelStars: { 1: 3, 2: 2, 3: 1 },
        levelScores: { 1: 1000, 2: 800, 3: 500 }
      };
      
      levelManager.restoreFromSave(
        saveData.unlockedLevels,
        saveData.levelStars,
        saveData.levelScores
      );
      
      expect(levelManager.isLevelUnlocked(3)).toBe(true);
      expect(levelManager.getTotalStars()).toBe(6); // 3 + 2 + 1
    });
  });
});
