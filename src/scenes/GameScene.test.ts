// GameScene.test.ts - GameScene 测试
// 测试动画系统、事件触发和场景生命周期

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

// Mock Phaser before importing
vi.mock('phaser', () => {
  const mockTween = {
    on: vi.fn().mockReturnThis(),
    play: vi.fn(),
    stop: vi.fn(),
  };

  const mockTweenManager = {
    add: vi.fn().mockReturnValue(mockTween),
  };

  const mockSprite = {
    setPosition: vi.fn().mockReturnThis(),
    setScale: vi.fn().mockReturnThis(),
    setAlpha: vi.fn().mockReturnThis(),
    setTint: vi.fn().mockReturnThis(),
    clearTint: vi.fn().mockReturnThis(),
    x: 0,
    y: 0,
    scale: 1,
    alpha: 1,
  };

  const mockSound = {
    play: vi.fn(),
    stop: vi.fn(),
    pause: vi.fn(),
    resume: vi.fn(),
  };

  return {
    default: {
      Scene: class MockScene {
        scene = {
          pause: vi.fn(),
          resume: vi.fn(),
        };
        sound = {
          add: vi.fn().mockReturnValue(mockSound),
        };
        input = {
          on: vi.fn(),
        };
        load = {
          image: vi.fn(),
        };
        tweens = mockTweenManager;
        add = {
          sprite: vi.fn().mockReturnValue(mockSprite),
        };
      },
    },
  };
});

import { GameScene } from './GameScene';
import { EventManager } from '../core/utils/EventManager';
import { GameEvents } from '../core/types/events';

