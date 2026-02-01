// GameManager.test.ts - GameManager 测试
// 测试单例模式、游戏流程控制、管理器集成

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

// Mock Phaser before importing
vi.mock('phaser', () => {
  return {
    default: {
      Scene: class MockScene {
        scene = {
          pause: vi.fn(),
          resume: vi.fn(),
        };
        sound = {
          add: vi.fn().mockReturnValue({
            play: vi.fn(),
            stop: vi.fn(),
            pause: vi.fn(),
            resume: vi.fn(),
            destroy: vi.fn(),
          }),
        };
        cache = {
          audio: {
            exists: vi.fn().mockReturnValue(true), // Mock the audio cache exists method
          },
        };
      },
      Sound: {
        BaseSoundManager: class MockBaseSoundManager {},
      },
    },
  };
});

import Phaser from 'phaser';
import { GameManager, GameStatus } from './GameManager';
import { EventManager } from './utils/EventManager';
import { ScoreManager } from './managers/ScoreManager';
import { LevelManager } from './managers/LevelManager';
import { AudioManager } from './managers/AudioManager';
import { SaveSystem } from '../data/SaveSystem';
import { GameEvents } from './types/events';

// Mock Phaser 场景
const createMockScene = (): Phaser.Scene => {
  return new Phaser.Scene() as unknown as Phaser.Scene;
};

