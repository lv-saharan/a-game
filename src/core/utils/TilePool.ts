// TilePool - 棋子对象池
// 使用对象池模式管理 Phaser Sprite，减少 GC 压力，优化性能

import Phaser from 'phaser';

/**
 * 池配置选项
 */
export interface TilePoolConfig {
  initialSize?: number;      // 初始池大小（默认64）
  maxSize?: number;          // 最大池大小（默认256）
  autoGrow?: boolean;        // 是否自动扩容（默认true）
  growStep?: number;         // 每次扩容数量（默认16）
}

/**
 * 池项接口
 */
interface PoolItem {
  sprite: Phaser.GameObjects.Sprite;
  inUse: boolean;
  textureKey: string;
}

/**
 * TilePool 类
 * 对象池模式实现，用于复用 Phaser Sprite 对象
 */
export class TilePool {
  private scene: Phaser.Scene;
  private pool: Map<string, PoolItem[]>;  // 按纹理分组的池
  private config: Required<TilePoolConfig>;
  private totalCreated: number;             // 总计创建数量
  private totalReused: number;              // 总计复用数量

  /**
   * 构造函数
   */
  constructor(scene: Phaser.Scene, config: TilePoolConfig = {}) {
    this.scene = scene;
    this.pool = new Map();
    this.config = {
      initialSize: config.initialSize ?? 64,
      maxSize: config.maxSize ?? 256,
      autoGrow: config.autoGrow ?? true,
      growStep: config.growStep ?? 16
    };
    this.totalCreated = 0;
    this.totalReused = 0;
  }

  /**
   * 初始化池（预创建对象）
   * @param textureKeys - 需要预加载的纹理键名列表
   */
  public initialize(textureKeys: string[]): void {
    for (const key of textureKeys) {
      this.grow(key, this.config.initialSize / textureKeys.length);
    }
  }

  /**
   * 从池中获取一个 Sprite
   * @param textureKey - 纹理键名
   * @returns Phaser Sprite 或 null（如果池已满且不允许扩容）
   */
  public get(textureKey: string): Phaser.GameObjects.Sprite | null {
    // 获取或创建该纹理的池
    let texturePool = this.pool.get(textureKey);
    
    if (!texturePool) {
      texturePool = [];
      this.pool.set(textureKey, texturePool);
    }

    // 查找可用的 Sprite
    const availableItem = texturePool.find(item => !item.inUse);

    if (availableItem) {
      // 复用现有 Sprite
      availableItem.inUse = true;
      availableItem.sprite.setActive(true);
      availableItem.sprite.setVisible(true);
      availableItem.sprite.setPosition(0, 0);
      availableItem.sprite.setScale(1);
      availableItem.sprite.setAlpha(1);
      availableItem.sprite.clearTint();
      this.totalReused++;
      return availableItem.sprite;
    }

    // 没有可用对象，尝试扩容
    if (this.config.autoGrow && this.totalCreated < this.config.maxSize) {
      this.grow(textureKey, this.config.growStep);
      return this.get(textureKey); // 递归获取新创建的对象
    }

    // 池已满，返回 null
    console.warn(`TilePool: Pool exhausted for texture "${textureKey}"`);
    return null;
  }

  /**
   * 释放 Sprite 回池中
   * @param sprite - 要释放的 Sprite
   */
  public release(sprite: Phaser.GameObjects.Sprite): void {
    const textureKey = sprite.texture.key;
    const texturePool = this.pool.get(textureKey);

    if (!texturePool) {
      // 如果池不存在，直接销毁
      sprite.destroy();
      return;
    }

    // 查找对应的池项
    const item = texturePool.find(i => i.sprite === sprite);

    if (item) {
      // 重置状态
      item.inUse = false;
      sprite.setActive(false);
      sprite.setVisible(false);
      sprite.setPosition(-1000, -1000); // 移出屏幕
      sprite.removeAllListeners(); // 移除所有事件监听
    } else {
      // 不在池中，直接销毁
      sprite.destroy();
    }
  }

  /**
   * 扩容池
   * @param textureKey - 纹理键名
   * @param count - 创建数量
   */
  public grow(textureKey: string, count: number): void {
    // 检查是否超过最大限制
    const remainingCapacity = this.config.maxSize - this.totalCreated;
    const actualCount = Math.min(count, remainingCapacity);

    if (actualCount <= 0) {
      console.warn('TilePool: Maximum pool size reached');
      return;
    }

    let texturePool = this.pool.get(textureKey);
    
    if (!texturePool) {
      texturePool = [];
      this.pool.set(textureKey, texturePool);
    }

    // 创建新 Sprite
    for (let i = 0; i < actualCount; i++) {
      const sprite = this.scene.add.sprite(-1000, -1000, textureKey);
      sprite.setActive(false);
      sprite.setVisible(false);

      texturePool.push({
        sprite,
        inUse: false,
        textureKey
      });

      this.totalCreated++;
    }
  }

  /**
   * 清空池（销毁所有 Sprite）
   */
  public clear(): void {
    for (const texturePool of this.pool.values()) {
      for (const item of texturePool) {
        item.sprite.destroy();
      }
    }
    this.pool.clear();
    this.totalCreated = 0;
    this.totalReused = 0;
  }

  /**
   * 获取池统计信息
   */
  public getStats(): {
    totalCreated: number;
    totalReused: number;
    inUse: number;
    available: number;
    textureCount: number;
  } {
    let inUse = 0;
    let available = 0;

    for (const texturePool of this.pool.values()) {
      for (const item of texturePool) {
        if (item.inUse) {
          inUse++;
        } else {
          available++;
        }
      }
    }

    return {
      totalCreated: this.totalCreated,
      totalReused: this.totalReused,
      inUse,
      available,
      textureCount: this.pool.size
    };
  }

  /**
   * 获取指定纹理的使用统计
   */
  public getTextureStats(textureKey: string): {
    total: number;
    inUse: number;
    available: number;
  } | null {
    const texturePool = this.pool.get(textureKey);
    
    if (!texturePool) {
      return null;
    }

    const inUse = texturePool.filter(item => item.inUse).length;
    
    return {
      total: texturePool.length,
      inUse,
      available: texturePool.length - inUse
    };
  }

  /**
   * 检查池是否已满
   */
  public isFull(): boolean {
    return this.totalCreated >= this.config.maxSize;
  }

  /**
   * 获取当前池大小
   */
  public getSize(): number {
    return this.totalCreated;
  }

  /**
   * 获取最大池大小
   */
  public getMaxSize(): number {
    return this.config.maxSize;
  }

  /**
   * 预加载纹理（确保纹理已加载到 Phaser）
   */
  public preloadTextures(textureKeys: string[]): void {
    for (const key of textureKeys) {
      if (!this.scene.textures.exists(key)) {
        console.warn(`TilePool: Texture "${key}" not found in scene`);
      }
    }
  }
}
