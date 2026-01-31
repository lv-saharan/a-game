// AchievementManager - 成就系统管理器
// 负责管理所有成就的创建、进度更新和解锁
// 设计模式：单例模式（Singleton）

import type { Achievement } from '../../data/types/save';
import { EventManager } from '../utils/EventManager';
import { GameEvents } from '../types/events';

/**
 * 成就配置接口
 */
export interface AchievementConfig {
  id: string;
  name: string;
  description: string;
  target: number;
  reward: {
    coins: number;
    item?: string;
  };
  category: Achievement['category'];
}

/**
 * 成就定义集合
 * 根据游戏设计文档定义所有成就
 */
export const ACHIEVEMENT_DEFINITIONS: AchievementConfig[] = [
  // ==================== 通关成就 (milestone) ====================
  {
    id: 'milestone_novice',
    name: '新手',
    description: '通关10关',
    target: 10,
    reward: { coins: 500 },
    category: 'milestone',
  },
  {
    id: 'milestone_elite',
    name: '精英',
    description: '通关100关',
    target: 100,
    reward: { coins: 2000, item: 'bomb' },
    category: 'milestone',
  },
  {
    id: 'milestone_master',
    name: '大师',
    description: '通关300关',
    target: 300,
    reward: { coins: 5000, item: 'wand' },
    category: 'milestone',
  },

  // ==================== 连击成就 (combo) ====================
  {
    id: 'combo_10',
    name: '连连看',
    description: '达到10连击',
    target: 10,
    reward: { coins: 200 },
    category: 'combo',
  },
  {
    id: 'combo_20',
    name: '超神',
    description: '达到20连击',
    target: 20,
    reward: { coins: 500, item: 'eraser' },
    category: 'combo',
  },
  {
    id: 'combo_30',
    name: '传说',
    description: '达到30连击',
    target: 30,
    reward: { coins: 1000, item: 'extra_moves' },
    category: 'combo',
  },

  // ==================== 收集成就 (collection) ====================
  {
    id: 'collection_gem_hunter',
    name: '宝石猎人',
    description: '累计消除10000个元素',
    target: 10000,
    reward: { coins: 3000 },
    category: 'collection',
  },
  {
    id: 'collection_obstacle_buster',
    name: '障碍克星',
    description: '累计清除5000个障碍物',
    target: 5000,
    reward: { coins: 3000 },
    category: 'collection',
  },

  // ==================== 完美成就 (perfect) ====================
  {
    id: 'perfect_perfectionist',
    name: '完美主义者',
    description: '前50关全部获得3星评价',
    target: 50,
    reward: { coins: 10000 },
    category: 'perfect',
  },
  {
    id: 'perfect_master',
    name: '完美大师',
    description: '前100关全部获得3星评价',
    target: 100,
    reward: { coins: 10000 },
    category: 'perfect',
  },

  // ==================== 速度成就 (speed) ====================
  {
    id: 'speed_lightning',
    name: '闪电侠',
    description: '在10秒内通关任意关卡',
    target: 1,
    reward: { coins: 1000 },
    category: 'speed',
  },
  {
    id: 'speed_legend',
    name: '极速传说',
    description: '在5秒内通关任意关卡',
    target: 1,
    reward: { coins: 1000 },
    category: 'speed',
  },
];

/**
 * AchievementManager 类
 * 管理游戏成就系统的核心类
 */
export class AchievementManager {
  private static instance: AchievementManager | null = null;

  // 事件管理器
  private eventManager: EventManager;

  // 成就数据存储
  private achievements: Map<string, Achievement> = new Map();

  // 统计计数器
  private stats: {
    totalMatches: number;
    totalObstaclesCleared: number;
    maxCombo: number;
    levelCompletionTimes: Map<number, number>; // levelId -> completionTime(ms)
  };

  /**
   * 私有构造函数
   */
  private constructor() {
    this.eventManager = EventManager.getInstance();
    this.stats = {
      totalMatches: 0,
      totalObstaclesCleared: 0,
      maxCombo: 0,
      levelCompletionTimes: new Map(),
    };

    // 初始化成就
    this.initializeAchievements();

    // 注册事件监听
    this.registerEventListeners();
  }

