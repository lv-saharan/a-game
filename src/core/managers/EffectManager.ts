// EffectManager - 特效管理器
// 负责管理消除特效、连击特效、粒子效果
// 设计模式：单例模式（Singleton）

import Phaser from 'phaser';
import { EventManager } from '../utils/EventManager';
import { GameEvents } from '../types/events';
import type { Position } from '../types/tile';

/**
 * 特效配置
 */
export interface EffectConfig {
  particleCount: number;       // 粒子数量
  particleLifespan: number;    // 粒子生命周期（毫秒）
  particleSpeed: number;       // 粒子速度
  comboFloatDuration: number;  // 连击数字飘字时长（毫秒）
  shakeIntensity: number;      // 屏幕震动强度
  shakeDuration: number;       // 屏幕震动时长（毫秒）
}



/**
 * EffectManager 类
 * 管理所有游戏特效，包括消除粒子、连击飘字、屏幕震动
 */
export class EffectManager {
  private static instance: EffectManager | null = null;

  // Phaser 场景引用
  private scene: Phaser.Scene | null = null;

  // 事件管理器
  private eventManager: EventManager;



  // 特效配置
  private config: EffectConfig;

  // 粒子发射器池
  private particleEmitters: Map<string, Phaser.GameObjects.Particles.ParticleEmitter>;

  // 连击数字文本池
  private comboTextPool: Phaser.GameObjects.Text[];

  // 是否启用特效
  private effectsEnabled: boolean = true;

  /**
   * 私有构造函数
   */
  private constructor(scene?: Phaser.Scene) {
    this.scene = scene ?? null;
    this.eventManager = EventManager.getInstance();

    // 默认配置
    this.config = {
      particleCount: 20,
      particleLifespan: 600,
      particleSpeed: 100,
      comboFloatDuration: 1000,
      shakeIntensity: 0.01,
      shakeDuration: 200,
    };

    this.particleEmitters = new Map();
    this.comboTextPool = [];

    // 注册事件监听
    this.registerEventListeners();
  }

  /**
   * 获取单例实例
   * @param scene - Phaser 场景（首次调用时需要）
   */
  public static getInstance(scene?: Phaser.Scene): EffectManager {
    if (!EffectManager.instance) {
      EffectManager.instance = new EffectManager(scene);
    } else if (scene) {
      // 如果提供了新场景，更新场景引用
      EffectManager.instance.scene = scene;
      EffectManager.instance.initializeEmitters();
    }
    return EffectManager.instance;
  }

  /**
   * 重置单例（用于测试）
   */
  public static reset(): void {
    if (EffectManager.instance) {
      // 清理粒子发射器
      for (const emitter of EffectManager.instance.particleEmitters.values()) {
        emitter.destroy();
      }
      EffectManager.instance.particleEmitters.clear();

      // 清理连击文本池
      for (const text of EffectManager.instance.comboTextPool) {
        text.destroy();
      }
      EffectManager.instance.comboTextPool = [];

      EffectManager.instance = null;
    }
  }

  /**
   * 注册事件监听器
   */
  private registerEventListeners(): void {
    // 监听消除事件，播放消除特效
    this.eventManager.on(GameEvents.TILE_MATCHED, (data: { positions: Position[]; combo?: number }) => {
      if (this.effectsEnabled) {
        // 在每个消除位置播放粒子特效
        for (const position of data.positions) {
          this.playEliminateEffect(position);
        }

        // 如果有连击，播放连击特效
        if (data.combo && data.combo > 1) {
          this.playComboEffect(data.combo);
        }
      }
    });

    // 监听连击开始事件
    this.eventManager.on(GameEvents.COMBO_STARTED, (data: { combo: number }) => {
      if (this.effectsEnabled && data.combo > 1) {
        this.playComboEffect(data.combo);
      }
    });

    // 监听连击更新事件
    this.eventManager.on(GameEvents.COMBO_UPDATED, (data: { combo: number }) => {
      if (this.effectsEnabled && data.combo > 1) {
        this.playComboEffect(data.combo);
      }
    });
  }

  /**
   * 初始化粒子发射器
   */
  private initializeEmitters(): void {
    if (!this.scene) return;

    // 创建消除粒子发射器（如果尚未创建）
    if (!this.particleEmitters.has('eliminate')) {
      const emitter = this.createEliminateEmitter();
      this.particleEmitters.set('eliminate', emitter);
    }
  }

