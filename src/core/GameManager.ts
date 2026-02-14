// GameManager - 游戏总控制器
// 负责协调所有管理器，控制游戏流程
// 设计模式：单例模式（Singleton）

import Phaser from 'phaser';
import { EventManager } from './utils/EventManager';
import { ScoreManager } from './managers/ScoreManager';
import { LevelManager } from './managers/LevelManager';
import { AudioManager } from './managers/AudioManager';
import { AchievementManager } from './managers/AchievementManager';
import { SaveSystem } from '../data/SaveSystem';
import { GameStateMachine } from './states/GameStateMachine';
import { Board } from './Board';
import { Match3Engine } from './Match3Engine';
import { GameEvents } from './types/events';
import { ObstacleType, Difficulty } from './types/tile';
import type { LevelConfig } from '../data/types/level';
import { GoalType } from '../data/types/level';

/**
 * 游戏状态枚举
 */
export enum GameStatus {
  IDLE = 'idle', // 空闲状态
  PLAYING = 'playing', // 游戏进行中
  PAUSED = 'paused', // 游戏暂停
  LEVEL_COMPLETE = 'level_complete', // 关卡完成
  LEVEL_FAILED = 'level_failed', // 关卡失败
}

/**
 * 游戏配置接口
 */
export interface GameConfig {
  maxUndoSteps: number; // 最大撤销步数
  autoSave: boolean; // 是否自动保存
}

/**
 * 当前关卡状态
 */
export interface CurrentLevelState {
  levelId: number;
  config: LevelConfig | null;
  remainingMoves: number;
  maxMoves: number;
  board: Board | null;
  engine: Match3Engine | null;
  // 收集的棋子数量（按类型统计）
  collectedTiles: Map<string, number>;
  // 清除的障碍物数量
  obstaclesCleared: number;
}

/**
 * GameManager 类
 * 游戏总控制器，协调所有管理器和游戏流程
 */
export class GameManager {
  private static instance: GameManager | null = null;

  // Phaser 场景引用
  private scene: Phaser.Scene | null = null;

  // 管理器引用
  private eventManager: EventManager;
  private scoreManager: ScoreManager;
  private levelManager: LevelManager;
  private audioManager: AudioManager;
  private achievementManager: AchievementManager;
  private saveSystem: SaveSystem;

  // 游戏状态机
  private stateMachine: GameStateMachine | null = null;

  // 当前游戏状态
  private gameStatus: GameStatus = GameStatus.IDLE;

  // 当前关卡状态
  private currentLevel: CurrentLevelState = {
    levelId: 0,
    config: null,
    remainingMoves: 0,
    maxMoves: 0,
    board: null,
    engine: null,
    collectedTiles: new Map(),
    obstaclesCleared: 0,
  };

  // 游戏配置
  private config: GameConfig;

  // 游戏开始时间（用于计算游戏时长）
  private levelStartTime: number = 0;

  // 事件取消订阅函数数组
  private unsubscribeFunctions: Array<() => void> = [];

  /**
   * 私有构造函数
   */
  private constructor(scene?: Phaser.Scene, config?: Partial<GameConfig>) {
    this.scene = scene ?? null;
    this.config = {
      maxUndoSteps: config?.maxUndoSteps ?? 50,
      autoSave: config?.autoSave ?? true,
    };

    // 初始化所有管理器
    this.eventManager = EventManager.getInstance();
    this.scoreManager = ScoreManager.getInstance();
    this.levelManager = LevelManager.getInstance();
    this.audioManager = AudioManager.getInstance();
    this.achievementManager = AchievementManager.getInstance();
    this.saveSystem = SaveSystem.getInstance();

    // 如果提供了场景，设置音频管理器的场景
    if (this.scene) {
      this.audioManager.setScene(this.scene);
    }

    // 注册事件监听器
    this.registerEventListeners();

    // 加载存档数据
    this.loadSaveData();
  }

