import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { SaveSystem } from '../../data/SaveSystem';
import { EventManager } from '../../core/utils/EventManager';
import { GameEvents } from '../../core/types/events';
import type { Achievement, InventoryItem, PlayerStats, DailyRewardData } from '../../data/types/save';
import type { LevelProgress } from '../../data/types/level';

/**
 * SaveStore 状态接口
 * 管理游戏进度、玩家数据、成就、道具库存等
 */
export interface SaveStoreState {
  // 玩家信息
  playerName: string;
  currentLevel: number;
  totalStars: number;
  coins: number;
  playTime: number;

  // 关卡进度
  unlockedLevels: number[];
  levelStars: Record<number, number>;
  levelScores: Record<number, number>;
  levelProgress: Record<number, LevelProgress>;
  bestCombinations: Record<number, number>;

  // 成就系统
  achievements: Achievement[];

  // 道具库存
  inventory: InventoryItem[];

  // 每日签到
  daily: DailyRewardData;

  // 统计数据
  stats: PlayerStats;

  // 操作方法
  setPlayerName: (name: string) => void;
  setCurrentLevel: (level: number) => void;
  addCoins: (amount: number) => void;
  spendCoins: (amount: number) => boolean;
  addPlayTime: (seconds: number) => void;

  // 关卡相关
  unlockLevel: (levelId: number) => void;
  isLevelUnlocked: (levelId: number) => boolean;
  recordLevelComplete: (levelId: number, stars: number, score: number) => void;
  getLevelStars: (levelId: number) => number;
  getLevelScore: (levelId: number) => number;

  // 成就相关
  updateAchievementProgress: (achievementId: string, progress: number) => void;
  unlockAchievement: (achievementId: string) => void;
  isAchievementUnlocked: (achievementId: string) => boolean;
  getAchievementProgress: (achievementId: string) => number;

  // 道具相关
  addInventoryItem: (item: InventoryItem) => void;
  removeInventoryItem: (itemId: string, count?: number) => boolean;
  getInventoryItem: (itemId: string) => InventoryItem | undefined;
  useItem: (itemId: string) => boolean;

  // 每日签到
  claimDailyReward: (rewardId: string) => void;
  isDailyRewardClaimed: (rewardId: string) => boolean;
  updateLoginDate: () => void;

  // 统计相关
  updateStats: (updates: Partial<PlayerStats>) => void;
  recordMatch: (combo: number) => void;
  recordLevelStart: () => void;
  recordLevelEnd: (completed: boolean) => void;

  // 数据同步
  syncFromSaveSystem: () => void;
  syncToSaveSystem: () => void;
  reset: () => void;
}

/**
 * 默认初始状态
 */
const defaultState = {
  playerName: 'Player',
  currentLevel: 1,
  totalStars: 0,
  coins: 0,
  playTime: 0,
  unlockedLevels: [1],
  levelStars: {},
  levelScores: {},
  levelProgress: {},
  bestCombinations: {},
  achievements: [],
  inventory: [],
  daily: {
    lastLoginDate: '',
    consecutiveDays: 0,
    claimedRewards: [],
    totalClaimed: 0,
  },
  stats: {
    totalPlayTime: 0,
    totalLevelsCompleted: 0,
    totalMatches: 0,
    maxCombo: 0,
    totalScore: 0,
    averageStars: 0,
    firstLoginDate: '',
    lastLoginDate: '',
  },
};

/**
 * SaveStore - 游戏进度状态管理
 * 使用 Zustand + persist 中间件实现状态持久化
 */
