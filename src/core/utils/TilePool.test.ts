// TilePool 单元测试

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TilePool } from './TilePool';

/**
 * 创建 Mock Phaser Scene
 */
function createMockScene(): Phaser.Scene {
  const mockTextures = {
    exists: vi.fn(() => true),
    get: vi.fn(() => ({ key: 'gem_red' }))
  };

  const mockSprites: MockSprite[] = [];

  return {
    add: {
      sprite: vi.fn((x: number, y: number, texture: string) => {
        const mockSprite = createMockSprite(x, y, texture);
        mockSprites.push(mockSprite);
        return mockSprite;
      })
    },
    textures: mockTextures
  } as unknown as Phaser.Scene;
}

/**
 * Mock Sprite 接口
 */
interface MockSprite {
  x: number;
  y: number;
  texture: { key: string };
  active: boolean;
  visible: boolean;
  scaleX: number;
  scaleY: number;
  alpha: number;
  tint: number;
  listeners: Map<string, Function[]>;
  setActive: (active: boolean) => MockSprite;
  setVisible: (visible: boolean) => MockSprite;
  setPosition: (x: number, y: number) => MockSprite;
  setScale: (scale: number) => MockSprite;
  setAlpha: (alpha: number) => MockSprite;
  clearTint: () => MockSprite;
  removeAllListeners: () => MockSprite;
  destroy: () => void;
}

/**
 * 创建 Mock Sprite
 */
function createMockSprite(x: number, y: number, texture: string): MockSprite {
  const sprite: MockSprite = {
    x,
    y,
    texture: { key: texture },
    active: true,
    visible: true,
    scaleX: 1,
    scaleY: 1,
    alpha: 1,
    tint: 0xffffff,
    listeners: new Map(),
    setActive(active: boolean) {
      this.active = active;
      return this;
    },
    setVisible(visible: boolean) {
      this.visible = visible;
      return this;
    },
    setPosition(x: number, y: number) {
      this.x = x;
      this.y = y;
      return this;
    },
    setScale(scale: number) {
      this.scaleX = scale;
      this.scaleY = scale;
      return this;
    },
    setAlpha(alpha: number) {
      this.alpha = alpha;
      return this;
    },
    clearTint() {
      this.tint = 0xffffff;
      return this;
    },
    removeAllListeners() {
      this.listeners.clear();
      return this;
    },
    destroy() {
      this.active = false;
    }
  };
  return sprite;
}

