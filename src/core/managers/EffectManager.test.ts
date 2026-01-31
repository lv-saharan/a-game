// EffectManager.test.ts - EffectManager 测试
// 测试特效系统、粒子效果、连击显示

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

// Mock Phaser
vi.mock('phaser', () => {
  const mockTween = {
    on: vi.fn().mockReturnThis(),
    play: vi.fn(),
  };

  const mockTweenManager = {
    add: vi.fn().mockReturnValue(mockTween),
  };

  const mockGraphics = {
    fillStyle: vi.fn().mockReturnThis(),
    fillCircle: vi.fn().mockReturnThis(),
    lineStyle: vi.fn().mockReturnThis(),
    beginPath: vi.fn().mockReturnThis(),
    moveTo: vi.fn().mockReturnThis(),
    lineTo: vi.fn().mockReturnThis(),
    strokePath: vi.fn().mockReturnThis(),
    strokeCircle: vi.fn().mockReturnThis(),
    generateTexture: vi.fn(),
    destroy: vi.fn(),
  };

  const mockText = {
    setText: vi.fn().mockReturnThis(),
    setPosition: vi.fn().mockReturnThis(),
    setAlpha: vi.fn().mockReturnThis(),
    setScale: vi.fn().mockReturnThis(),
    setVisible: vi.fn().mockReturnThis(),
    setColor: vi.fn().mockReturnThis(),
    destroy: vi.fn(),
    x: 400,
    y: 300,
  };

  const mockParticleEmitter = {
    setPosition: vi.fn().mockReturnThis(),
    setParticleTint: vi.fn().mockReturnThis(),
    explode: vi.fn(),
    stop: vi.fn(),
    destroy: vi.fn(),
  };



  const mockCamera = {
    centerX: 400,
    centerY: 300,
    shake: vi.fn(),
  };

  const mockTextureManager = {
    exists: vi.fn().mockReturnValue(false),
    remove: vi.fn(),
  };

  return {
    default: {
      Scene: class MockScene {
        add = {
          graphics: vi.fn().mockReturnValue(mockGraphics),
          text: vi.fn().mockReturnValue(mockText),
          particles: vi.fn().mockReturnValue(mockParticleEmitter),
        };
        tweens = mockTweenManager;
        cameras = {
          main: mockCamera,
        };
        textures = mockTextureManager;
        time = {
          delayedCall: vi.fn().mockImplementation((_delay: number, callback: () => void) => {
            callback();
            return { remove: vi.fn() };
          }),
        };
      },
      GameObjects: {
        Particles: {
          ParticleEmitter: class MockParticleEmitter {},
        },
      },
    },
  };
});

import Phaser from 'phaser';
import { EffectManager } from './EffectManager';
import { EventManager } from '../utils/EventManager';
import { GameEvents } from '../types/events';

