// 存档数据类型定义

import type { LevelProgress, DailyChallengeConfig } from './level';
import type { ThemeId } from './theme';

/**
 * 存档版本号
 */
export const SAVE_VERSION = '1.0.0';

/**
 * 成就接口
 */
export interface Achievement {
  id: string;              // 成就唯一标识
  name: string;            // 成就名称
  description: string;     // 成就描述
  target: number;          // 达成目标值
  progress: number;        // 当前进度
  unlocked: boolean;       // 是否已解锁
  unlockedAt?: number;     // 解锁时间戳
  reward: {
    coins: number;         // 奖励金币
    item?: string;         // 奖励道具（可选）
  };
  category: 'milestone' | 'combo' | 'collection' | 'speed' | 'perfect'; // 成就类型
}

/**
 * 道具库存项
 */
export interface InventoryItem {
  itemId: string;          // 道具ID
  name: string;            // 道具名称
  count: number;           // 数量
  type: 'eraser' | 'wand' | 'bomb' | 'extra_moves'; // 道具类型
}

/**
 * 游戏设置
 */
export interface GameSettings {
  soundEnabled: boolean;   // 音效开关
  musicEnabled: boolean;   // 背景音乐开关
  effectsEnabled: boolean; // 特效开关
  vibrationEnabled: boolean; // 震动开关（移动端）
  language: string;        // 语言设置
  theme: ThemeId;          // 主题设置
  showHints: boolean;      // 是否显示提示
}

/**
 * 玩家统计
 */
export interface PlayerStats {
  totalPlayTime: number;   // 总游戏时长（秒）
  totalLevelsCompleted: number; // 总通关数
  totalMatches: number;    // 总消除数
  maxCombo: number;        // 最高连击
  totalScore: number;      // 累计分数
  averageStars: number;    // 平均星级
  firstLoginDate: string;  // 首次登录日期
  lastLoginDate: string;   // 最后登录日期
}

/**
 * 每日签到数据
 */
export interface DailyRewardData {
  lastLoginDate: string;   // 最后登录日期（YYYY-MM-DD）
  consecutiveDays: number; // 连续签到天数
  claimedRewards: string[]; // 已领取的奖励ID列表
  totalClaimed: number;    // 累计签到次数
}

/**
 * 游戏存档数据主接口
 */
export interface GameSaveData {
  version: string;         // 存档版本号
  timestamp: number;       // 最后保存时间戳
  
  // 玩家信息
  player: {
    name: string;          // 玩家名称
    level: number;         // 当前进行到的关卡
    stars: number;         // 总星数
    coins: number;         // 金币数量
    playTime: number;      // 游戏总时长（秒）
  };
  
  // 关卡进度
  progress: {
    unlockedLevels: number[];      // 已解锁关卡ID列表
    levelStars: Record<number, number>;    // 每关获得的星级
    levelScores: Record<number, number>;   // 每关最高分
    levelProgress: Record<number, LevelProgress>; // 详细关卡进度
    bestCombinations: Record<number, number>; // 每关最佳连击
  };
  
  // 游戏设置
  settings: GameSettings;
  
  // 成就系统
  achievements: Achievement[];
  
  // 道具库存
  inventory: InventoryItem[];
  
  // 每日签到
  daily: DailyRewardData;
  
  // 每日挑战
  dailyChallenge: DailyChallengeConfig;
  
  // 统计数据
  stats: PlayerStats;
}

/**
 * 存档导出/导入格式
 */
export interface SaveExportData {
  version: string;
  exportedAt: number;
  data: GameSaveData;
  checksum: string;        // 数据校验和（可选，用于验证完整性）
}

/**
 * 默认存档数据（新玩家初始数据）
 */
export const DEFAULT_SAVE_DATA: GameSaveData = {
  version: SAVE_VERSION,
  timestamp: Date.now(),
  player: {
    name: 'Player',
    level: 1,
    stars: 0,
    coins: 0,
    playTime: 0
  },
  progress: {
    unlockedLevels: [1],
    levelStars: {},
    levelScores: {},
    levelProgress: {},
    bestCombinations: {}
  },
  settings: {
    soundEnabled: true,
    musicEnabled: true,
    effectsEnabled: true,
    vibrationEnabled: true,
    language: 'zh-CN',
    theme: 'classic',
    showHints: true
  },
  achievements: [],
  inventory: [],
  daily: {
    lastLoginDate: '',
    consecutiveDays: 0,
    claimedRewards: [],
    totalClaimed: 0
  },
  dailyChallenge: {
    date: '',
    levelId: 0,
    bonusReward: 0,
    isCompleted: false
  },
  stats: {
    totalPlayTime: 0,
    totalLevelsCompleted: 0,
    totalMatches: 0,
    maxCombo: 0,
    totalScore: 0,
    averageStars: 0,
    firstLoginDate: '',
    lastLoginDate: ''
  }
};