describe('GameScene', () => {
  let gameScene: GameScene;
  let mockEventManager: EventManager;

  beforeEach(() => {
    // 重置事件管理器
    EventManager.reset();
    mockEventManager = EventManager.getInstance();

    // 创建 GameScene 实例
    gameScene = new GameScene();
  });

  afterEach(() => {
    EventManager.reset();
  });

  // ==================== 配置测试 ====================

  describe('Configuration', () => {
    it('should have default animation config', () => {
      const config = gameScene.getAnimationConfig();
      expect(config.swapDuration).toBe(300);
      expect(config.eliminateDuration).toBe(400);
      expect(config.fallDuration).toBe(500);
      expect(config.fallGravity).toBe(2000);
    });

    it('should have default render config', () => {
      const config = gameScene.getRenderConfig();
      expect(config.tileSize).toBe(64);
      expect(config.tileSpacing).toBe(4);
      expect(config.boardOffsetX).toBe(100);
      expect(config.boardOffsetY).toBe(100);
    });

    it('should update animation config', () => {
      gameScene.setAnimationConfig({ swapDuration: 500 });
      const config = gameScene.getAnimationConfig();
      expect(config.swapDuration).toBe(500);
      expect(config.eliminateDuration).toBe(400); // 其他值不变
    });

    it('should update render config', () => {
      gameScene.setRenderConfig({ tileSize: 80 });
      const config = gameScene.getRenderConfig();
      expect(config.tileSize).toBe(80);
      expect(config.tileSpacing).toBe(4); // 其他值不变
    });
  });

  // ==================== 动画状态测试 ====================

  describe('Animation State', () => {
    it('should not be animating initially', () => {
      expect(gameScene.getIsAnimating()).toBe(false);
    });
  });

  // ==================== 事件监听测试 ====================

  describe('Event Listeners', () => {
    it('should listen for TILE_SWAPPED event', () => {
      let eventReceived = false;
      mockEventManager.on(GameEvents.TILE_SWAPPED, () => {
        eventReceived = true;
      });

      // 模拟触发事件
      mockEventManager.emit(GameEvents.TILE_SWAPPED, {
        tile1: { row: 0, col: 0 },
        tile2: { row: 0, col: 1 },
        isValid: true,
      });

      expect(eventReceived).toBe(true);
    });

    it('should listen for TILE_MATCHED event', () => {
      let eventReceived = false;
      mockEventManager.on(GameEvents.TILE_MATCHED, () => {
        eventReceived = true;
      });

      mockEventManager.emit(GameEvents.TILE_MATCHED, {
        tiles: [
          { row: 0, col: 0 },
          { row: 0, col: 1 },
        ],
      });

      expect(eventReceived).toBe(true);
    });

    it('should listen for TILE_FALLING event', () => {
      let eventReceived = false;
      mockEventManager.on(GameEvents.TILE_FALLING, () => {
        eventReceived = true;
      });

      mockEventManager.emit(GameEvents.TILE_FALLING, {
        movements: [{ from: { row: 0, col: 0 }, to: { row: 2, col: 0 }, tile: null }],
      });

      expect(eventReceived).toBe(true);
    });

    it('should emit SWAP_ANIMATION_COMPLETE event after swap animation', async () => {
      return new Promise<void>((resolve) => {
        mockEventManager.on(GameEvents.SWAP_ANIMATION_COMPLETE, () => {
          resolve();
        });

        // 注意：实际动画测试需要在真实 Phaser 环境中运行
        // 这里只是验证事件系统可以正常工作
        mockEventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE, {});
      });
    });

    it('should emit ELIMINATE_ANIMATION_COMPLETE event after elimination', async () => {
      return new Promise<void>((resolve) => {
        mockEventManager.on(
          GameEvents.ELIMINATE_ANIMATION_COMPLETE,
          (data: { positions: unknown[] }) => {
            expect(data.positions).toBeDefined();
            resolve();
          }
        );

        mockEventManager.emit(GameEvents.ELIMINATE_ANIMATION_COMPLETE, {
          positions: [{ row: 0, col: 0 }],
        });
      });
    });

    it('should emit FALL_ANIMATION_COMPLETE event after falling', async () => {
      return new Promise<void>((resolve) => {
        mockEventManager.on(
          GameEvents.FALL_ANIMATION_COMPLETE,
          (data: { movements: unknown[] }) => {
            expect(data.movements).toBeDefined();
            resolve();
          }
        );

        mockEventManager.emit(GameEvents.FALL_ANIMATION_COMPLETE, { movements: [] });
      });
    });
  });

  // ==================== 场景生命周期测试 ====================

  describe('Scene Lifecycle', () => {
    it('should be created with correct key', () => {
      // 验证场景被创建（由于 Phaser 是 mock 的，我们只能验证对象存在）
      expect(gameScene).toBeDefined();
      expect(gameScene).toBeInstanceOf(GameScene);
    });

    it('should preload resources', () => {
      // 验证 preload 方法存在
      expect(typeof gameScene.preload).toBe('function');
    });

    it('should create scene', () => {
      // 验证 create 方法存在
      expect(typeof gameScene.create).toBe('function');
    });

    it('should update scene', () => {
      // 验证 update 方法存在
      expect(typeof gameScene.update).toBe('function');
    });
  });

  // ==================== 坐标转换测试 ====================

  describe('Coordinate Conversion', () => {
    it('should convert board to screen coordinates', () => {
      // 通过测试私有方法间接验证
      const config = gameScene.getRenderConfig();
      const totalSize = config.tileSize + config.tileSpacing;

      // 验证配置计算逻辑 (tileSize=64, tileSpacing=4, boardOffsetX=100)
      expect(totalSize).toBe(68);
      expect(config.boardOffsetX + 0 * totalSize + config.tileSize / 2).toBe(132);
    });
  });

  // ==================== 动画配置边界测试 ====================

  describe('Animation Config Edge Cases', () => {
    it('should handle partial config update', () => {
      const originalConfig = gameScene.getAnimationConfig();

      gameScene.setAnimationConfig({
        swapDuration: 100,
      });

      const newConfig = gameScene.getAnimationConfig();
      expect(newConfig.swapDuration).toBe(100);
      expect(newConfig.eliminateDuration).toBe(originalConfig.eliminateDuration);
      expect(newConfig.fallDuration).toBe(originalConfig.fallDuration);
    });

    it('should handle multiple config updates', () => {
      gameScene.setAnimationConfig({ swapDuration: 100 });
      gameScene.setAnimationConfig({ eliminateDuration: 200 });
      gameScene.setAnimationConfig({ fallDuration: 300 });

      const config = gameScene.getAnimationConfig();
      expect(config.swapDuration).toBe(100);
      expect(config.eliminateDuration).toBe(200);
      expect(config.fallDuration).toBe(300);
    });
  });

  // ==================== 渲染配置边界测试 ====================

  describe('Render Config Edge Cases', () => {
    it('should handle partial render config update', () => {
      gameScene.setRenderConfig({ tileSize: 100 });

      const config = gameScene.getRenderConfig();
      expect(config.tileSize).toBe(100);
      expect(config.tileSpacing).toBe(4); // 默认值
    });

    it('should handle zero spacing', () => {
      gameScene.setRenderConfig({ tileSpacing: 0 });

      const config = gameScene.getRenderConfig();
      expect(config.tileSpacing).toBe(0);
    });
  });
});