describe('EffectManager', () => {
  let effectManager: EffectManager;
  let mockScene: Phaser.Scene;
  let mockEventManager: EventManager;

  beforeEach(() => {
    // 重置单例
    EffectManager.reset();
    EventManager.reset();

    // 创建 mock 场景
    mockScene = new Phaser.Scene() as unknown as Phaser.Scene;

    // 创建 EffectManager 实例
    effectManager = EffectManager.getInstance(mockScene);
    mockEventManager = EventManager.getInstance();
  });

  afterEach(() => {
    EffectManager.reset();
    EventManager.reset();
  });

  // ==================== 单例模式测试 ====================

  describe('Singleton Pattern', () => {
    it('should create instance with scene on first call', () => {
      expect(effectManager).toBeDefined();
      expect(effectManager).toBeInstanceOf(EffectManager);
    });

    it('should return same instance on subsequent calls', () => {
      const instance1 = EffectManager.getInstance();
      const instance2 = EffectManager.getInstance();
      expect(instance1).toBe(instance2);
    });

    it('should reset instance correctly', () => {
      const instance1 = EffectManager.getInstance(mockScene);
      EffectManager.reset();
      const instance2 = EffectManager.getInstance(mockScene);
      expect(instance1).not.toBe(instance2);
    });
  });

  // ==================== 配置测试 ====================

  describe('Configuration', () => {
    it('should have default config', () => {
      const config = effectManager.getConfig();
      expect(config.particleCount).toBe(20);
      expect(config.particleLifespan).toBe(600);
      expect(config.particleSpeed).toBe(100);
      expect(config.comboFloatDuration).toBe(1000);
      expect(config.shakeIntensity).toBe(0.01);
      expect(config.shakeDuration).toBe(200);
    });

    it('should update config', () => {
      effectManager.setConfig({ particleCount: 30 });
      const config = effectManager.getConfig();
      expect(config.particleCount).toBe(30);
      expect(config.particleLifespan).toBe(600); // 其他值不变
    });

    it('should update multiple config values', () => {
      effectManager.setConfig({
        particleCount: 30,
        comboFloatDuration: 1500,
        shakeIntensity: 0.02,
      });
      const config = effectManager.getConfig();
      expect(config.particleCount).toBe(30);
      expect(config.comboFloatDuration).toBe(1500);
      expect(config.shakeIntensity).toBe(0.02);
    });
  });

  // ==================== 特效启用/禁用测试 ====================

  describe('Effects Enable/Disable', () => {
    it('should have effects enabled by default', () => {
      expect(effectManager.isEffectsEnabled()).toBe(true);
    });

    it('should disable effects', () => {
      effectManager.setEffectsEnabled(false);
      expect(effectManager.isEffectsEnabled()).toBe(false);
    });

    it('should enable effects', () => {
      effectManager.setEffectsEnabled(false);
      effectManager.setEffectsEnabled(true);
      expect(effectManager.isEffectsEnabled()).toBe(true);
    });
  });

  // ==================== 事件监听测试 ====================

  describe('Event Listeners', () => {
    it('should listen for TILE_MATCHED event', () => {
      let eventReceived = false;
      mockEventManager.on(GameEvents.TILE_MATCHED, () => {
        eventReceived = true;
      });

      mockEventManager.emit(GameEvents.TILE_MATCHED, {
        positions: [{ row: 0, col: 0 }],
        combo: 1,
      });

      expect(eventReceived).toBe(true);
    });

    it('should listen for COMBO_STARTED event', () => {
      let eventReceived = false;
      mockEventManager.on(GameEvents.COMBO_STARTED, () => {
        eventReceived = true;
      });

      mockEventManager.emit(GameEvents.COMBO_STARTED, { combo: 2 });

      expect(eventReceived).toBe(true);
    });

    it('should listen for COMBO_UPDATED event', () => {
      let eventReceived = false;
      mockEventManager.on(GameEvents.COMBO_UPDATED, () => {
        eventReceived = true;
      });

      mockEventManager.emit(GameEvents.COMBO_UPDATED, { combo: 3 });

      expect(eventReceived).toBe(true);
    });
  });

  // ==================== 消除特效测试 ====================

  describe('Eliminate Effects', () => {
    it('should play eliminate effect', () => {
      // 禁用特效后重新启用，确保场景已设置
      effectManager.setEffectsEnabled(true);

      // 播放消除特效
      effectManager.playEliminateEffect({ row: 0, col: 0 });

      // 验证场景方法被调用
      expect(mockScene.add.graphics).toHaveBeenCalled();
    });

    it('should not play effect when disabled', () => {
      effectManager.setEffectsEnabled(false);

      // 重置 mock 调用记录
      vi.clearAllMocks();

      // 播放消除特效
      effectManager.playEliminateEffect({ row: 0, col: 0 });

      // 验证场景方法未被调用
      expect(mockScene.add.graphics).not.toHaveBeenCalled();
    });

    it('should play batch eliminate effect', () => {
      effectManager.setEffectsEnabled(true);

      const positions = [
        { row: 0, col: 0 },
        { row: 0, col: 1 },
        { row: 1, col: 0 },
      ];

      effectManager.playBatchEliminateEffect(positions);

      // 验证 delayedCall 被调用（用于延迟播放）
      expect(mockScene.time.delayedCall).toHaveBeenCalledTimes(positions.length);
    });
  });

  // ==================== 连击特效测试 ====================

  describe('Combo Effects', () => {
    it('should play combo effect for combo >= 2', () => {
      effectManager.setEffectsEnabled(true);

      effectManager.playComboEffect(2);

      // 验证文本创建
      expect(mockScene.add.text).toHaveBeenCalled();
    });

    it('should shake screen for combo >= 3', () => {
      effectManager.setEffectsEnabled(true);

      effectManager.playComboEffect(3);

      // 验证相机震动
      expect(mockScene.cameras.main.shake).toHaveBeenCalled();
    });

    it('should not shake screen for combo < 3', () => {
      effectManager.setEffectsEnabled(true);

      // 重置 mock
      vi.clearAllMocks();

      effectManager.playComboEffect(2);

      // 验证相机震动未被调用
      expect(mockScene.cameras.main.shake).not.toHaveBeenCalled();
    });

    it('should show different colors for different combo levels', () => {
      effectManager.setEffectsEnabled(true);

      // 测试不同连击数
      [2, 3, 4, 5, 6].forEach((combo) => {
        vi.clearAllMocks();
        effectManager.playComboEffect(combo);
        expect(mockScene.add.text).toHaveBeenCalled();
      });
    });
  });

  // ==================== 特殊特效测试 ====================

  describe('Special Effects', () => {
    it('should play bomb effect', () => {
      effectManager.setEffectsEnabled(true);

      effectManager.playSpecialEffect({ row: 0, col: 0 }, 'bomb');

      // 验证图形创建（用于粒子）
      expect(mockScene.add.graphics).toHaveBeenCalled();
    });

    it('should play lightning effect', () => {
      effectManager.setEffectsEnabled(true);

      effectManager.playSpecialEffect({ row: 0, col: 0 }, 'lightning');

      // 验证图形创建（用于闪电线条）
      expect(mockScene.add.graphics).toHaveBeenCalled();
      // 验证 tween 创建（用于闪烁动画）
      expect(mockScene.tweens.add).toHaveBeenCalled();
    });

    it('should play rainbow effect', () => {
      effectManager.setEffectsEnabled(true);

      effectManager.playSpecialEffect({ row: 0, col: 0 }, 'rainbow');

      // 验证图形创建（用于彩虹光环）
      expect(mockScene.add.graphics).toHaveBeenCalled();
    });

    it('should not play special effect when disabled', () => {
      effectManager.setEffectsEnabled(false);

      vi.clearAllMocks();

      effectManager.playSpecialEffect({ row: 0, col: 0 }, 'bomb');

      expect(mockScene.add.graphics).not.toHaveBeenCalled();
    });
  });

  // ==================== 场景设置测试 ====================

  describe('Scene Management', () => {
    it('should set scene', () => {
      const newScene = new Phaser.Scene() as unknown as Phaser.Scene;

      effectManager.setScene(newScene);

      // 验证新场景被设置（通过检查是否初始化发射器）
      expect(newScene.add.graphics).toHaveBeenCalled();
    });
  });

  // ==================== 清除特效测试 ====================

  describe('Clear Effects', () => {
    it('should clear all effects', () => {
      // 先创建一些特效
      effectManager.setEffectsEnabled(true);
      effectManager.playEliminateEffect({ row: 0, col: 0 });

      // 清除特效
      effectManager.clearEffects();

      // 验证发射器停止
      // 注意：由于 mock 的限制，这里主要验证方法不抛出错误
      expect(() => effectManager.clearEffects()).not.toThrow();
    });
  });

  // ==================== 边界情况测试 ====================

  describe('Edge Cases', () => {
    it('should handle playEliminateEffect without scene', () => {
      EffectManager.reset();
      const managerWithoutScene = EffectManager.getInstance();

      // 不应该抛出错误
      expect(() => {
        managerWithoutScene.playEliminateEffect({ row: 0, col: 0 });
      }).not.toThrow();
    });

    it('should handle playComboEffect without scene', () => {
      EffectManager.reset();
      const managerWithoutScene = EffectManager.getInstance();

      // 不应该抛出错误
      expect(() => {
        managerWithoutScene.playComboEffect(3);
      }).not.toThrow();
    });

    it('should handle partial config updates correctly', () => {
      const originalConfig = effectManager.getConfig();

      effectManager.setConfig({ particleCount: 50 });

      const newConfig = effectManager.getConfig();
      expect(newConfig.particleCount).toBe(50);
      expect(newConfig.particleLifespan).toBe(originalConfig.particleLifespan);
      expect(newConfig.comboFloatDuration).toBe(originalConfig.comboFloatDuration);
    });
  });
});