export const useSaveStore = create<SaveStoreState>()(
  persist(
    (set, get) => ({
      ...defaultState,

      /**
       * 设置玩家名称
       */
      setPlayerName: (name: string) => {
        set({ playerName: name });
        get().syncToSaveSystem();
      },

      /**
       * 设置当前关卡
       */
      setCurrentLevel: (level: number) => {
        set({ currentLevel: level });
        get().syncToSaveSystem();
      },

      /**
       * 添加金币
       */
      addCoins: (amount: number) => {
        if (amount <= 0) return;
        set((state) => ({ coins: state.coins + amount }));
        get().syncToSaveSystem();
      },

      /**
       * 消费金币
       * @returns 是否消费成功
       */
      spendCoins: (amount: number) => {
        if (amount <= 0) return false;
        const state = get();
        if (state.coins < amount) return false;
        
        set({ coins: state.coins - amount });
        get().syncToSaveSystem();
        return true;
      },

      /**
       * 添加游戏时长
       */
      addPlayTime: (seconds: number) => {
        if (seconds <= 0) return;
        set((state) => ({ playTime: state.playTime + seconds }));
        get().syncToSaveSystem();
      },

      /**
       * 解锁关卡
       */
      unlockLevel: (levelId: number) => {
        set((state) => {
          if (state.unlockedLevels.includes(levelId)) return state;
          return {
            unlockedLevels: [...state.unlockedLevels, levelId].sort((a, b) => a - b),
          };
        });
        get().syncToSaveSystem();
      },

      /**
       * 检查关卡是否已解锁
       */
      isLevelUnlocked: (levelId: number) => {
        return get().unlockedLevels.includes(levelId);
      },

      /**
       * 记录关卡完成
       */
      recordLevelComplete: (levelId: number, stars: number, score: number) => {
        set((state) => {
          const newLevelStars = { ...state.levelStars, [levelId]: Math.max(stars, state.levelStars[levelId] || 0) };
          const newLevelScores = { ...state.levelScores, [levelId]: Math.max(score, state.levelScores[levelId] || 0) };
          
          // 计算总星数
          const totalStars = Object.values(newLevelStars).reduce((sum, s) => sum + s, 0);
          
          // 解锁下一关
          const nextLevel = levelId + 1;
          const newUnlockedLevels = state.unlockedLevels.includes(nextLevel)
            ? state.unlockedLevels
            : [...state.unlockedLevels, nextLevel].sort((a, b) => a - b);

          return {
            levelStars: newLevelStars,
            levelScores: newLevelScores,
            totalStars,
            unlockedLevels: newUnlockedLevels,
            currentLevel: nextLevel,
            stats: {
              ...state.stats,
              totalLevelsCompleted: state.stats.totalLevelsCompleted + 1,
              totalScore: state.stats.totalScore + score,
            },
          };
        });
        get().syncToSaveSystem();
      },

      /**
       * 获取关卡星级
       */
      getLevelStars: (levelId: number) => {
        return get().levelStars[levelId] || 0;
      },

      /**
       * 获取关卡最高分
       */
      getLevelScore: (levelId: number) => {
        return get().levelScores[levelId] || 0;
      },

      /**
       * 更新成就进度
       */
      updateAchievementProgress: (achievementId: string, progress: number) => {
        set((state) => {
          const achievement = state.achievements.find((a) => a.id === achievementId);
          
          if (achievement) {
            // 更新现有成就
            const updatedAchievements = state.achievements.map((a) =>
              a.id === achievementId
                ? { ...a, progress: Math.min(progress, a.target), unlocked: progress >= a.target }
                : a
            );
            return { achievements: updatedAchievements };
          } else {
            // 创建新成就（需要在其他地方定义成就模板）
            return state;
          }
        });
        get().syncToSaveSystem();
      },

      /**
       * 解锁成就
       */
      unlockAchievement: (achievementId: string) => {
        set((state) => {
          const updatedAchievements = state.achievements.map((a) =>
            a.id === achievementId
              ? { ...a, unlocked: true, unlockedAt: Date.now(), progress: a.target }
              : a
          );
          return { achievements: updatedAchievements };
        });
        get().syncToSaveSystem();
      },

      /**
       * 检查成就是否已解锁
       */
      isAchievementUnlocked: (achievementId: string) => {
        const achievement = get().achievements.find((a) => a.id === achievementId);
        return achievement?.unlocked || false;
      },

      /**
       * 获取成就进度
       */
      getAchievementProgress: (achievementId: string) => {
        const achievement = get().achievements.find((a) => a.id === achievementId);
        return achievement?.progress || 0;
      },

      /**
       * 添加道具到库存
       */
      addInventoryItem: (item: InventoryItem) => {
        set((state) => {
          const existingItem = state.inventory.find((i) => i.itemId === item.itemId);
          
          if (existingItem) {
            // 增加现有道具数量
            const updatedInventory = state.inventory.map((i) =>
              i.itemId === item.itemId ? { ...i, count: i.count + item.count } : i
            );
            return { inventory: updatedInventory };
          } else {
            // 添加新道具
            return { inventory: [...state.inventory, item] };
          }
        });
        get().syncToSaveSystem();
      },

      /**
       * 从库存移除道具
       */
      removeInventoryItem: (itemId: string, count: number = 1) => {
        const state = get();
        const item = state.inventory.find((i) => i.itemId === itemId);
        
        if (!item || item.count < count) return false;

        set((state) => {
          const updatedInventory = state.inventory
            .map((i) => (i.itemId === itemId ? { ...i, count: i.count - count } : i))
            .filter((i) => i.count > 0);
          return { inventory: updatedInventory };
        });
        
        get().syncToSaveSystem();
        return true;
      },

      /**
       * 获取库存道具
       */
      getInventoryItem: (itemId: string) => {
        return get().inventory.find((i) => i.itemId === itemId);
      },

      /**
       * 使用道具
       */
      useItem: (itemId: string) => {
        return get().removeInventoryItem(itemId, 1);
      },

      /**
       * 领取每日奖励
       */
      claimDailyReward: (rewardId: string) => {
        set((state) => ({
          daily: {
            ...state.daily,
            claimedRewards: [...state.daily.claimedRewards, rewardId],
            totalClaimed: state.daily.totalClaimed + 1,
          },
        }));
        get().syncToSaveSystem();
      },

      /**
       * 检查每日奖励是否已领取
       */
      isDailyRewardClaimed: (rewardId: string) => {
        return get().daily.claimedRewards.includes(rewardId);
      },

      /**
       * 更新登录日期
       */
      updateLoginDate: () => {
        const saveSystem = SaveSystem.getInstance();
        const currentData = saveSystem.loadOrDefault();
        const updatedData = saveSystem.updateLoginDate(currentData);
        
        set({
          daily: updatedData.daily,
          stats: updatedData.stats,
        });
        
        get().syncToSaveSystem();
      },

      /**
       * 更新统计数据
       */
      updateStats: (updates: Partial<PlayerStats>) => {
        set((state) => ({
          stats: { ...state.stats, ...updates },
        }));
        get().syncToSaveSystem();
      },

      /**
       * 记录消除操作
       */
      recordMatch: (combo: number) => {
        set((state) => ({
          stats: {
            ...state.stats,
            totalMatches: state.stats.totalMatches + 1,
            maxCombo: Math.max(state.stats.maxCombo, combo),
          },
        }));
        get().syncToSaveSystem();
      },

      /**
       * 记录关卡开始
       */
      recordLevelStart: () => {
        // 可以在这里记录关卡开始时间等
        get().syncToSaveSystem();
      },

      /**
       * 记录关卡结束
       */
      recordLevelEnd: (completed: boolean) => {
        if (completed) {
          set((state) => ({
            stats: {
              ...state.stats,
              totalLevelsCompleted: state.stats.totalLevelsCompleted + 1,
            },
          }));
        }
        get().syncToSaveSystem();
      },

      /**
       * 从 SaveSystem 同步数据到 store
       */
      syncFromSaveSystem: () => {
        const saveSystem = SaveSystem.getInstance();
        const data = saveSystem.load();
        
        if (data) {
          set({
            playerName: data.player.name,
            currentLevel: data.player.level,
            totalStars: data.player.stars,
            coins: data.player.coins,
            playTime: data.player.playTime,
            unlockedLevels: data.progress.unlockedLevels,
            levelStars: data.progress.levelStars,
            levelScores: data.progress.levelScores,
            levelProgress: data.progress.levelProgress,
            bestCombinations: data.progress.bestCombinations,
            achievements: data.achievements,
            inventory: data.inventory,
            daily: data.daily,
            stats: data.stats,
          });
        }
      },

      /**
       * 从 store 同步数据到 SaveSystem
       */
      syncToSaveSystem: () => {
        const state = get();
        const saveSystem = SaveSystem.getInstance();
        
        const data = saveSystem.loadOrDefault();
        
        data.player.name = state.playerName;
        data.player.level = state.currentLevel;
        data.player.stars = state.totalStars;
        data.player.coins = state.coins;
        data.player.playTime = state.playTime;
        
        data.progress.unlockedLevels = state.unlockedLevels;
        data.progress.levelStars = state.levelStars;
        data.progress.levelScores = state.levelScores;
        data.progress.levelProgress = state.levelProgress;
        data.progress.bestCombinations = state.bestCombinations;
        
        data.achievements = state.achievements;
        data.inventory = state.inventory;
        data.daily = state.daily;
        data.stats = state.stats;
        
        saveSystem.save(data);
      },

      /**
       * 重置所有数据
       */
      reset: () => {
        set(defaultState);
        const saveSystem = SaveSystem.getInstance();
        saveSystem.clear();
      },
    }),
    {
      name: 'match3-save-store',
      storage: createJSONStorage(() => localStorage),
      // 只持久化部分字段，避免与 SaveSystem 重复保存
      partialize: (state) => ({
        playerName: state.playerName,
        currentLevel: state.currentLevel,
        totalStars: state.totalStars,
        coins: state.coins,
        playTime: state.playTime,
        unlockedLevels: state.unlockedLevels,
        levelStars: state.levelStars,
        levelScores: state.levelScores,
        levelProgress: state.levelProgress,
        bestCombinations: state.bestCombinations,
        achievements: state.achievements,
        inventory: state.inventory,
        daily: state.daily,
        stats: state.stats,
      }),
    }
  )
);