  /**
   * 获取单例实例
   */
  public static getInstance(): AchievementManager {
    if (!AchievementManager.instance) {
      AchievementManager.instance = new AchievementManager();
    }
    return AchievementManager.instance;
  }

  /**
   * 重置单例（用于测试）
   */
  public static reset(): void {
    AchievementManager.instance = null;
  }

  /**
   * 初始化所有成就
   */
  private initializeAchievements(): void {
    for (const config of ACHIEVEMENT_DEFINITIONS) {
      const achievement: Achievement = {
        id: config.id,
        name: config.name,
        description: config.description,
        target: config.target,
        progress: 0,
        unlocked: false,
        reward: config.reward,
        category: config.category,
      };
      this.achievements.set(config.id, achievement);
    }
    console.log('[AchievementManager] Initialized', this.achievements.size, 'achievements');
  }

  /**
   * 注册事件监听器
   */
  private registerEventListeners(): void {
    // 监听关卡完成事件
    this.eventManager.on(GameEvents.LEVEL_COMPLETE, (data: { levelId: number; stars: number; score: number; completionTime?: number }) => {
      this.handleLevelComplete(data.levelId, data.stars, data.completionTime);
    });

    // 监听消除事件
    this.eventManager.on(GameEvents.TILE_MATCHED, (data: { count: number; combo: number }) => {
      this.handleTileMatched(data.count, data.combo);
    });

    // 监听障碍物清除事件
    this.eventManager.on(GameEvents.OBSTACLE_CLEARED, (data: { count: number }) => {
      this.handleObstacleCleared(data.count);
    });
  }

  /**
   * 处理关卡完成
   */
  private handleLevelComplete(levelId: number, _stars: number, completionTime?: number): void {
    // 更新通关成就
    this.updateProgress('milestone_novice', 1);
    this.updateProgress('milestone_elite', 1);
    this.updateProgress('milestone_master', 1);

    // 记录通关时间（用于速度成就）
    if (completionTime !== undefined) {
      this.stats.levelCompletionTimes.set(levelId, completionTime);

      // 检查速度成就
      if (completionTime <= 10000) { // 10秒
        this.unlockAchievement('speed_lightning');
      }
      if (completionTime <= 5000) { // 5秒
        this.unlockAchievement('speed_legend');
      }
    }

    // 检查完美成就（使用 stars 参数）
    void _stars;
    this.checkPerfectAchievements();
  }

  /**
   * 处理消除事件
   */
  private handleTileMatched(count: number, combo: number): void {
    // 更新总消除数
    this.stats.totalMatches += count;
    this.updateProgress('collection_gem_hunter', count);

    // 更新最大连击
    if (combo > this.stats.maxCombo) {
      this.stats.maxCombo = combo;

      // 检查连击成就
      if (combo >= 10) {
        this.unlockAchievement('combo_10');
      }
      if (combo >= 20) {
        this.unlockAchievement('combo_20');
      }
      if (combo >= 30) {
        this.unlockAchievement('combo_30');
      }
    }
  }

  /**
   * 处理障碍物清除
   */
  private handleObstacleCleared(count: number): void {
    this.stats.totalObstaclesCleared += count;
    this.updateProgress('collection_obstacle_buster', count);
  }

  /**
   * 检查完美成就
   */
  private checkPerfectAchievements(): void {
    // 这里需要从 SaveSystem 获取关卡星级数据
    // 暂时通过事件数据来检查
    // 实际实现中需要查询所有关卡的星级
  }

  /**
   * 更新成就进度
   * @param achievementId 成就ID
   * @param progress 进度增量
   */
  public updateProgress(achievementId: string, progress: number): void {
    const achievement = this.achievements.get(achievementId);
    if (!achievement || achievement.unlocked) return;

    achievement.progress = Math.min(achievement.target, achievement.progress + progress);

    // 检查是否达成
    if (achievement.progress >= achievement.target) {
      this.unlockAchievement(achievementId);
    }
  }