  /**
   * 获取单例实例
   * @param scene - Phaser 场景（首次调用时需要）
   * @param config - 游戏配置（可选）
   */
  public static getInstance(scene?: Phaser.Scene, config?: Partial<GameConfig>): GameManager {
    if (!GameManager.instance) {
      if (!scene) {
        throw new Error('GameManager: Scene is required for first initialization');
      }
      GameManager.instance = new GameManager(scene, config);
    } else if (scene) {
      // 如果提供了新场景，更新场景引用
      GameManager.instance.scene = scene;
      GameManager.instance.audioManager.setScene(scene);
    }
    return GameManager.instance;
  }

  /**
   * 重置单例（用于测试）
   */
  public static reset(): void {
    if (GameManager.instance) {
      // 清理事件监听器
      GameManager.instance.cleanup();
      GameManager.instance = null;
    }
  }

  /**
   * 注册事件监听器
   */
  private registerEventListeners(): void {
    // 监听关卡完成事件
    const unsubLevelComplete = this.eventManager.on(GameEvents.LEVEL_COMPLETE, () => {
      this.handleLevelComplete();
    });
    this.unsubscribeFunctions.push(unsubLevelComplete);

    // 监听关卡失败事件
    const unsubLevelFailed = this.eventManager.on(GameEvents.LEVEL_FAILED, () => {
      this.handleLevelFailed();
    });
    this.unsubscribeFunctions.push(unsubLevelFailed);

    // 监听步数消耗事件（棋子交换后）
    const unsubTileSwapped = this.eventManager.on(
      GameEvents.TILE_SWAPPED,
      (data: { isValid: boolean }) => {
        if (data.isValid && this.gameStatus === GameStatus.PLAYING) {
          this.consumeMove();
        }
      }
    );
    this.unsubscribeFunctions.push(unsubTileSwapped);

    // 监听棋子消除事件，追踪收集目标
    const unsubTileMatched = this.eventManager.on(
      GameEvents.TILE_MATCHED,
      (data: {
        positions: Array<{ row: number; col: number }>;
        score: number;
        collectedTiles?: Record<string, number>;
      }) => {
        if (this.gameStatus === GameStatus.PLAYING && data.collectedTiles) {
          // 追踪收集的棋子类型
          for (const [tileType, count] of Object.entries(data.collectedTiles)) {
            const currentCount = this.currentLevel.collectedTiles.get(tileType) || 0;
            this.currentLevel.collectedTiles.set(tileType, currentCount + count);
          }
        }
      }
    );
    this.unsubscribeFunctions.push(unsubTileMatched);

    // 监听障碍物清除事件
    const unsubObstacleDestroyed = this.eventManager.on(GameEvents.OBSTACLE_DESTROYED, () => {
      if (this.gameStatus === GameStatus.PLAYING) {
        this.currentLevel.obstaclesCleared++;
      }
    });
    this.unsubscribeFunctions.push(unsubObstacleDestroyed);
  }

  /**
   * 清理事件监听器
   */
  private cleanup(): void {
    // 取消所有事件订阅
    for (const unsubscribe of this.unsubscribeFunctions) {
      unsubscribe();
    }
    this.unsubscribeFunctions = [];

    // 停止状态机
    if (this.stateMachine) {
      this.stateMachine.stop();
      this.stateMachine = null;
    }
  }

  /**
   * 加载存档数据
   */
  private loadSaveData(): void {
    const saveData = this.saveSystem.loadOrDefault();

    // 恢复关卡进度
    if (saveData.progress.unlockedLevels.length > 0) {
      this.levelManager.restoreFromSave(
        saveData.progress.unlockedLevels,
        saveData.progress.levelStars,
        saveData.progress.levelScores
      );
    }

    // 加载成就数据
    if (saveData.achievements && saveData.achievements.length > 0) {
      this.achievementManager.loadAchievements(saveData.achievements);
    }

    // 更新登录日期
    const updatedData = this.saveSystem.updateLoginDate(saveData);
    this.saveSystem.save(updatedData);
  }

