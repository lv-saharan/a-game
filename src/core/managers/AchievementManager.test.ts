import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { AchievementManager, ACHIEVEMENT_DEFINITIONS } from './AchievementManager';
import { EventManager } from '../utils/EventManager';
import { GameEvents } from '../types/events';
import type { Achievement } from '../../data/types/save';

describe('AchievementManager', () => {
  let achievementManager: AchievementManager;
  let eventManager: EventManager;

  beforeEach(() => {
    // 重置单例
    AchievementManager.reset();
    // 创建新实例
    achievementManager = AchievementManager.getInstance();
    eventManager = EventManager.getInstance();
  });

  afterEach(() => {
    AchievementManager.reset();
  });

  describe('单例模式', () => {
    it('应该返回相同的实例', () => {
      const instance1 = AchievementManager.getInstance();
      const instance2 = AchievementManager.getInstance();
      expect(instance1).toBe(instance2);
    });

    it('reset 后应该创建新实例', () => {
      const instance1 = AchievementManager.getInstance();
      AchievementManager.reset();
      const instance2 = AchievementManager.getInstance();
      expect(instance1).not.toBe(instance2);
    });
  });

  describe('成就初始化', () => {
    it('应该初始化所有成就定义', () => {
      const achievements = achievementManager.getAllAchievements();
      expect(achievements.length).toBe(ACHIEVEMENT_DEFINITIONS.length);
    });

    it('所有成就初始状态应该为未解锁', () => {
      const achievements = achievementManager.getAllAchievements();
      for (const achievement of achievements) {
        expect(achievement.unlocked).toBe(false);
        expect(achievement.progress).toBe(0);
      }
    });

    it('应该正确设置成就属性', () => {
      const achievement = achievementManager.getAchievement('milestone_novice');
      expect(achievement).toBeDefined();
      expect(achievement?.name).toBe('新手');
      expect(achievement?.target).toBe(10);
      expect(achievement?.category).toBe('milestone');
    });
  });

  describe('进度更新', () => {
    it('应该更新成就进度', () => {
      achievementManager.updateProgress('milestone_novice', 5);
      const progress = achievementManager.getProgress('milestone_novice');
      expect(progress).toBe(5);
    });

    it('进度不应该超过目标值', () => {
      achievementManager.updateProgress('milestone_novice', 15);
      const progress = achievementManager.getProgress('milestone_novice');
      expect(progress).toBe(10); // 目标值是10
    });

    it('已解锁的成就不应该再更新进度', () => {
      achievementManager.unlockAchievement('milestone_novice');
      achievementManager.updateProgress('milestone_novice', 5);
      const progress = achievementManager.getProgress('milestone_novice');
      expect(progress).toBe(10); // 保持目标值
    });

    it('setProgress 应该直接设置进度值', () => {
      achievementManager.setProgress('milestone_novice', 7);
      const progress = achievementManager.getProgress('milestone_novice');
      expect(progress).toBe(7);
    });

    it('setProgress 不应该为负数', () => {
      achievementManager.setProgress('milestone_novice', -5);
      const progress = achievementManager.getProgress('milestone_novice');
      expect(progress).toBe(0);
    });
  });

  describe('成就解锁', () => {
    it('应该解锁成就', () => {
      achievementManager.unlockAchievement('milestone_novice');
      const isUnlocked = achievementManager.isUnlocked('milestone_novice');
      expect(isUnlocked).toBe(true);
    });

    it('解锁成就应该设置解锁时间', () => {
      achievementManager.unlockAchievement('milestone_novice');
      const achievement = achievementManager.getAchievement('milestone_novice');
      expect(achievement?.unlockedAt).toBeDefined();
      expect(typeof achievement?.unlockedAt).toBe('number');
    });

    it('解锁成就应该设置进度为最大值', () => {
      achievementManager.unlockAchievement('milestone_novice');
      const progress = achievementManager.getProgress('milestone_novice');
      expect(progress).toBe(10);
    });

    it('重复解锁不应该报错', () => {
      achievementManager.unlockAchievement('milestone_novice');
      achievementManager.unlockAchievement('milestone_novice');
      const isUnlocked = achievementManager.isUnlocked('milestone_novice');
      expect(isUnlocked).toBe(true);
    });

    it('进度达到目标值时应该自动解锁', () => {
      achievementManager.setProgress('milestone_novice', 10);
      const isUnlocked = achievementManager.isUnlocked('milestone_novice');
      expect(isUnlocked).toBe(true);
    });
  });

  describe('成就查询', () => {
    it('应该按类别获取成就', () => {
      const milestoneAchievements = achievementManager.getAchievementsByCategory('milestone');
      expect(milestoneAchievements.length).toBe(3);
      for (const achievement of milestoneAchievements) {
        expect(achievement.category).toBe('milestone');
      }
    });

    it('应该获取已解锁的成就', () => {
      achievementManager.unlockAchievement('milestone_novice');
      achievementManager.unlockAchievement('combo_10');
      const unlocked = achievementManager.getUnlockedAchievements();
      expect(unlocked.length).toBe(2);
    });

    it('应该获取未解锁的成就', () => {
      achievementManager.unlockAchievement('milestone_novice');
      const locked = achievementManager.getLockedAchievements();
      expect(locked.length).toBe(ACHIEVEMENT_DEFINITIONS.length - 1);
    });

    it('获取不存在的成就应该返回 undefined', () => {
      const achievement = achievementManager.getAchievement('non_existent');
      expect(achievement).toBeUndefined();
    });

    it('isUnlocked 对不存在的成就应该返回 false', () => {
      const isUnlocked = achievementManager.isUnlocked('non_existent');
      expect(isUnlocked).toBe(false);
    });
  });

  describe('事件监听', () => {
    it('应该监听关卡完成事件', () => {
      eventManager.emit(GameEvents.LEVEL_COMPLETE, {
        levelId: 1,
        stars: 3,
        score: 1000,
        completionTime: 5000,
      });

      // 验证通关成就进度已更新
      const progress = achievementManager.getProgress('milestone_novice');
      expect(progress).toBeGreaterThan(0);
    });

    it('应该监听消除事件并更新连击成就', () => {
      eventManager.emit(GameEvents.TILE_MATCHED, {
        count: 5,
        combo: 10,
      });

      const isUnlocked = achievementManager.isUnlocked('combo_10');
      expect(isUnlocked).toBe(true);
    });

    it('应该监听消除事件并更新收集成就', () => {
      eventManager.emit(GameEvents.TILE_MATCHED, {
        count: 100,
        combo: 1,
      });

      const progress = achievementManager.getProgress('collection_gem_hunter');
      expect(progress).toBe(100);
    });

    it('应该监听障碍物清除事件', () => {
      eventManager.emit(GameEvents.OBSTACLE_CLEARED, {
        count: 50,
      });

      const progress = achievementManager.getProgress('collection_obstacle_buster');
      expect(progress).toBe(50);
    });

    it('快速通关应该解锁速度成就', () => {
      eventManager.emit(GameEvents.LEVEL_COMPLETE, {
        levelId: 1,
        stars: 3,
        score: 1000,
        completionTime: 8000, // 8秒
      });

      const isUnlocked = achievementManager.isUnlocked('speed_lightning');
      expect(isUnlocked).toBe(true);
    });

    it('极速通关应该解锁极速传说成就', () => {
      eventManager.emit(GameEvents.LEVEL_COMPLETE, {
        levelId: 1,
        stars: 3,
        score: 1000,
        completionTime: 3000, // 3秒
      });

      const isUnlocked = achievementManager.isUnlocked('speed_legend');
      expect(isUnlocked).toBe(true);
    });

    it('解锁成就时应该发送 ACHIEVEMENT_UNLOCKED 事件', () => {
      const emitSpy = vi.spyOn(eventManager, 'emit');
      
      achievementManager.unlockAchievement('milestone_novice');

      expect(emitSpy).toHaveBeenCalledWith(
        GameEvents.ACHIEVEMENT_UNLOCKED,
        expect.objectContaining({
          achievementId: 'milestone_novice',
        })
      );
    });
  });

  describe('存档导入导出', () => {
    it('应该导出所有成就数据', () => {
      achievementManager.setProgress('milestone_novice', 5);
      achievementManager.unlockAchievement('combo_10');

      const exported = achievementManager.exportAchievements();
      expect(exported.length).toBe(ACHIEVEMENT_DEFINITIONS.length);

      const noviceAchievement = exported.find(a => a.id === 'milestone_novice');
      expect(noviceAchievement?.progress).toBe(5);

      const comboAchievement = exported.find(a => a.id === 'combo_10');
      expect(comboAchievement?.unlocked).toBe(true);
    });

    it('应该从存档加载成就数据', () => {
      const savedAchievements: Achievement[] = [
        {
          id: 'milestone_novice',
          name: '新手',
          description: '通关10关',
          target: 10,
          progress: 7,
          unlocked: false,
          reward: { coins: 500 },
          category: 'milestone',
        },
        {
          id: 'combo_10',
          name: '连连看',
          description: '达到10连击',
          target: 10,
          progress: 10,
          unlocked: true,
          unlockedAt: Date.now(),
          reward: { coins: 200 },
          category: 'combo',
        },
      ];

      achievementManager.loadAchievements(savedAchievements);

      const noviceProgress = achievementManager.getProgress('milestone_novice');
      expect(noviceProgress).toBe(7);

      const isComboUnlocked = achievementManager.isUnlocked('combo_10');
      expect(isComboUnlocked).toBe(true);
    });

    it('加载不存在的成就ID不应该报错', () => {
      const savedAchievements: Achievement[] = [
        {
          id: 'non_existent_achievement',
          name: '不存在',
          description: '测试',
          target: 1,
          progress: 1,
          unlocked: true,
          reward: { coins: 100 },
          category: 'milestone',
        },
      ];

      expect(() => {
        achievementManager.loadAchievements(savedAchievements);
      }).not.toThrow();
    });
  });

  describe('统计信息', () => {
    it('应该返回正确的统计信息', () => {
      const stats = achievementManager.getStats();
      
      expect(stats.totalCount).toBe(ACHIEVEMENT_DEFINITIONS.length);
      expect(stats.unlockedCount).toBe(0);
      expect(stats.totalMatches).toBe(0);
      expect(stats.totalObstaclesCleared).toBe(0);
      expect(stats.maxCombo).toBe(0);
    });

    it('解锁成就后统计应该更新', () => {
      achievementManager.unlockAchievement('milestone_novice');
      achievementManager.unlockAchievement('combo_10');

      const stats = achievementManager.getStats();
      expect(stats.unlockedCount).toBe(2);
    });
  });

  describe('重置功能', () => {
    it('应该重置所有成就', () => {
      achievementManager.setProgress('milestone_novice', 5);
      achievementManager.unlockAchievement('combo_10');

      achievementManager.resetAchievements();

      const progress = achievementManager.getProgress('milestone_novice');
      expect(progress).toBe(0);

      const isUnlocked = achievementManager.isUnlocked('combo_10');
      expect(isUnlocked).toBe(false);
    });

    it('重置后应该保留成就定义', () => {
      achievementManager.resetAchievements();
      
      const achievements = achievementManager.getAllAchievements();
      expect(achievements.length).toBe(ACHIEVEMENT_DEFINITIONS.length);
    });
  });

  describe('成就定义常量', () => {
    it('应该包含所有预期的成就', () => {
      const ids = ACHIEVEMENT_DEFINITIONS.map(a => a.id);
      
      expect(ids).toContain('milestone_novice');
      expect(ids).toContain('milestone_elite');
      expect(ids).toContain('milestone_master');
      expect(ids).toContain('combo_10');
      expect(ids).toContain('combo_20');
      expect(ids).toContain('combo_30');
      expect(ids).toContain('collection_gem_hunter');
      expect(ids).toContain('collection_obstacle_buster');
      expect(ids).toContain('perfect_perfectionist');
      expect(ids).toContain('perfect_master');
      expect(ids).toContain('speed_lightning');
      expect(ids).toContain('speed_legend');
    });

    it('每个成就应该有正确的奖励配置', () => {
      for (const definition of ACHIEVEMENT_DEFINITIONS) {
        expect(definition.reward.coins).toBeGreaterThan(0);
        expect(definition.category).toBeDefined();
      }
    });
  });
});