  /**
   * 直接设置成就进度
   * @param achievementId 成就ID
   * @param progress 进度值
   */
  public setProgress(achievementId: string, progress: number): void {
    const achievement = this.achievements.get(achievementId);
    if (!achievement || achievement.unlocked) return;

    achievement.progress = Math.min(achievement.target, Math.max(0, progress));

    if (achievement.progress >= achievement.target) {
      this.unlockAchievement(achievementId);
    }
  }

  /**
   * 解锁成就
   * @param achievementId 成就ID
   */
  public unlockAchievement(achievementId: string): void {
    const achievement = this.achievements.get(achievementId);
    if (!achievement || achievement.unlocked) return;

    achievement.unlocked = true;
    achievement.unlockedAt = Date.now();
    achievement.progress = achievement.target;

    // 发送成就解锁事件
    this.eventManager.emit(GameEvents.ACHIEVEMENT_UNLOCKED, {
      achievementId,
      achievement: { ...achievement },
    });

    console.log('[AchievementManager] Achievement unlocked:', achievement.name);
  }

  /**
   * 获取所有成就
   */
  public getAllAchievements(): Achievement[] {
    return Array.from(this.achievements.values());
  }

  /**
   * 获取特定成就
   */
  public getAchievement(achievementId: string): Achievement | undefined {
    const achievement = this.achievements.get(achievementId);
    return achievement ? { ...achievement } : undefined;
  }

  /**
   * 获取特定类别的成就
   */
  public getAchievementsByCategory(category: Achievement['category']): Achievement[] {
    return this.getAllAchievements().filter(a => a.category === category);
  }

  /**
   * 获取已解锁的成就
   */
  public getUnlockedAchievements(): Achievement[] {
    return this.getAllAchievements().filter(a => a.unlocked);
  }

  /**
   * 获取未解锁的成就
   */
  public getLockedAchievements(): Achievement[] {
    return this.getAllAchievements().filter(a => !a.unlocked);
  }

  /**
   * 检查成就是否已解锁
   */
  public isUnlocked(achievementId: string): boolean {
    const achievement = this.achievements.get(achievementId);
    return achievement?.unlocked ?? false;
  }

  /**
   * 获取成就进度
   */
  public getProgress(achievementId: string): number {
    const achievement = this.achievements.get(achievementId);
    return achievement?.progress ?? 0;
  }

  /**
   * 获取统计信息
   */
  public getStats(): {
    totalMatches: number;
    totalObstaclesCleared: number;
    maxCombo: number;
    unlockedCount: number;
    totalCount: number;
  } {
    return {
      totalMatches: this.stats.totalMatches,
      totalObstaclesCleared: this.stats.totalObstaclesCleared,
      maxCombo: this.stats.maxCombo,
      unlockedCount: this.getUnlockedAchievements().length,
      totalCount: this.achievements.size,
    };
  }

  /**
   * 从存档数据加载成就
   * @param achievements 成就数据数组
   */
  public loadAchievements(achievements: Achievement[]): void {
    for (const savedAchievement of achievements) {
      const existingAchievement = this.achievements.get(savedAchievement.id);
      if (existingAchievement) {
        // 更新进度和解锁状态
        existingAchievement.progress = savedAchievement.progress;
        existingAchievement.unlocked = savedAchievement.unlocked;
        existingAchievement.unlockedAt = savedAchievement.unlockedAt;
      }
    }
    console.log('[AchievementManager] Loaded', achievements.length, 'achievements from save');
  }

  /**
   * 导出成就数据用于存档
   */
  public exportAchievements(): Achievement[] {
    return this.getAllAchievements();
  }

  /**
   * 重置所有成就（用于测试或新游戏）
   */
  public resetAchievements(): void {
    this.achievements.clear();
    this.stats = {
      totalMatches: 0,
      totalObstaclesCleared: 0,
      maxCombo: 0,
      levelCompletionTimes: new Map(),
    };
    this.initializeAchievements();
    console.log('[AchievementManager] All achievements reset');
  }
}

export default AchievementManager;