  /**
   * 保存游戏数据
   */
  public saveGame(): boolean {
    const saveData = this.saveSystem.loadOrDefault();

    // 更新玩家信息
    saveData.player.level = this.levelManager.getCurrentLevel();
    saveData.player.stars = this.levelManager.getTotalStars();

    // 更新关卡进度
    const levelProgress = this.levelManager.exportForSave();
    saveData.progress.unlockedLevels = levelProgress.unlockedLevels;
    saveData.progress.levelStars = levelProgress.levelStars;
    saveData.progress.levelScores = levelProgress.levelScores;

    // 更新成就数据
    saveData.achievements = this.achievementManager.exportAchievements();

    // 更新统计
    saveData.stats.totalPlayTime += this.getCurrentLevelPlayTime();

    return this.saveSystem.save(saveData);
  }

  // ==================== 游戏流程控制 ====================

  /**
   * 开始关卡
   * @param levelId - 关卡ID
   */
  public async startLevel(levelId: number): Promise<boolean> {
    // 检查关卡是否解锁
    if (!this.levelManager.isLevelUnlocked(levelId)) {
      console.warn(`[GameManager] Level ${levelId} is locked`);
      return false;
    }

    // 加载关卡配置
    const levelConfig = await this.levelManager.loadLevel(levelId);
    if (!levelConfig) {
      console.error(`[GameManager] Failed to load level ${levelId}`);
      return false;
    }

    // 清理上一关卡
    this.cleanupLevel();

    // 设置当前关卡
    this.currentLevel.levelId = levelId;
    this.currentLevel.config = levelConfig;
    this.currentLevel.maxMoves = levelConfig.maxMoves;
    this.currentLevel.remainingMoves = levelConfig.maxMoves;

    // 设置当前关卡到 LevelManager
    this.levelManager.setCurrentLevel(levelId);

    // 重置分数管理器
    this.scoreManager.resetScore();
    if (levelConfig.goal.type === 'score') {
      this.scoreManager.setTargetScore(levelConfig.goal.target);
    }

    // 创建棋盘
    this.currentLevel.board = new Board(levelConfig.boardSize.rows, levelConfig.boardSize.cols);

    // 填充初始棋子（使用无初始匹配算法，必须在添加障碍物之前）
    this.currentLevel.board.fillWithoutMatches();

    // 创建匹配引擎
    this.currentLevel.engine = new Match3Engine(this.currentLevel.board);

    // 添加障碍物
    if (levelConfig.obstacles && levelConfig.obstacles.length > 0) {
      for (const obstacle of levelConfig.obstacles) {
        // 将字符串类型转换为 ObstacleType 枚举
        const obstacleType = ObstacleType[obstacle.type.toUpperCase() as keyof typeof ObstacleType];
        this.currentLevel.board.addObstacle(obstacle.row, obstacle.col, obstacleType, obstacle.hp);
      }
    }

    // 初始化状态机
    if (this.scene) {
      this.stateMachine = new GameStateMachine({
        engine: this.currentLevel.engine,
        board: this.currentLevel.board,
        eventManager: this.eventManager,
        specialEnabled: levelConfig.specialEnabled,
      });
      this.stateMachine.start();
    }

    // 记录开始时间
    this.levelStartTime = Date.now();

    // 更新游戏状态
    this.gameStatus = GameStatus.PLAYING;

    // 播放背景音乐
    this.audioManager.playBgm('game_bgm');

    // 发送关卡开始事件
    this.eventManager.emit(GameEvents.LEVEL_START, {
      levelId,
      maxMoves: levelConfig.maxMoves,
      goal: levelConfig.goal,
    });

    console.log(`[GameManager] Level ${levelId} started`);
    return true;
  }

  /**
   * 暂停游戏
   */
  public pauseGame(): void {
    if (this.gameStatus !== GameStatus.PLAYING) {
      return;
    }

    this.gameStatus = GameStatus.PAUSED;

    // 暂停场景
    if (this.scene) {
      this.scene.scene.pause();
    }

    // 暂停音频
    this.audioManager.pauseBgm();

    // 发送暂停事件
    this.eventManager.emit(GameEvents.LEVEL_PAUSE, {
      levelId: this.currentLevel.levelId,
    });

    console.log('[GameManager] Game paused');
  }