/**
 * 初始化 SaveStore 事件监听
 * 监听 Phaser 游戏事件，同步更新状态
 */
export function initSaveStoreEventListeners(): () => void {
  const eventManager = EventManager.getInstance();
  const store = useSaveStore.getState();

  // 监听关卡完成事件
  const unsubscribeLevelComplete = eventManager.on(
    GameEvents.LEVEL_COMPLETE,
    (data: { levelId: number; stars: number; score: number }) => {
      store.recordLevelComplete(data.levelId, data.stars, data.score);
    }
  );

  // 监听分数更新事件
  const unsubscribeScoreUpdate = eventManager.on(
    GameEvents.SCORE_UPDATED,
    (_data: { score: number; totalScore: number }) => {
      // 分数已在 recordLevelComplete 中处理
      // 这里可以添加额外的逻辑
    }
  );

  // 监听消除事件
  const unsubscribeTileMatched = eventManager.on(
    GameEvents.TILE_MATCHED,
    (data: { combo: number }) => {
      store.recordMatch(data.combo);
    }
  );

  // 监听连击开始事件
  const unsubscribeComboStart = eventManager.on(GameEvents.COMBO_STARTED, () => {
    // 可以在这里添加连击开始时的逻辑
  });

  // 返回取消订阅函数
  return () => {
    unsubscribeLevelComplete();
    unsubscribeScoreUpdate();
    unsubscribeTileMatched();
    unsubscribeComboStart();
  };
}

/**
 * 获取解锁的下一关
 */
export function getNextUnlockedLevel(currentLevel: number, unlockedLevels: number[]): number {
  const sorted = [...unlockedLevels].sort((a, b) => a - b);
  const currentIndex = sorted.indexOf(currentLevel);
  
  if (currentIndex >= 0 && currentIndex < sorted.length - 1) {
    return sorted[currentIndex + 1];
  }
  
  return sorted[sorted.length - 1] || 1;
}

/**
 * 计算平均星级
 */
export function calculateAverageStars(levelStars: Record<number, number>): number {
  const stars = Object.values(levelStars);
  if (stars.length === 0) return 0;
  
  const total = stars.reduce((sum, s) => sum + s, 0);
  return Math.round((total / stars.length) * 10) / 10;
}