  /**
   * 创建消除粒子发射器
   */
  private createEliminateEmitter(): Phaser.GameObjects.Particles.ParticleEmitter {
    if (!this.scene) {
      throw new Error('Scene not set');
    }

    // 创建粒子纹理（如果尚未创建）
    if (!this.scene.textures.exists('particle')) {
      const graphics = this.scene.add.graphics();
      graphics.fillStyle(0xffffff, 1);
      graphics.fillCircle(4, 4, 4);
      graphics.generateTexture('particle', 8, 8);
      graphics.destroy();
    }

    const particles = this.scene.add.particles(0, 0, 'particle', {
      speed: { min: 50, max: 150 },
      scale: { start: 1, end: 0 },
      lifespan: this.config.particleLifespan,
      gravityY: 200,
      quantity: this.config.particleCount,
      emitting: false,
    });

    return particles;
  }

  // ==================== 步骤79: 消除特效 ====================

  /**
   * 播放消除特效
   * @param position - 消除位置（棋盘坐标）
   * @param color - 粒子颜色（可选，默认白色）
   */
  public playEliminateEffect(position: Position, color?: number): void {
    if (!this.effectsEnabled || !this.scene) return;

    // 计算屏幕位置
    const screenPos = this.boardToScreen(position.row, position.col);

    // 获取或创建发射器
    let emitter = this.particleEmitters.get('eliminate');
    if (!emitter) {
      emitter = this.createEliminateEmitter();
      this.particleEmitters.set('eliminate', emitter);
    }

    // 设置发射位置
    emitter.setPosition(screenPos.x, screenPos.y);

    // 设置颜色（如果提供）
    if (color !== undefined) {
      emitter.setParticleTint(color);
    } else {
      emitter.setParticleTint(-1); // -1 表示清除着色（显示原始颜色）
    }

    // 发射粒子
    emitter.explode(this.config.particleCount);

    // 播放消除音效（通过事件触发）
    this.eventManager.emit(GameEvents.SOUND_EFFECT_PLAY, { key: 'eliminate' });
  }

  /**
   * 播放批量消除特效
   * @param positions - 消除位置数组
   */
  public playBatchEliminateEffect(positions: Position[]): void {
    if (!this.effectsEnabled || !this.scene) return;

    // 依次播放消除特效，带轻微延迟
    for (let i = 0; i < positions.length; i++) {
      const position = positions[i];
      this.scene.time.delayedCall(i * 50, () => {
        this.playEliminateEffect(position);
      });
    }
  }

  // ==================== 步骤80: 连击特效 ====================

  /**
   * 播放连击特效
   * @param combo - 连击数
   */
  public playComboEffect(combo: number): void {
    if (!this.effectsEnabled || !this.scene) return;

    // 显示连击数字飘字
    this.showComboText(combo);

    // 屏幕震动（高连击时更强烈）
    if (combo >= 3) {
      this.shakeScreen(combo);
    }

    // 播放连击音效
    this.eventManager.emit(GameEvents.SOUND_EFFECT_PLAY, { key: `combo_${Math.min(combo, 5)}` });
  }

  /**
   * 显示连击数字飘字
   * @param combo - 连击数
   */
  private showComboText(combo: number): void {
    if (!this.scene) return;

    // 从对象池获取文本或创建新文本
    let text = this.comboTextPool.pop();
    if (!text) {
      text = this.scene.add.text(0, 0, '', {
        fontSize: '48px',
        fontStyle: 'bold',
        color: '#ffff00',
        stroke: '#000000',
        strokeThickness: 4,
      });
    }

    // 设置文本内容和位置
    text.setText(`${combo} COMBO!`);
    text.setPosition(this.scene.cameras.main.centerX, this.scene.cameras.main.centerY);
    text.setAlpha(1);
    text.setScale(1);
    text.setVisible(true);

    // 根据连击数设置颜色
    const colors = [
      0xffff00, // 2连击 - 黄色
      0xffa500, // 3连击 - 橙色
      0xff0000, // 4连击 - 红色
      0xff00ff, // 5连击 - 紫色
      0x00ffff, // 6+连击 - 青色
    ];
    const colorIndex = Math.min(combo - 2, colors.length - 1);
    text.setColor(`#${colors[colorIndex].toString(16).padStart(6, '0')}`);

    // 飘字动画：放大 -> 停留 -> 上浮淡出
    this.scene.tweens.add({
      targets: text,
      scale: 1.5,
      duration: 200,
      ease: 'Power2',
      onComplete: () => {
        // 停留一段时间后上浮淡出
        this.scene!.tweens.add({
          targets: text,
          y: text.y - 100,
          alpha: 0,
          duration: this.config.comboFloatDuration - 200,
          ease: 'Power1',
          onComplete: () => {
            // 回收文本到对象池
            text!.setVisible(false);
            this.comboTextPool.push(text!);
          },
        });
      },
    });
  }

  /**
   * 屏幕震动效果
   * @param intensity - 震动强度（基于连击数）
   */
  private shakeScreen(combo: number): void {
    if (!this.scene) return;

    // 根据连击数计算震动强度
    const intensity = Math.min(this.config.shakeIntensity * combo, 0.05);
    const duration = Math.min(this.config.shakeDuration * combo, 500);

    // 使用 Phaser 相机震动
    this.scene.cameras.main.shake(duration, intensity);
  }

