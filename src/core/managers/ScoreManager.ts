// ScoreManager - 分数管理器
// 负责分数计算、连击追踪、星级评价

import { EventManager } from '../utils/EventManager';
import { GameEvents } from '../types/events';
import type { Difficulty } from '../types/tile';

/**
 * 分数配置
 */
export interface ScoreConfig {
  baseScorePerTile: number;      // 每个棋子基础分数
  comboMultiplier: number;       // 连击倍率增量
  maxCombo: number;              // 最大连击数
}

/**
 * ScoreManager 类
 * 单例模式，管理游戏分数和星级
 */
export class ScoreManager {
  private static instance: ScoreManager | null = null;

  // 当前分数
  private currentScore: number = 0;

  // 目标分数（用于关卡目标）
  private targetScore: number = 0;

  // 当前连击数
  private currentCombo: number = 0;

  // 最大连击数
  private maxCombo: number = 0;

  // 配置
  private config: ScoreConfig;

  // 事件管理器
  private eventManager: EventManager;

  /**
   * 私有构造函数
   */
  private constructor(config: Partial<ScoreConfig> = {}) {
    this.config = {
      baseScorePerTile: config.baseScorePerTile ?? 10,
      comboMultiplier: config.comboMultiplier ?? 0.5,
      maxCombo: config.maxCombo ?? 10
    };
    this.eventManager = EventManager.getInstance();
    this.registerEventListeners();
  }

  /**
   * 获取单例实例
   */
  public static getInstance(config?: Partial<ScoreConfig>): ScoreManager {
    if (!ScoreManager.instance) {
      ScoreManager.instance = new ScoreManager(config);
    }
    return ScoreManager.instance;
  }

  /**
   * 重置单例（用于测试）
   */
  public static reset(): void {
    ScoreManager.instance = null;
  }

  /**
   * 注册事件监听器
   */
  private registerEventListeners(): void {
    // 监听匹配事件，自动增加分数
    this.eventManager.on(GameEvents.TILE_MATCHED, (data: { score: number; combo?: number }) => {
      this.addScore(data.score);
      if (data.combo && data.combo > 1) {
        this.incrementCombo();
      }
    });
  }

  /**
   * 设置目标分数
   */
  public setTargetScore(score: number): void {
    this.targetScore = score;
  }

  /**
   * 获取目标分数
   */
  public getTargetScore(): number {
    return this.targetScore;
  }

  /**
   * 添加分数
   */
  public addScore(amount: number): void {
    // 应用连击倍率
    const multiplier = 1 + (this.currentCombo * this.config.comboMultiplier);
    const finalAmount = Math.floor(amount * multiplier);

    this.currentScore += finalAmount;

    // 发送分数更新事件
    this.eventManager.emit(GameEvents.SCORE_UPDATED, {
      currentScore: this.currentScore,
      addedScore: finalAmount,
      targetScore: this.targetScore
    });
  }

  /**
   * 获取当前分数
   */
  public getScore(): number {
    return this.currentScore;
  }

  /**
   * 重置分数
   */
  public resetScore(): void {
    this.currentScore = 0;
    this.resetCombo();
  }

  /**
   * 增加连击数
   */
  public incrementCombo(): void {
    this.currentCombo++;
    if (this.currentCombo > this.maxCombo) {
      this.maxCombo = this.currentCombo;
    }

    // 发送连击开始/更新事件
    if (this.currentCombo === 1) {
      this.eventManager.emit(GameEvents.COMBO_STARTED, {
        combo: this.currentCombo,
        maxCombo: this.maxCombo
      });
    } else {
      this.eventManager.emit(GameEvents.COMBO_UPDATED, {
        combo: this.currentCombo,
        maxCombo: this.maxCombo
      });
    }
  }

  /**
   * 重置连击
   */
  public resetCombo(): void {
    if (this.currentCombo > 0) {
      this.eventManager.emit(GameEvents.COMBO_ENDED, {
        combo: this.currentCombo,
        maxCombo: this.maxCombo
      });
    }
    this.currentCombo = 0;
  }

  /**
   * 获取当前连击数
   */
  public getCombo(): number {
    return this.currentCombo;
  }

  /**
   * 获取最大连击数
   */
  public getMaxCombo(): number {
    return this.maxCombo;
  }

  /**
   * 计算星级评价
   * @param remainingMoves - 剩余步数
   * @param maxMoves - 最大步数
   * @param difficulty - 难度等级
   * @returns 星级（1-3）
   */
  public calculateStars(
    remainingMoves: number,
    maxMoves: number,
    difficulty: Difficulty
  ): number {
    if (maxMoves === 0) return 1;

    const remainingPercentage = (remainingMoves / maxMoves) * 100;

    // 根据难度计算星级标准
    let threeStarThreshold: number;
    let twoStarThreshold: number;

    switch (difficulty) {
      case 'EASY':
        threeStarThreshold = 30;
        twoStarThreshold = 15;
        break;
      case 'NORMAL':
        threeStarThreshold = 50;
        twoStarThreshold = 20;
        break;
      case 'HARD':
      case 'VERY_HARD':
      case 'NIGHTMARE':
        threeStarThreshold = 40;
        twoStarThreshold = 25;
        break;
      default:
        threeStarThreshold = 30;
        twoStarThreshold = 15;
    }

    if (remainingPercentage >= threeStarThreshold) {
      return 3;
    } else if (remainingPercentage >= twoStarThreshold) {
      return 2;
    } else {
      return 1;
    }
  }

  /**
   * 检查是否达到目标分数
   */
  public isTargetReached(): boolean {
    return this.targetScore > 0 && this.currentScore >= this.targetScore;
  }

  /**
   * 获取进度百分比
   */
  public getProgressPercentage(): number {
    if (this.targetScore === 0) return 0;
    return Math.min(100, (this.currentScore / this.targetScore) * 100);
  }
}
