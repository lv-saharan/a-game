// AudioManager - 音频管理器
// 负责 BGM 和音效播放、音量控制

import Phaser from 'phaser';

/**
 * 音频配置
 */
export interface AudioConfig {
  masterVolume: number;         // 主音量（0-1）
  bgmVolume: number;            // 背景音乐音量（0-1）
  sfxVolume: number;            // 音效音量（0-1）
}

/**
 * 音频资源类型
 */
export enum AudioType {
  BGM = 'bgm',
  SFX = 'sfx'
}

/**
 * AudioManager 类
 * 单例模式，管理游戏音频
 */
export class AudioManager {
  private static instance: AudioManager | null = null;

  // Phaser 场景引用
  private scene: Phaser.Scene | null = null;

  // 当前播放的 BGM
  private currentBgm: Phaser.Sound.BaseSound | null = null;

  // 音频配置
  private config: AudioConfig;

  // 音频缓存
  private audioCache: Map<string, Phaser.Sound.BaseSound> = new Map();

  // 设置存储键
  private readonly SETTINGS_KEY = 'match3_audio_settings';

  /**
   * 私有构造函数
   */
  private constructor() {
    // 从 localStorage 加载设置
    const savedSettings = this.loadSettings();
    this.config = savedSettings ?? {
      masterVolume: 1.0,
      bgmVolume: 0.7,
      sfxVolume: 1.0
    };
  }

  /**
   * 获取单例实例
   */
  public static getInstance(): AudioManager {
    if (!AudioManager.instance) {
      AudioManager.instance = new AudioManager();
    }
    return AudioManager.instance;
  }

  /**
   * 重置单例（用于测试）
   */
  public static reset(): void {
    if (AudioManager.instance) {
      AudioManager.instance.stopBgm();
      AudioManager.instance = null;
    }
  }

  /**
   * 设置场景（必须在播放音频前设置）
   */
  public setScene(scene: Phaser.Scene): void {
    this.scene = scene;
  }

  /**
   * 从 localStorage 加载设置
   */
  private loadSettings(): AudioConfig | null {
    try {
      const saved = localStorage.getItem(this.SETTINGS_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (error) {
      console.error('Failed to load audio settings:', error);
    }
    return null;
  }

  /**
   * 保存设置到 localStorage
   */
  private saveSettings(): void {
    try {
      localStorage.setItem(this.SETTINGS_KEY, JSON.stringify(this.config));
    } catch (error) {
      console.error('Failed to save audio settings:', error);
    }
  }

  /**
   * 播放背景音乐
   * @param key - 音频资源键名
   * @param loop - 是否循环（默认true）
   */
  public playBgm(key: string, loop: boolean = true): void {
    if (!this.scene) {
      console.warn('AudioManager: Scene not set');
      return;
    }

    // 检查音频资源是否已加载到缓存
    if (!this.scene.cache.audio.exists(key)) {
      console.warn(`AudioManager: Audio key "${key}" not found in cache, skipping BGM playback`);
      return;
    }

    // 停止当前 BGM
    this.stopBgm();

    // 检查缓存
    let bgm = this.audioCache.get(key);

    if (!bgm) {
      // 创建新的音频对象
      bgm = this.scene.sound.add(key, {
        loop,
        volume: this.config.bgmVolume * this.config.masterVolume
      });
      this.audioCache.set(key, bgm);
    }

    // 播放
    bgm.play();
    this.currentBgm = bgm;
  }

  /**
   * 停止背景音乐
   */
  public stopBgm(): void {
    if (this.currentBgm) {
      this.currentBgm.stop();
      this.currentBgm = null;
    }
  }

  /**
   * 暂停背景音乐
   */
  public pauseBgm(): void {
    if (this.currentBgm) {
      this.currentBgm.pause();
    }
  }

  /**
   * 恢复背景音乐
   */
  public resumeBgm(): void {
    if (this.currentBgm) {
      this.currentBgm.resume();
    }
  }

  /**
   * 播放音效
   * @param key - 音频资源键名
   */
  public playSfx(key: string): void {
    if (!this.scene) {
      console.warn('AudioManager: Scene not set');
      return;
    }

    // 检查音频资源是否已加载到缓存
    if (!this.scene.cache.audio.exists(key)) {
      console.warn(`AudioManager: Audio key "${key}" not found in cache, skipping SFX playback`);
      return;
    }

    // 检查缓存
    let sfx = this.audioCache.get(key);

    if (!sfx) {
      // 创建新的音频对象
      sfx = this.scene.sound.add(key, {
        volume: this.config.sfxVolume * this.config.masterVolume
      });
      this.audioCache.set(key, sfx);
    }

    // 播放（允许多个音效同时播放）
    if (sfx instanceof Phaser.Sound.WebAudioSound) {
      sfx.play();
    } else {
      // 如果是 HTML5 Audio，创建新的实例以支持重叠播放
      const newSfx = this.scene.sound.add(key, {
        volume: this.config.sfxVolume * this.config.masterVolume
      });
      newSfx.play();
    }
  }

  /**
   * 设置主音量
   */
  public setMasterVolume(volume: number): void {
    this.config.masterVolume = Math.max(0, Math.min(1, volume));
    this.updateVolumes();
    this.saveSettings();
  }

  /**
   * 设置 BGM 音量
   */
  public setBgmVolume(volume: number): void {
    this.config.bgmVolume = Math.max(0, Math.min(1, volume));
    this.updateVolumes();
    this.saveSettings();
  }

  /**
   * 设置音效音量
   */
  public setSfxVolume(volume: number): void {
    this.config.sfxVolume = Math.max(0, Math.min(1, volume));
    this.saveSettings();
  }

  /**
   * 更新所有音频的音量
   */
  private updateVolumes(): void {
    const bgmVolume = this.config.bgmVolume * this.config.masterVolume;

    // 更新 BGM 音量
    if (this.currentBgm) {
      (this.currentBgm as Phaser.Sound.WebAudioSound).volume = bgmVolume;
    }
  }

  /**
   * 获取主音量
   */
  public getMasterVolume(): number {
    return this.config.masterVolume;
  }

  /**
   * 获取 BGM 音量
   */
  public getBgmVolume(): number {
    return this.config.bgmVolume;
  }

  /**
   * 获取音效音量
   */
  public getSfxVolume(): number {
    return this.config.sfxVolume;
  }

  /**
   * 静音/取消静音
   */
  public toggleMute(): boolean {
    if (this.config.masterVolume > 0) {
      this.config.masterVolume = 0;
    } else {
      this.config.masterVolume = 1;
    }
    this.updateVolumes();
    this.saveSettings();
    return this.config.masterVolume === 0;
  }

  /**
   * 检查是否静音
   */
  public isMuted(): boolean {
    return this.config.masterVolume === 0;
  }

  /**
   * 预加载音频资源
   */
  public preloadAudio(keys: string[]): void {
    if (!this.scene) {
      console.warn('AudioManager: Scene not set');
      return;
    }

    for (const key of keys) {
      if (!this.audioCache.has(key)) {
        const audio = this.scene.sound.add(key);
        this.audioCache.set(key, audio);
      }
    }
  }

  /**
   * 清理音频缓存
   */
  public clearCache(): void {
    for (const audio of this.audioCache.values()) {
      audio.destroy();
    }
    this.audioCache.clear();
    this.currentBgm = null;
  }
}