  /**
   * 恢复游戏
   */
  public resumeGame(): void {
    if (this.gameStatus !== GameStatus.PAUSED) {
      return;
    }

    this.gameStatus = GameStatus.PLAYING;

    // 恢复场景
    if (this.scene) {
      this.scene.scene.resume();
    }

    // 恢复音频
    this.audioManager.resumeBgm();

    // 发送恢复事件
    this.eventManager.emit(GameEvents.LEVEL_RESUME, {
      levelId: this.currentLevel.levelId,
    });

    console.log('[GameManager] Game resumed');
  }

  /**
   * 结束关卡
   * @param success - 是否成功完成
   */
  public endLevel(success: boolean): void {
    if (success) {
      this.handleLevelComplete();
    } else {
      this.handleLevelFailed();
    }
  }

  /**
   * 处理关卡完成
   */
  private handleLevelComplete(): void {
    if (this.gameStatus !== GameStatus.PLAYING) {
      return;
    }

    this.gameStatus = GameStatus.LEVEL_COMPLETE;

    // 计算星级
    const difficulty = this.currentLevel.config?.difficulty ?? 'NORMAL';
    const stars = this.scoreManager.calculateStars(
      this.currentLevel.remainingMoves,
      this.currentLevel.maxMoves,
      difficulty as Difficulty
    );

    // 记录关卡完成
    this.levelManager.recordLevelComplete(
      this.currentLevel.levelId,
      stars,
      this.scoreManager.getScore(),
      this.currentLevel.remainingMoves
    );

    // 保存游戏
    if (this.config.autoSave) {
      this.saveGame();
    }

    // 停止背景音乐
    this.audioManager.stopBgm();

    // 播放胜利音效
    this.audioManager.playSfx('level_complete');

    // 计算通关时间（用于速度成就）
    const completionTime = Date.now() - this.levelStartTime;

    // 发送关卡完成事件
    this.eventManager.emit(GameEvents.LEVEL_COMPLETE, {
      levelId: this.currentLevel.levelId,
      stars,
      score: this.scoreManager.getScore(),
      remainingMoves: this.currentLevel.remainingMoves,
      completionTime,
    });

    console.log(`[GameManager] Level ${this.currentLevel.levelId} completed with ${stars} stars`);
  }

  /**
   * 处理关卡失败
   */
  private handleLevelFailed(): void {
    if (this.gameStatus !== GameStatus.PLAYING) {
      return;
    }

    this.gameStatus = GameStatus.LEVEL_FAILED;

    // 停止背景音乐
    this.audioManager.stopBgm();

    // 播放失败音效
    this.audioManager.playSfx('level_failed');

    // 发送关卡失败事件
    this.eventManager.emit(GameEvents.LEVEL_FAILED, {
      levelId: this.currentLevel.levelId,
      score: this.scoreManager.getScore(),
    });

    console.log(`[GameManager] Level ${this.currentLevel.levelId} failed`);
  }

  /**
   * 清理关卡资源
   */
  private cleanupLevel(): void {
    // 停止状态机
    if (this.stateMachine) {
      this.stateMachine.stop();
      this.stateMachine = null;
    }

    // 清理棋盘
    if (this.currentLevel.board) {
      this.currentLevel.board.clear();
      this.currentLevel.board = null;
    }

    // 清理引擎
    this.currentLevel.engine = null;

    // 重置当前关卡状态
    this.currentLevel = {
      levelId: 0,
      config: null,
      remainingMoves: 0,
      maxMoves: 0,
      board: null,
      engine: null,
      collectedTiles: new Map(),
      obstaclesCleared: 0,
    };

    this.levelStartTime = 0;
  }

  // ==================== 游戏操作 ====================

  /**
   * 消耗一步
   */
  private consumeMove(): void {
    if (this.currentLevel.remainingMoves > 0) {
      this.currentLevel.remainingMoves--;

      // 发出步数更新事件
      this.eventManager.emit(GameEvents.MOVES_UPDATED, {
        remainingMoves: this.currentLevel.remainingMoves,
        maxMoves: this.currentLevel.maxMoves,
        consumed: 1,
      });

      // 检查步数是否用完
      if (this.currentLevel.remainingMoves === 0) {
        // 检查是否达到目标
        if (this.checkLevelGoal()) {
          this.handleLevelComplete();
        } else {
          this.handleLevelFailed();
        }
      }
    }
  }