describe('TilePool', () => {
  let mockScene: Phaser.Scene;
  let pool: TilePool;

  beforeEach(() => {
    mockScene = createMockScene();
    pool = new TilePool(mockScene, {
      initialSize: 10,
      maxSize: 20,
      autoGrow: true,
      growStep: 5
    });
  });

  describe('初始化', () => {
    it('应该使用默认配置创建', () => {
      const defaultPool = new TilePool(mockScene);
      
      expect(defaultPool.getMaxSize()).toBe(256);
      expect(defaultPool.getSize()).toBe(0);
    });

    it('应该使用自定义配置创建', () => {
      expect(pool.getMaxSize()).toBe(20);
    });

    it('initialize 应该预创建对象', () => {
      pool.initialize(['gem_red', 'gem_blue']);
      
      const stats = pool.getStats();
      expect(stats.totalCreated).toBeGreaterThan(0);
      expect(stats.textureCount).toBe(2);
    });
  });

  describe('获取和释放', () => {
    it('应该能从池中获取 Sprite', () => {
      pool.grow('gem_red', 5);
      
      const sprite = pool.get('gem_red');
      
      expect(sprite).not.toBeNull();
      expect(sprite?.texture.key).toBe('gem_red');
      expect(sprite?.active).toBe(true);
      expect(sprite?.visible).toBe(true);
    });

    it('获取应该复用现有对象', () => {
      pool.grow('gem_red', 5);
      
      const sprite1 = pool.get('gem_red');
      pool.release(sprite1!);
      const sprite2 = pool.get('gem_red');
      
      // 应该是同一个对象
      expect(sprite1).toBe(sprite2);
      
      // 验证复用计数增加（grow 会创建对象，get 会复用）
      const stats = pool.getStats();
      expect(stats.totalReused).toBeGreaterThanOrEqual(1);
    });

    it('释放应该重置 Sprite 状态', () => {
      pool.grow('gem_red', 5);
      const sprite = pool.get('gem_red')!;
      
      pool.release(sprite);
      
      expect(sprite.active).toBe(false);
      expect(sprite.visible).toBe(false);
      expect(sprite.x).toBe(-1000);
    });

    it('池耗尽时应该返回 null（如果 autoGrow 为 false）', () => {
      const noGrowPool = new TilePool(mockScene, {
        maxSize: 5,
        autoGrow: false
      });
      
      noGrowPool.grow('gem_red', 5);
      
      // 获取所有对象
      for (let i = 0; i < 5; i++) {
        noGrowPool.get('gem_red');
      }
      
      // 再获取应该返回 null
      const sprite = noGrowPool.get('gem_red');
      expect(sprite).toBeNull();
    });

    it('autoGrow 为 true 时应该自动扩容', () => {
      pool.grow('gem_red', 5);
      
      // 获取所有对象
      for (let i = 0; i < 5; i++) {
        pool.get('gem_red');
      }
      
      // 再获取应该触发扩容
      const sprite = pool.get('gem_red');
      expect(sprite).not.toBeNull();
      expect(pool.getSize()).toBeGreaterThan(5);
    });
  });

  describe('扩容', () => {
    it('grow 应该创建指定数量的 Sprite', () => {
      pool.grow('gem_red', 10);
      
      const stats = pool.getStats();
      expect(stats.totalCreated).toBe(10);
    });

    it('grow 不应该超过最大限制', () => {
      pool.grow('gem_red', 25); // 超过 maxSize 20
      
      expect(pool.getSize()).toBe(20);
    });
  });

  describe('统计信息', () => {
    it('应该正确返回池统计', () => {
      pool.grow('gem_red', 10);
      
      // 获取 3 个
      pool.get('gem_red');
      pool.get('gem_red');
      pool.get('gem_red');
      
      const stats = pool.getStats();
      
      expect(stats.totalCreated).toBe(10);
      expect(stats.inUse).toBe(3);
      expect(stats.available).toBe(7);
      expect(stats.textureCount).toBe(1);
    });

    it('应该正确返回纹理统计', () => {
      pool.grow('gem_red', 5);
      pool.grow('gem_blue', 5);
      
      pool.get('gem_red');
      pool.get('gem_red');
      
      const redStats = pool.getTextureStats('gem_red');
      const blueStats = pool.getTextureStats('gem_blue');
      
      expect(redStats?.total).toBe(5);
      expect(redStats?.inUse).toBe(2);
      expect(redStats?.available).toBe(3);
      
      expect(blueStats?.total).toBe(5);
      expect(blueStats?.inUse).toBe(0);
      expect(blueStats?.available).toBe(5);
    });

    it('不存在的纹理应该返回 null', () => {
      const stats = pool.getTextureStats('non_existent');
      expect(stats).toBeNull();
    });
  });

  describe('池状态检查', () => {
    it('isFull 应该正确判断池是否已满', () => {
      expect(pool.isFull()).toBe(false);
      
      pool.grow('gem_red', 20); // 填满到 maxSize
      
      expect(pool.isFull()).toBe(true);
    });

    it('getSize 应该返回当前池大小', () => {
      expect(pool.getSize()).toBe(0);
      
      pool.grow('gem_red', 5);
      expect(pool.getSize()).toBe(5);
    });
  });

  describe('清空池', () => {
    it('clear 应该销毁所有 Sprite 并重置统计', () => {
      pool.grow('gem_red', 5);
      pool.grow('gem_blue', 5);
      
      pool.clear();
      
      expect(pool.getSize()).toBe(0);
      expect(pool.getStats().textureCount).toBe(0);
    });
  });

  describe('多纹理支持', () => {
    it('应该支持多种纹理类型', () => {
      pool.grow('gem_red', 5);
      pool.grow('gem_blue', 5);
      pool.grow('gem_green', 5);
      
      const redSprite = pool.get('gem_red');
      const blueSprite = pool.get('gem_blue');
      const greenSprite = pool.get('gem_green');
      
      expect(redSprite?.texture.key).toBe('gem_red');
      expect(blueSprite?.texture.key).toBe('gem_blue');
      expect(greenSprite?.texture.key).toBe('gem_green');
      
      const stats = pool.getStats();
      expect(stats.textureCount).toBe(3);
      expect(stats.totalCreated).toBe(15);
    });

    it('不同纹理的池应该独立', () => {
      // 创建一个不自动扩容的池
      const noGrowPool = new TilePool(mockScene, {
        maxSize: 10,
        autoGrow: false
      });
      
      noGrowPool.grow('gem_red', 3);
      noGrowPool.grow('gem_blue', 3);
      
      // 取完所有 red
      for (let i = 0; i < 3; i++) {
        noGrowPool.get('gem_red');
      }
      
      // red 应该不可用（池已满），但 blue 仍可用
      expect(noGrowPool.get('gem_red')).toBeNull();
      expect(noGrowPool.get('gem_blue')).not.toBeNull();
    });
  });

  describe('边界情况', () => {
    it('释放不在池中的 Sprite 应该安全处理', () => {
      const externalSprite = createMockSprite(0, 0, 'external') as unknown as Phaser.GameObjects.Sprite;
      
      // 不应该抛出错误
      expect(() => pool.release(externalSprite)).not.toThrow();
    });

    it('重复释放同一个 Sprite 应该安全处理', () => {
      pool.grow('gem_red', 5);
      const sprite = pool.get('gem_red')!;
      
      pool.release(sprite);
      pool.release(sprite); // 重复释放
      
      // 应该仍然可用
      const stats = pool.getTextureStats('gem_red');
      expect(stats?.available).toBe(5);
    });
  });
});