describe('GameManager', () => {
  let mockScene: Phaser.Scene;

  beforeEach(() => {
    mockScene = createMockScene();
    // 重置所有单例
    GameManager.reset();
    EventManager.reset();
    ScoreManager.reset();
    LevelManager.reset();
    AudioManager.reset();
    SaveSystem.reset();

    // 清理 localStorage
    localStorage.clear();

    // Mock fetch API for loading level JSON files
    (globalThis as unknown as { fetch: typeof fetch }).fetch = vi.fn().mockImplementation((url: string) => {
      const levelId = url.match(/level(\d+)\.json$/)?.[1];
      if (levelId) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            id: parseInt(levelId),
            name: `Level ${levelId}`,
            difficulty: 'EASY',
            description: `Test level ${levelId}`,
            boardSize: { rows: 6, cols: 6 },
            tileTypes: 5,
            availableTiles: ['RED', 'BLUE', 'GREEN', 'YELLOW', 'ORANGE'],
            obstacles: [],
            goal: { type: 'score', target: 500, description: 'Get 500 points' },
            maxMoves: 10,
            specialEnabled: true,
            hintsEnabled: true,
            baseScore: 500,
            coinReward: 100,
          }),
        } as Response);
      }
      return Promise.reject(new Error('Not found'));
    });
  });

  afterEach(() => {
    GameManager.reset();
    EventManager.reset();
    ScoreManager.reset();
    LevelManager.reset();
    AudioManager.reset();
    SaveSystem.reset();
    localStorage.clear();
  });

  // ==================== 单例模式测试 ====================

  describe('Singleton Pattern', () => {
    it('should create instance with scene on first call', () => {
      const gameManager = GameManager.getInstance(mockScene);
      expect(gameManager).toBeDefined();
      expect(gameManager).toBeInstanceOf(GameManager);
    });

    it('should return same instance on subsequent calls', () => {
      const instance1 = GameManager.getInstance(mockScene);
      const instance2 = GameManager.getInstance();
      expect(instance1).toBe(instance2);
    });

    it('should throw error if scene not provided on first call', () => {
      GameManager.reset();
      expect(() => GameManager.getInstance()).toThrow('Scene is required for first initialization');
    });

    it('should reset instance correctly', () => {
      const instance1 = GameManager.getInstance(mockScene);
      GameManager.reset();
      const instance2 = GameManager.getInstance(mockScene);
      expect(instance1).not.toBe(instance2);
    });

    it('should update scene when new scene provided', () => {
      const instance = GameManager.getInstance(mockScene);
      const newMockScene = createMockScene();
      const instance2 = GameManager.getInstance(newMockScene);
      expect(instance).toBe(instance2);
    });
  });

  // ==================== 管理器集成测试 ====================

  describe('Manager Integration', () => {
    it('should have access to EventManager', () => {
      const gameManager = GameManager.getInstance(mockScene);
      expect(gameManager.getEventManager()).toBeDefined();
      expect(gameManager.getEventManager()).toBe(EventManager.getInstance());
    });

    it('should have access to ScoreManager', () => {
      const gameManager = GameManager.getInstance(mockScene);
      expect(gameManager.getScoreManager()).toBeDefined();
      expect(gameManager.getScoreManager()).toBe(ScoreManager.getInstance());
    });

    it('should have access to LevelManager', () => {
      const gameManager = GameManager.getInstance(mockScene);
      expect(gameManager.getLevelManager()).toBeDefined();
      expect(gameManager.getLevelManager()).toBe(LevelManager.getInstance());
    });

    it('should have access to AudioManager', () => {
      const gameManager = GameManager.getInstance(mockScene);
      expect(gameManager.getAudioManager()).toBeDefined();
      expect(gameManager.getAudioManager()).toBe(AudioManager.getInstance());
    });

    it('should have access to SaveSystem', () => {
      const gameManager = GameManager.getInstance(mockScene);
      expect(gameManager.getSaveSystem()).toBeDefined();
      expect(gameManager.getSaveSystem()).toBe(SaveSystem.getInstance());
    });
  });

  // ==================== 游戏状态测试 ====================

  describe('Game Status', () => {
    it('should start with IDLE status', () => {
      const gameManager = GameManager.getInstance(mockScene);
      expect(gameManager.getGameStatus()).toBe(GameStatus.IDLE);
    });

    it('should check if game is playing', () => {
      const gameManager = GameManager.getInstance(mockScene);
      expect(gameManager.isPlaying()).toBe(false);
    });

    it('should check if game is paused', () => {
      const gameManager = GameManager.getInstance(mockScene);
      expect(gameManager.isPaused()).toBe(false);
    });
  });

  // ==================== 关卡流程测试 ====================

  describe('Level Flow', () => {
    it('should not start locked level', async () => {
      const gameManager = GameManager.getInstance(mockScene);
      // Level 2 is locked initially (only level 1 is unlocked)
      const result = await gameManager.startLevel(999);
      expect(result).toBe(false);
    });

    it('should start level 1 successfully', async () => {
      const gameManager = GameManager.getInstance(mockScene);
      const result = await gameManager.startLevel(1);
      expect(result).toBe(true);
      expect(gameManager.getCurrentLevelId()).toBe(1);
    });

    it('should set game status to PLAYING after start', async () => {
      const gameManager = GameManager.getInstance(mockScene);
      await gameManager.startLevel(1);
      expect(gameManager.getGameStatus()).toBe(GameStatus.PLAYING);
      expect(gameManager.isPlaying()).toBe(true);
    });

    it('should initialize board and engine after start', async () => {
      const gameManager = GameManager.getInstance(mockScene);
      await gameManager.startLevel(1);
      expect(gameManager.getBoard()).toBeDefined();
      expect(gameManager.getEngine()).toBeDefined();
    });

    it('should set remaining moves after start', async () => {
      const gameManager = GameManager.getInstance(mockScene);
      await gameManager.startLevel(1);
      expect(gameManager.getMaxMoves()).toBeGreaterThan(0);
      expect(gameManager.getRemainingMoves()).toBe(gameManager.getMaxMoves());
    });

    it('should load level config after start', async () => {
      const gameManager = GameManager.getInstance(mockScene);
      await gameManager.startLevel(1);
      expect(gameManager.getCurrentLevelConfig()).toBeDefined();
      expect(gameManager.getCurrentLevelConfig()?.id).toBe(1);
    });
  });

  // ==================== 暂停/恢复测试 ====================

  describe('Pause and Resume', () => {
    it('should pause game', async () => {
      const gameManager = GameManager.getInstance(mockScene);
      await gameManager.startLevel(1);
      gameManager.pauseGame();
      expect(gameManager.getGameStatus()).toBe(GameStatus.PAUSED);
      expect(gameManager.isPaused()).toBe(true);
    });

    it('should resume game', async () => {
      const gameManager = GameManager.getInstance(mockScene);
      await gameManager.startLevel(1);
      gameManager.pauseGame();
      gameManager.resumeGame();
      expect(gameManager.getGameStatus()).toBe(GameStatus.PLAYING);
      expect(gameManager.isPaused()).toBe(false);
    });

    it('should not pause if not playing', async () => {
      const gameManager = GameManager.getInstance(mockScene);
      gameManager.pauseGame();
      expect(gameManager.getGameStatus()).toBe(GameStatus.IDLE);
    });

    it('should not resume if not paused', async () => {
      const gameManager = GameManager.getInstance(mockScene);
      await gameManager.startLevel(1);
      gameManager.resumeGame();
      expect(gameManager.getGameStatus()).toBe(GameStatus.PLAYING);
    });
  });

  // ==================== 分数管理测试 ====================

  describe('Score Management', () => {
    it('should reset score on level start', async () => {
      const gameManager = GameManager.getInstance(mockScene);
      await gameManager.startLevel(1);
      expect(gameManager.getCurrentScore()).toBe(0);
    });

    it('should set target score for score goal levels', async () => {
      const gameManager = GameManager.getInstance(mockScene);
      await gameManager.startLevel(1);
      const config = gameManager.getCurrentLevelConfig();
      if (config?.goal.type === 'score') {
        expect(gameManager.getTargetScore()).toBe(config.goal.target);
      }
    });
  });

  // ==================== 事件系统测试 ====================

  describe('Event System', () => {
    it('should emit LEVEL_START event when starting level', async () => {
      const gameManager = GameManager.getInstance(mockScene);
      const eventManager = gameManager.getEventManager();
      let eventFired = false;
      
      eventManager.on(GameEvents.LEVEL_START, () => {
        eventFired = true;
      });
      
      await gameManager.startLevel(1);
      expect(eventFired).toBe(true);
    });

    it('should emit LEVEL_PAUSE event when pausing', async () => {
      const gameManager = GameManager.getInstance(mockScene);
      await gameManager.startLevel(1);
      
      const eventManager = gameManager.getEventManager();
      let eventFired = false;
      
      eventManager.on(GameEvents.LEVEL_PAUSE, () => {
        eventFired = true;
      });
      
      gameManager.pauseGame();
      expect(eventFired).toBe(true);
    });

    it('should emit LEVEL_RESUME event when resuming', async () => {
      const gameManager = GameManager.getInstance(mockScene);
      await gameManager.startLevel(1);
      gameManager.pauseGame();
      
      const eventManager = gameManager.getEventManager();
      let eventFired = false;
      
      eventManager.on(GameEvents.LEVEL_RESUME, () => {
        eventFired = true;
      });
      
      gameManager.resumeGame();
      expect(eventFired).toBe(true);
    });
  });

  // ==================== 存档集成测试 ====================

  describe('Save System Integration', () => {
    it('should load save data on initialization', () => {
      const gameManager = GameManager.getInstance(mockScene);
      expect(gameManager.getLevelManager().getUnlockedLevels()).toContain(1);
    });

    it('should save game data', async () => {
      const gameManager = GameManager.getInstance(mockScene);
      await gameManager.startLevel(1);
      const result = gameManager.saveGame();
      expect(result).toBe(true);
    });
  });

  // ==================== 配置测试 ====================

  describe('Game Configuration', () => {
    it('should use default config', () => {
      const gameManager = GameManager.getInstance(mockScene);
      expect(gameManager).toBeDefined();
    });

    it('should accept custom config', () => {
      const gameManager = GameManager.getInstance(mockScene, {
        maxUndoSteps: 30,
        autoSave: false,
      });
      expect(gameManager).toBeDefined();
    });
  });

  // ==================== 边界情况测试 ====================

  describe('Edge Cases', () => {
    it('should handle multiple level starts', async () => {
      const gameManager = GameManager.getInstance(mockScene);
      await gameManager.startLevel(1);
      const result = await gameManager.startLevel(1);
      expect(result).toBe(true);
    });

    it('should maintain state after reset and reinitialize', async () => {
      const gameManager1 = GameManager.getInstance(mockScene);
      await gameManager1.startLevel(1);
      
      GameManager.reset();
      
      const gameManager2 = GameManager.getInstance(mockScene);
      expect(gameManager2.getGameStatus()).toBe(GameStatus.IDLE);
    });
  });
});
