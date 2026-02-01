// LevelManager - 关卡管理器
// 负责关卡加载、解锁逻辑、进度跟踪

import type { LevelConfig, LevelProgress } from '../../data/types/level';

/**
 * 关卡解锁配置
 */
export interface LevelUnlockConfig {
  freeLevels: number;           // 免费关卡数量（默认20）
  starsPerUnlock: number;       // 每颗星解锁的关卡数（默认1）
}

/**
 * LevelManager 类
 * 单例模式，管理关卡加载和解锁
 */
export class LevelManager {
  private static instance: LevelManager | null = null;

  // 当前关卡ID
  private currentLevelId: number = 1;

  // 已解锁关卡列表
  private unlockedLevels: Set<number> = new Set([1]);

  // 关卡进度记录
  private levelProgress: Map<number, LevelProgress> = new Map();

  // 总星数
  private totalStars: number = 0;

  // 解锁配置
  private unlockConfig: LevelUnlockConfig;

  /**
   * 私有构造函数
   */
  private constructor(config: Partial<LevelUnlockConfig> = {}) {
    this.unlockConfig = {
      freeLevels: config.freeLevels ?? 20,
      starsPerUnlock: config.starsPerUnlock ?? 1
    };
  }

  /**
   * 获取单例实例
   */
  public static getInstance(config?: Partial<LevelUnlockConfig>): LevelManager {
    if (!LevelManager.instance) {
      LevelManager.instance = new LevelManager(config);
    }
    return LevelManager.instance;
  }

  /**
   * 重置单例（用于测试）
   */
  public static reset(): void {
    LevelManager.instance = null;
  }

  /**
   * 加载关卡配置
   * @param levelId - 关卡ID
   * @returns 关卡配置（异步加载）
   */
  public async loadLevel(levelId: number): Promise<LevelConfig | null> {
    // 检查关卡是否解锁
    if (!this.isLevelUnlocked(levelId)) {
      console.warn(`Level ${levelId} is locked`);
      return null;
    }

    try {
      // 使用fetch加载关卡配置（避免Vite动态导入JSON的问题）
      const response = await fetch(`/src/data/config/levels/level${levelId}.json`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const levelConfig = await response.json() as LevelConfig;
      return levelConfig;
    } catch (error) {
      console.error(`Failed to load level ${levelId}:`, error);
      return null;
    }
  }

  /**
   * 检查关卡是否解锁
   */
  public isLevelUnlocked(levelId: number): boolean {
    // 前 N 关免费
    if (levelId <= this.unlockConfig.freeLevels) {
      return true;
    }

    // 检查是否在已解锁列表中
    return this.unlockedLevels.has(levelId);
  }

  /**
   * 解锁关卡
   */
  public unlockLevel(levelId: number): boolean {
    if (this.unlockedLevels.has(levelId)) {
      return false; // 已解锁
    }

    // 检查是否有足够的星星解锁
    const requiredStars = this.calculateRequiredStars(levelId);
    if (this.totalStars < requiredStars) {
      console.warn(`Not enough stars to unlock level ${levelId}. Required: ${requiredStars}, Have: ${this.totalStars}`);
      return false;
    }

    this.unlockedLevels.add(levelId);
    return true;
  }

  /**
   * 计算解锁关卡所需的星星数
   */
  private calculateRequiredStars(levelId: number): number {
    if (levelId <= this.unlockConfig.freeLevels) {
      return 0;
    }

    // 超过免费关卡的部分需要星星
    const levelsBeyondFree = levelId - this.unlockConfig.freeLevels;
    return levelsBeyondFree * this.unlockConfig.starsPerUnlock;
  }

  /**
   * 设置当前关卡
   */
  public setCurrentLevel(levelId: number): void {
    if (this.isLevelUnlocked(levelId)) {
      this.currentLevelId = levelId;
    } else {
      throw new Error(`Level ${levelId} is not unlocked`);
    }
  }

  /**
   * 获取当前关卡ID
   */
  public getCurrentLevel(): number {
    return this.currentLevelId;
  }

  /**
   * 记录关卡完成
   */
  public recordLevelComplete(
    levelId: number,
    stars: number,
    score: number,
    remainingMoves: number
  ): void {
    const existingProgress = this.levelProgress.get(levelId);

    const progress: LevelProgress = {
      levelId,
      isUnlocked: true,
      stars: Math.max(stars, existingProgress?.stars ?? 0),
      highScore: Math.max(score, existingProgress?.highScore ?? 0),
      attempts: (existingProgress?.attempts ?? 0) + 1,
      bestMoves: existingProgress?.bestMoves
        ? Math.min(remainingMoves, existingProgress.bestMoves)
        : remainingMoves,
      isCompleted: true
    };

    this.levelProgress.set(levelId, progress);

    // 更新总星数
    const previousStars = existingProgress?.stars ?? 0;
    this.totalStars += Math.max(0, stars - previousStars);

    // 自动解锁下一关
    const nextLevelId = levelId + 1;
    if (!this.unlockedLevels.has(nextLevelId)) {
      this.unlockLevel(nextLevelId);
    }
  }

  /**
   * 获取关卡进度
   */
  public getLevelProgress(levelId: number): LevelProgress | null {
    return this.levelProgress.get(levelId) ?? null;
  }

  /**
   * 获取所有已解锁关卡
   */
  public getUnlockedLevels(): number[] {
    return Array.from(this.unlockedLevels).sort((a, b) => a - b);
  }

  /**
   * 获取总星数
   */
  public getTotalStars(): number {
    return this.totalStars;
  }

  /**
   * 获取已解锁关卡数量
   */
  public getUnlockedCount(): number {
    return this.unlockedLevels.size;
  }

  /**
   * 获取下一个未解锁关卡
   */
  public getNextLockedLevel(): number | null {
    const unlocked = this.getUnlockedLevels();
    const maxUnlocked = Math.max(...unlocked, 0);
    const nextLevel = maxUnlocked + 1;

    // 假设最大500关
    if (nextLevel <= 500) {
      return nextLevel;
    }
    return null;
  }

  /**
   * 从存档数据恢复
   */
  public restoreFromSave(
    unlockedLevels: number[],
    levelStars: Record<number, number>,
    levelScores: Record<number, number>
  ): void {
    // 恢复已解锁关卡
    this.unlockedLevels = new Set(unlockedLevels);

    // 恢复关卡进度
    for (const [levelIdStr, stars] of Object.entries(levelStars)) {
      const levelId = parseInt(levelIdStr, 10);
      const score = levelScores[levelId] ?? 0;

      this.levelProgress.set(levelId, {
        levelId,
        isUnlocked: true,
        stars,
        highScore: score,
        attempts: 1,
        bestMoves: 0,
        isCompleted: stars > 0
      });
    }

    // 重新计算总星数
    this.totalStars = Object.values(levelStars).reduce((sum, stars) => sum + stars, 0);
  }

  /**
   * 导出存档数据
   */
  public exportForSave(): {
    unlockedLevels: number[];
    levelStars: Record<number, number>;
    levelScores: Record<number, number>;
  } {
    const levelStars: Record<number, number> = {};
    const levelScores: Record<number, number> = {};

    for (const [levelId, progress] of this.levelProgress) {
      levelStars[levelId] = progress.stars;
      levelScores[levelId] = progress.highScore;
    }

    return {
      unlockedLevels: this.getUnlockedLevels(),
      levelStars,
      levelScores
    };
  }
}