  /**
   * 播放特殊消除特效（用于特殊道具）
   * @param position - 位置
   * @param type - 特效类型
   */
  public playSpecialEffect(position: Position, type: 'bomb' | 'lightning' | 'rainbow'): void {
    if (!this.effectsEnabled || !this.scene) return;

    const screenPos = this.boardToScreen(position.row, position.col);

    switch (type) {
      case 'bomb':
        this.playBombEffect(screenPos);
        break;
      case 'lightning':
        this.playLightningEffect(screenPos);
        break;
      case 'rainbow':
        this.playRainbowEffect(screenPos);
        break;
    }
  }

  /**
   * 炸弹特效
   */
  private playBombEffect(position: { x: number; y: number }): void {
    if (!this.scene) return;

    // 创建爆炸粒子效果
    const graphics = this.scene.add.graphics();
    graphics.fillStyle(0xff6600, 1);
    graphics.fillCircle(8, 8, 8);
    graphics.generateTexture('bomb_particle', 16, 16);
    graphics.destroy();

    const particles = this.scene.add.particles(position.x, position.y, 'bomb_particle', {
      speed: { min: 100, max: 300 },
      scale: { start: 1.5, end: 0 },
      lifespan: 800,
      gravityY: 100,
      quantity: 30,
      emitting: false,
    });

    particles.explode(30);

    // 清理纹理
    this.scene.time.delayedCall(1000, () => {
      particles.destroy();
      this.scene!.textures.remove('bomb_particle');
    });
  }

  /**
   * 闪电特效
   */
  private playLightningEffect(position: { x: number; y: number }): void {
    if (!this.scene) return;

    // 创建闪电线条
    const graphics = this.scene.add.graphics();
    graphics.lineStyle(4, 0xffff00, 1);

    // 绘制闪电形状
    graphics.beginPath();
    graphics.moveTo(position.x, position.y - 100);
    graphics.lineTo(position.x + 20, position.y - 50);
    graphics.lineTo(position.x - 10, position.y);
    graphics.lineTo(position.x + 30, position.y + 50);
    graphics.lineTo(position.x, position.y + 100);
    graphics.strokePath();

    // 闪烁动画
    this.scene.tweens.add({
      targets: graphics,
      alpha: 0,
      duration: 100,
      yoyo: true,
      repeat: 2,
      onComplete: () => {
        graphics.destroy();
      },
    });
  }

  /**
   * 彩虹特效
   */
  private playRainbowEffect(position: { x: number; y: number }): void {
    if (!this.scene) return;

    // 创建彩虹光环
    const colors = [0xff0000, 0xff7f00, 0xffff00, 0x00ff00, 0x0000ff, 0x4b0082, 0x9400d3];
    const radius = 50;

    for (let i = 0; i < colors.length; i++) {
      const graphics = this.scene.add.graphics();
      graphics.lineStyle(4, colors[i], 1);
      graphics.strokeCircle(position.x, position.y, radius + i * 8);

      // 扩散动画
      this.scene.tweens.add({
        targets: graphics,
        scale: 2,
        alpha: 0,
        duration: 600,
        delay: i * 50,
        onComplete: () => {
          graphics.destroy();
        },
      });
    }
  }

  // ==================== 工具方法 ====================

  /**
   * 棋盘坐标转屏幕坐标
   */
  private boardToScreen(row: number, col: number): { x: number; y: number } {
    // 默认棋盘渲染配置
    const tileSize = 64;
    const tileSpacing = 4;
    const boardOffsetX = 100;
    const boardOffsetY = 100;

    const totalSize = tileSize + tileSpacing;
    return {
      x: boardOffsetX + col * totalSize + tileSize / 2,
      y: boardOffsetY + row * totalSize + tileSize / 2,
    };
  }

  /**
   * 设置场景（用于延迟初始化）
   */
  public setScene(scene: Phaser.Scene): void {
    this.scene = scene;
    this.initializeEmitters();
  }

  /**
   * 获取特效配置
   */
  public getConfig(): EffectConfig {
    return { ...this.config };
  }

  /**
   * 更新特效配置
   */
  public setConfig(config: Partial<EffectConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * 启用/禁用特效
   */
  public setEffectsEnabled(enabled: boolean): void {
    this.effectsEnabled = enabled;
  }

  /**
   * 检查特效是否启用
   */
  public isEffectsEnabled(): boolean {
    return this.effectsEnabled;
  }

  /**
   * 清除所有特效
   */
  public clearEffects(): void {
    // 停止所有粒子发射器
    for (const emitter of this.particleEmitters.values()) {
      emitter.stop();
    }

    // 隐藏所有连击文本
    for (const text of this.comboTextPool) {
      text.setVisible(false);
    }
  }
}
