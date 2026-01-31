// 关卡数据类型定义

import type { TileType, Difficulty } from '@core/types/tile';

/**
 * 关卡目标类型
 */
export enum GoalType {
  SCORE = 'score',       // 分数目标
  COLLECT = 'collect',   // 收集特定元素
  CLEAR_OBSTACLE = 'clear_obstacle', // 清除障碍物
  SPECIAL_TASK = 'special_task'      // 特殊任务（如移动物品到底部）
}

/**
 * 关卡目标配置
 */
export interface Goal {
  type: GoalType;
  target: number;           // 目标数量/分数
  tileType?: TileType;      // 收集目标时的元素类型
  obstacleType?: string;    // 清除障碍物时的障碍类型
  description: string;      // 目标描述（用于UI显示）
}

/**
 * 障碍物配置
 */
export interface ObstacleConfig {
  type: 'ice' | 'stone' | 'chain' | 'portal' | 'poison';
  row: number;
  col: number;
  hp: number;              // 破除所需的消除次数
}

/**
 * 关卡配置接口
 */
export interface LevelConfig {
  id: number;              // 关卡ID（1-500）
  name: string;            // 关卡名称
  difficulty: Difficulty;  // 难度等级
  description?: string;    // 关卡描述/提示
  
  // 棋盘配置
  boardSize: {
    rows: number;          // 行数（6-9）
    cols: number;          // 列数（6-9）
  };
  
  // 元素配置
  tileTypes: number;       // 元素种类数（5-7）
  availableTiles: TileType[]; // 本关可用的元素类型
  
  // 障碍物配置
  obstacles: ObstacleConfig[];
  
  // 目标配置
  goal: Goal;
  
  // 限制配置
  maxMoves: number;        // 最大步数
  timeLimit?: number;      // 时间限制（秒，限时关卡用）
  
  // 特殊配置
  specialEnabled: boolean; // 是否允许生成特殊道具
  hintsEnabled: boolean;   // 是否启用提示功能
  
  // 奖励配置
  baseScore: number;       // 基础分数（用于星级计算）
  coinReward: number;      // 通关金币奖励
}

/**
 * 关卡进度数据
 */
export interface LevelProgress {
  levelId: number;
  isUnlocked: boolean;     // 是否已解锁
  stars: number;           // 获得的星级（0-3）
  highScore: number;       // 最高分数
  attempts: number;        // 尝试次数
  bestMoves: number;       // 最少步数通关
  isCompleted: boolean;    // 是否已完成
}

/**
 * 章节配置
 */
export interface ChapterConfig {
  id: number;
  name: string;
  description: string;
  levelRange: [number, number]; // 包含的起始和结束关卡ID
  unlockRequirement: {
    type: 'stars' | 'level' | 'none';
    value: number;         // 需要的星星数或关卡ID
  };
  theme: string;           // 章节主题（影响背景和元素外观）
}

/**
 * 每日挑战配置
 */
export interface DailyChallengeConfig {
  date: string;            // 日期（YYYY-MM-DD）
  levelId: number;         // 挑战关卡ID
  bonusReward: number;     // 额外奖励金币
  isCompleted: boolean;    // 是否已完成
}
