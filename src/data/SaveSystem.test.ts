import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { SaveSystem, DAILY_REWARDS } from './SaveSystem';
import { DEFAULT_SAVE_DATA, type GameSaveData, type Achievement } from './types/save';

describe('SaveSystem', () => {
  let saveSystem: SaveSystem;

  beforeEach(() => {
    // 重置单例并创建新实例
    SaveSystem.reset();
    saveSystem = SaveSystem.getInstance();
    
    // 清除 localStorage
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  describe('单例模式', () => {
    it('应该返回相同的实例', () => {
      const instance1 = SaveSystem.getInstance();
      const instance2 = SaveSystem.getInstance();
      expect(instance1).toBe(instance2);
    });

    it('reset 后应该创建新实例', () => {
      const instance1 = SaveSystem.getInstance();
      SaveSystem.reset();
      const instance2 = SaveSystem.getInstance();
      expect(instance1).not.toBe(instance2);
    });
  });

  describe('save 和 load', () => {
    it('应该保存和加载游戏数据', () => {
      const testData: GameSaveData = {
        ...DEFAULT_SAVE_DATA,
        player: {
          ...DEFAULT_SAVE_DATA.player,
          name: 'TestPlayer',
          coins: 1000,
        },
      };

      const saveResult = saveSystem.save(testData);
      expect(saveResult).toBe(true);

      const loadedData = saveSystem.load();
      expect(loadedData).not.toBeNull();
      expect(loadedData?.player.name).toBe('TestPlayer');
      expect(loadedData?.player.coins).toBe(1000);
    });

    it('保存时应该更新版本号和时间戳', () => {
      const oldData: GameSaveData = {
        ...DEFAULT_SAVE_DATA,
        version: '0.0.1',
        timestamp: 1000,
      };

      saveSystem.save(oldData);
      const loadedData = saveSystem.load();

      expect(loadedData?.version).toBe('1.0.0');
      expect(loadedData?.timestamp).toBeGreaterThan(1000);
    });

    it('没有存档时 load 应该返回 null', () => {
      const loadedData = saveSystem.load();
      expect(loadedData).toBeNull();
    });

    it('loadOrDefault 应该在没有存档时返回默认数据', () => {
      const data = saveSystem.loadOrDefault();
      expect(data.player.name).toBe('Player');
      expect(data.progress.unlockedLevels).toContain(1);
    });

    it('hasSave 应该正确检测存档存在', () => {
      expect(saveSystem.hasSave()).toBe(false);
      
      saveSystem.save(DEFAULT_SAVE_DATA);
      expect(saveSystem.hasSave()).toBe(true);
    });
  });

  describe('export 和 import', () => {
    it('应该导出为 Base64 字符串', () => {
      const testData: GameSaveData = {
        ...DEFAULT_SAVE_DATA,
        player: {
          ...DEFAULT_SAVE_DATA.player,
          name: 'ExportTest',
        },
      };

      saveSystem.save(testData);
      const exported = saveSystem.export();

      expect(typeof exported).toBe('string');
      expect(exported.length).toBeGreaterThan(0);
    });

    it('导出失败时应该抛出错误', () => {
      expect(() => saveSystem.export()).toThrow('No save data to export');
    });

    it('应该导入 Base64 字符串', () => {
      const testData: GameSaveData = {
        ...DEFAULT_SAVE_DATA,
        player: {
          ...DEFAULT_SAVE_DATA.player,
          name: 'ImportTest',
          stars: 50,
        },
      };

      saveSystem.save(testData);
      const exported = saveSystem.export();

      // 清除后导入
      saveSystem.clear();
      expect(saveSystem.hasSave()).toBe(false);

      const importResult = saveSystem.import(exported);
      expect(importResult).toBe(true);

      const loadedData = saveSystem.load();
      expect(loadedData?.player.name).toBe('ImportTest');
      expect(loadedData?.player.stars).toBe(50);
    });

    it('导入无效字符串应该返回 false', () => {
      const importResult = saveSystem.import('invalid_base64');
      expect(importResult).toBe(false);
    });
  });

  describe('clear', () => {
    it('应该清除所有存档数据', () => {
      saveSystem.save(DEFAULT_SAVE_DATA);
      expect(saveSystem.hasSave()).toBe(true);

      saveSystem.clear();
      expect(saveSystem.hasSave()).toBe(false);
      expect(saveSystem.load()).toBeNull();
    });
  });

  describe('数据迁移', () => {
    it('应该将旧版本数据迁移到当前版本', () => {
      const oldData = {
        version: '0.5.0',
        timestamp: 1000,
        player: {
          name: 'OldPlayer',
          level: 10,
          stars: 25,
          coins: 500,
          playTime: 3600,
        },
        progress: {
          unlockedLevels: [1, 2, 3, 4, 5],
          levelStars: { 1: 3, 2: 2, 3: 3 },
          levelScores: { 1: 1000, 2: 2000 },
        },
        settings: {
          soundEnabled: false,
          musicEnabled: true,
          theme: 'forest',
        },
      };

      // 手动保存旧版本数据
      localStorage.setItem('match3_save_data', JSON.stringify(oldData));

      const loadedData = saveSystem.load();
      expect(loadedData?.version).toBe('1.0.0');
      expect(loadedData?.player.name).toBe('OldPlayer');
      expect(loadedData?.player.level).toBe(10);
      expect(loadedData?.settings.soundEnabled).toBe(false);
      expect(loadedData?.settings.theme).toBe('forest');
    });

    it('应该处理缺失的字段', () => {
      const incompleteData = {
        version: '0.1.0',
        player: {
          name: 'Incomplete',
        },
      };

      localStorage.setItem('match3_save_data', JSON.stringify(incompleteData));

      const loadedData = saveSystem.load();
      expect(loadedData?.player.name).toBe('Incomplete');
      expect(loadedData?.player.level).toBe(1); // 默认值
      expect(loadedData?.progress.unlockedLevels).toContain(1);
    });

    it('应该处理无效数据', () => {
      localStorage.setItem('match3_save_data', 'invalid_json');

      const loadedData = saveSystem.load();
      expect(loadedData).toBeNull();
    });

    it('应该处理 null 数据', () => {
      const migrated = (saveSystem as unknown as { migrateData: (data: unknown) => GameSaveData }).migrateData(null);
      expect(migrated.player.name).toBe('Player');
    });
  });

  describe('存储空间检查', () => {
    it('应该返回存储使用信息', () => {
      const usage = saveSystem.checkStorageUsage();
      
      expect(usage).toHaveProperty('used');
      expect(usage).toHaveProperty('total');
      expect(usage).toHaveProperty('percentage');
      
      expect(typeof usage.used).toBe('number');
      expect(typeof usage.total).toBe('number');
      expect(typeof usage.percentage).toBe('number');
      
      expect(usage.total).toBe(5 * 1024 * 1024); // 5MB
      expect(usage.percentage).toBeGreaterThanOrEqual(0);
    });
  });

  describe('登录日期更新', () => {
    it('应该更新最后登录日期', () => {
      const data = saveSystem.loadOrDefault();
      const today = new Date().toISOString().split('T')[0];

      const updated = saveSystem.updateLoginDate(data);
      
      expect(updated.stats.lastLoginDate).toBe(today);
      expect(updated.daily.lastLoginDate).toBe(today);
    });

    it('应该处理首次登录', () => {
      const data = saveSystem.loadOrDefault();
      const today = new Date().toISOString().split('T')[0];

      const updated = saveSystem.updateLoginDate(data);
      
      expect(updated.stats.firstLoginDate).toBe(today);
      expect(updated.daily.consecutiveDays).toBe(1);
    });

    it('应该增加连续登录天数', () => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      
      const data: GameSaveData = {
        ...DEFAULT_SAVE_DATA,
        daily: {
          ...DEFAULT_SAVE_DATA.daily,
          lastLoginDate: yesterday.toISOString().split('T')[0],
          consecutiveDays: 3,
        },
      };

      const updated = saveSystem.updateLoginDate(data);
      
      expect(updated.daily.consecutiveDays).toBe(4);
    });

    it('断签时应该重置连续天数', () => {
      const threeDaysAgo = new Date();
      threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
      
      const data: GameSaveData = {
        ...DEFAULT_SAVE_DATA,
        daily: {
          ...DEFAULT_SAVE_DATA.daily,
          lastLoginDate: threeDaysAgo.toISOString().split('T')[0],
          consecutiveDays: 5,
          claimedRewards: ['day1', 'day2'],
        },
      };

      const updated = saveSystem.updateLoginDate(data);
      
      expect(updated.daily.consecutiveDays).toBe(1);
      expect(updated.daily.claimedRewards).toEqual([]);
    });

    it('同一天多次登录不应该增加连续天数', () => {
      const today = new Date().toISOString().split('T')[0];
      
      const data: GameSaveData = {
        ...DEFAULT_SAVE_DATA,
        daily: {
          ...DEFAULT_SAVE_DATA.daily,
          lastLoginDate: today,
          consecutiveDays: 3,
        },
      };

      const updated = saveSystem.updateLoginDate(data);
      
      expect(updated.daily.consecutiveDays).toBe(3);
    });
  });

  describe('存档版本管理', () => {
    it('应该获取存档版本', () => {
      expect(saveSystem.getSaveVersion()).toBeNull();
      
      saveSystem.save(DEFAULT_SAVE_DATA);
      expect(saveSystem.getSaveVersion()).toBe('1.0.0');
    });
  });

  describe('复杂数据场景', () => {
    it('应该正确处理成就数据', () => {
      const achievement: Achievement = {
        id: 'test_achievement',
        name: '测试成就',
        description: '这是一个测试成就',
        target: 100,
        progress: 50,
        unlocked: false,
        reward: {
          coins: 100,
        },
        category: 'milestone',
      };

      const testData: GameSaveData = {
        ...DEFAULT_SAVE_DATA,
        achievements: [achievement],
      };

      saveSystem.save(testData);
      const loaded = saveSystem.load();

      expect(loaded?.achievements).toHaveLength(1);
      expect(loaded?.achievements[0].id).toBe('test_achievement');
      expect(loaded?.achievements[0].progress).toBe(50);
    });

    it('应该正确处理道具库存', () => {
      const testData: GameSaveData = {
        ...DEFAULT_SAVE_DATA,
        inventory: [
          { itemId: 'eraser', name: '橡皮擦', count: 3, type: 'eraser' },
          { itemId: 'bomb', name: '炸弹', count: 1, type: 'bomb' },
        ],
      };

      saveSystem.save(testData);
      const loaded = saveSystem.load();

      expect(loaded?.inventory).toHaveLength(2);
      expect(loaded?.inventory[0].count).toBe(3);
    });

    it('应该保持数据不变性', () => {
      const testData: GameSaveData = {
        ...DEFAULT_SAVE_DATA,
        player: {
          ...DEFAULT_SAVE_DATA.player,
          coins: 100,
        },
      };

      saveSystem.save(testData);
      
      // 修改原始数据
      testData.player.coins = 200;

      const loaded = saveSystem.load();
      expect(loaded?.player.coins).toBe(100); // 不应该被修改
    });
  });

  describe('每日签到系统', () => {
    describe('canCheckInToday', () => {
      it('应该允许首次签到', () => {
        const data = saveSystem.loadOrDefault();
        expect(saveSystem.canCheckInToday(data)).toBe(true);
      });

      it('同一天不应该重复签到', () => {
        const today = new Date().toISOString().split('T')[0];
        const data: GameSaveData = {
          ...DEFAULT_SAVE_DATA,
          daily: {
            ...DEFAULT_SAVE_DATA.daily,
            lastLoginDate: today,
            claimedRewards: [`daily_${today}`],
          },
        };

        expect(saveSystem.canCheckInToday(data)).toBe(false);
      });

      it('新的一天应该允许签到', () => {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        
        const data: GameSaveData = {
          ...DEFAULT_SAVE_DATA,
          daily: {
            ...DEFAULT_SAVE_DATA.daily,
            lastLoginDate: yesterday.toISOString().split('T')[0],
            claimedRewards: [`daily_${yesterday.toISOString().split('T')[0]}`],
          },
        };

        expect(saveSystem.canCheckInToday(data)).toBe(true);
      });
    });

    describe('checkIn', () => {
      it('应该成功签到并发放奖励', () => {
        const data = saveSystem.loadOrDefault();
        const result = saveSystem.checkIn(data);

        expect(result.success).toBe(true);
        expect(result.reward).toBeDefined();
        expect(result.reward?.coins).toBeGreaterThan(0);
        expect(result.data.player.coins).toBeGreaterThan(0);
        expect(result.data.daily.totalClaimed).toBe(1);
      });

      it('签到应该增加金币', () => {
        const data: GameSaveData = {
          ...DEFAULT_SAVE_DATA,
          player: {
            ...DEFAULT_SAVE_DATA.player,
            coins: 100,
          },
        };

        const result = saveSystem.checkIn(data);
        
        expect(result.success).toBe(true);
        expect(result.data.player.coins).toBe(100 + (result.reward?.coins || 0));
      });

      it('不应该重复签到', () => {
        const today = new Date().toISOString().split('T')[0];
        const data: GameSaveData = {
          ...DEFAULT_SAVE_DATA,
          daily: {
            ...DEFAULT_SAVE_DATA.daily,
            lastLoginDate: today,
            claimedRewards: [`daily_${today}`],
            consecutiveDays: 1,
            totalClaimed: 1,
          },
        };

        const result = saveSystem.checkIn(data);

        expect(result.success).toBe(false);
        expect(result.message).toContain('已经签到');
      });

      it('连续签到应该增加连续天数', () => {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        
        const data: GameSaveData = {
          ...DEFAULT_SAVE_DATA,
          daily: {
            ...DEFAULT_SAVE_DATA.daily,
            lastLoginDate: yesterday.toISOString().split('T')[0],
            consecutiveDays: 2,
            claimedRewards: [],
            totalClaimed: 2,
          },
        };

        const result = saveSystem.checkIn(data);

        expect(result.success).toBe(true);
        expect(result.data.daily.consecutiveDays).toBe(3);
      });

      it('断签后应该重置连续天数', () => {
        const threeDaysAgo = new Date();
        threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
        
        const data: GameSaveData = {
          ...DEFAULT_SAVE_DATA,
          daily: {
            ...DEFAULT_SAVE_DATA.daily,
            lastLoginDate: threeDaysAgo.toISOString().split('T')[0],
            consecutiveDays: 5,
            claimedRewards: [],
            totalClaimed: 5,
          },
        };

        const result = saveSystem.checkIn(data);

        expect(result.success).toBe(true);
        expect(result.data.daily.consecutiveDays).toBe(1);
        expect(result.data.daily.claimedRewards).toHaveLength(1);
      });

      it('应该发放道具奖励', () => {
        // 第3天有道具奖励
        const twoDaysAgo = new Date();
        twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        
        const data: GameSaveData = {
          ...DEFAULT_SAVE_DATA,
          daily: {
            ...DEFAULT_SAVE_DATA.daily,
            lastLoginDate: yesterday.toISOString().split('T')[0],
            consecutiveDays: 2,
            claimedRewards: [`daily_${twoDaysAgo.toISOString().split('T')[0]}`],
            totalClaimed: 2,
          },
        };

        const result = saveSystem.checkIn(data);

        expect(result.success).toBe(true);
        expect(result.reward?.items).toBeDefined();
        expect(result.reward?.items?.length).toBeGreaterThan(0);
        expect(result.data.inventory.length).toBeGreaterThan(0);
      });

      it('应该记录已领取的奖励ID', () => {
        const data = saveSystem.loadOrDefault();
        const today = new Date().toISOString().split('T')[0];
        
        const result = saveSystem.checkIn(data);

        expect(result.success).toBe(true);
        expect(result.data.daily.claimedRewards).toContain(`daily_${today}`);
      });
    });

    describe('getTodayRewardPreview', () => {
      it('应该返回第1天的奖励预览', () => {
        const data = saveSystem.loadOrDefault();
        const preview = saveSystem.getTodayRewardPreview(data);

        expect(preview.day).toBe(1);
        expect(preview.coins).toBe(100);
      });

      it('应该根据连续天数返回正确的奖励', () => {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        
        const data: GameSaveData = {
          ...DEFAULT_SAVE_DATA,
          daily: {
            ...DEFAULT_SAVE_DATA.daily,
            consecutiveDays: 6,
            lastLoginDate: yesterday.toISOString().split('T')[0],
          },
        };

        const preview = saveSystem.getTodayRewardPreview(data);

        expect(preview.day).toBe(7);
        expect(preview.coins).toBe(1000);
      });

      it('超过7天应该返回第7天的奖励', () => {
        const data: GameSaveData = {
          ...DEFAULT_SAVE_DATA,
          daily: {
            ...DEFAULT_SAVE_DATA.daily,
            consecutiveDays: 10,
            lastLoginDate: new Date().toISOString().split('T')[0],
          },
        };

        const preview = saveSystem.getTodayRewardPreview(data);

        expect(preview.day).toBe(7);
        expect(preview.coins).toBeGreaterThan(1000); // 包含额外奖励
      });
    });

    describe('签到奖励配置', () => {
      it('应该包含7天的奖励配置', () => {
        expect(DAILY_REWARDS).toHaveLength(7);
      });

      it('每天的奖励应该有金币', () => {
        DAILY_REWARDS.forEach((reward) => {
          expect(reward.coins).toBeGreaterThan(0);
        });
      });

      it('第7天应该有额外道具奖励', () => {
        const day7Reward = DAILY_REWARDS[6];
        expect(day7Reward.day).toBe(7);
        expect(day7Reward.items).toBeDefined();
        expect(day7Reward.items?.length).toBeGreaterThan(0);
      });
    });
  });
});