  /**
   * 检查关卡目标是否达成
   */
  private checkLevelGoal(): boolean {
    if (!this.currentLevel.config) {
      return false;
    }

    const goal = this.currentLevel.config.goal;

    switch (goal.type) {
      case GoalType.SCORE:
        return this.scoreManager.isTargetReached();

      case GoalType.COLLECT:
        // 检查是否收集了足够的指定类型棋子
        if (goal.tileType) {
          const collected = this.currentLevel.collectedTiles.get(goal.tileType) || 0;
          return collected >= goal.target;
        }
        return false;

      case GoalType.CLEAR_OBSTACLE:
        // 检查是否清除了足够的障碍物
        // 目标可以指定特定类型或所有障碍物
        if (this.currentLevel.board) {
          if (goal.obstacleType) {
            // 特定类型障碍物：检查该类型是否全部清除
            const obstacles = this.currentLevel.board.getAllObstacles();
            const remainingOfType = obstacles.filter(
              (o) => o.type.toLowerCase() === goal.obstacleType!.toLowerCase() && !o.isDestroyed
            );
            return remainingOfType.length === 0;
          } else {
            // 所有障碍物：检查是否全部清除
            return !this.currentLevel.board.hasActiveObstacles();
          }
        }
        return false;

      default:
        return false;
    }
  }

  /**
   * 获取当前关卡游戏时长（秒）
   */
  private getCurrentLevelPlayTime(): number {
    if (this.levelStartTime === 0) {
      return 0;
    }
    return Math.floor((Date.now() - this.levelStartTime) / 1000);
  }

  // ==================== Getter 方法 ====================

  /**
   * 获取当前游戏状态
   */
  public getGameStatus(): GameStatus {
    return this.gameStatus;
  }

  /**
   * 获取当前关卡ID
   */
  public getCurrentLevelId(): number {
    return this.currentLevel.levelId;
  }

  /**
   * 获取当前关卡配置
   */
  public getCurrentLevelConfig(): LevelConfig | null {
    return this.currentLevel.config;
  }

  /**
   * 获取剩余步数
   */
  public getRemainingMoves(): number {
    return this.currentLevel.remainingMoves;
  }

  /**
   * 获取最大步数
   */
  public getMaxMoves(): number {
    return this.currentLevel.maxMoves;
  }

  /**
   * 获取当前棋盘
   */
  public getBoard(): Board | null {
    return this.currentLevel.board;
  }

  /**
   * 获取匹配引擎
   */
  public getEngine(): Match3Engine | null {
    return this.currentLevel.engine;
  }

  /**
   * 获取状态机
   */
  public getStateMachine(): GameStateMachine | null {
    return this.stateMachine;
  }

  /**
   * 获取分数管理器
   */
  public getScoreManager(): ScoreManager {
    return this.scoreManager;
  }

  /**
   * 获取关卡管理器
   */
  public getLevelManager(): LevelManager {
    return this.levelManager;
  }

  /**
   * 获取音频管理器
   */
  public getAudioManager(): AudioManager {
    return this.audioManager;
  }

  /**
   * 获取存档系统
   */
  public getSaveSystem(): SaveSystem {
    return this.saveSystem;
  }

  /**
   * 获取事件管理器
   */
  public getEventManager(): EventManager {
    return this.eventManager;
  }

  /**
   * 获取当前分数
   */
  public getCurrentScore(): number {
    return this.scoreManager.getScore();
  }

  /**
   * 获取目标分数
   */
  public getTargetScore(): number {
    return this.scoreManager.getTargetScore();
  }

  /**
   * 检查是否正在游戏中
   */
  public isPlaying(): boolean {
    return this.gameStatus === GameStatus.PLAYING;
  }

  /**
   * 检查游戏是否暂停
   */
  public isPaused(): boolean {
    return this.gameStatus === GameStatus.PAUSED;
  }

  /**
   * 获取成就管理器
   */
  public getAchievementManager(): AchievementManager {
    return this.achievementManager;
  }
}
