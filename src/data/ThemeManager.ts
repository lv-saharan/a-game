// ThemeManager - 主题系统管理器
// 负责管理主题配置、主题切换、解锁检查
// 设计模式：单例模式（Singleton）

import type { ThemeConfig, ThemeId } from './types/theme';
import { DEFAULT_THEME } from './types/theme';
import themesData from './config/themes.json';

/**
 * 主题管理器类
 */
export class ThemeManager {
  private static instance: ThemeManager | null = null;

  // 主题配置映射
  private themes: Map<string, ThemeConfig> = new Map();

  // 当前主题ID
  private currentThemeId: ThemeId = DEFAULT_THEME;

  // 已解锁的主题列表
  private unlockedThemes: Set<string> = new Set([DEFAULT_THEME]);

  /**
   * 私有构造函数
   */
  private constructor() {
    this.loadThemes();
  }

  /**
   * 获取单例实例
   */
  public static getInstance(): ThemeManager {
    if (!ThemeManager.instance) {
      ThemeManager.instance = new ThemeManager();
    }
    return ThemeManager.instance;
  }

  /**
   * 重置单例（用于测试）
   */
  public static reset(): void {
    ThemeManager.instance = null;
  }

  /**
   * 加载主题配置
   */
  private loadThemes(): void {
    const themes = themesData as Record<string, ThemeConfig>;
    for (const [id, config] of Object.entries(themes)) {
      this.themes.set(id, config);
    }
    console.log('[ThemeManager] Loaded', this.themes.size, 'themes');
  }

  /**
   * 获取所有主题配置
   */
  public getAllThemes(): ThemeConfig[] {
    return Array.from(this.themes.values());
  }

  /**
   * 获取特定主题配置
   */
  public getTheme(themeId: string): ThemeConfig | undefined {
    return this.themes.get(themeId);
  }

  /**
   * 获取当前主题
   */
  public getCurrentTheme(): ThemeConfig {
    const theme = this.themes.get(this.currentThemeId);
    if (!theme) {
      // 如果当前主题不存在，返回默认主题
      return this.themes.get(DEFAULT_THEME)!;
    }
    return theme;
  }

  /**
   * 获取当前主题ID
   */
  public getCurrentThemeId(): ThemeId {
    return this.currentThemeId;
  }

  /**
   * 设置当前主题
   * @param themeId 主题ID
   * @returns 是否设置成功
   */
  public setTheme(themeId: ThemeId): boolean {
    // 检查主题是否存在
    if (!this.themes.has(themeId)) {
      console.warn('[ThemeManager] Theme not found:', themeId);
      return false;
    }

    // 检查主题是否已解锁
    if (!this.isThemeUnlocked(themeId)) {
      console.warn('[ThemeManager] Theme is locked:', themeId);
      return false;
    }

    this.currentThemeId = themeId;
    console.log('[ThemeManager] Theme changed to:', themeId);
    return true;
  }

  /**
   * 检查主题是否已解锁
   */
  public isThemeUnlocked(themeId: string): boolean {
    // 默认主题始终解锁
    if (themeId === DEFAULT_THEME) {
      return true;
    }
    return this.unlockedThemes.has(themeId);
  }

  /**
   * 解锁主题
   * @param themeId 主题ID
   * @returns 是否解锁成功
   */
  public unlockTheme(themeId: string): boolean {
    const theme = this.themes.get(themeId);
    if (!theme) {
      console.warn('[ThemeManager] Cannot unlock unknown theme:', themeId);
      return false;
    }

    if (this.unlockedThemes.has(themeId)) {
      console.log('[ThemeManager] Theme already unlocked:', themeId);
      return true;
    }

    this.unlockedThemes.add(themeId);
    console.log('[ThemeManager] Theme unlocked:', themeId);
    return true;
  }

  /**
   * 检查主题解锁条件
   * @param themeId 主题ID
   * @param totalStars 总星数
   * @returns 是否满足解锁条件
   */
  public checkUnlockCondition(themeId: string, totalStars: number): boolean {
    const theme = this.themes.get(themeId);
    if (!theme) return false;

    const requirement = theme.unlockRequirement;

    switch (requirement.type) {
      case 'default':
        return true;
      case 'stars':
        return totalStars >= requirement.stars;
      case 'event':
        // 节日主题需要特定事件触发
        return false;
      case 'achievement':
        // 需要特定成就解锁
        return false;
      default:
        return false;
    }
  }

  /**
   * 尝试解锁主题（基于星数）
   * @param totalStars 总星数
   * @returns 新解锁的主题ID列表
   */
  public tryUnlockThemes(totalStars: number): string[] {
    const newlyUnlocked: string[] = [];

    for (const [themeId] of this.themes) {
      if (this.unlockedThemes.has(themeId)) continue;

      if (this.checkUnlockCondition(themeId, totalStars)) {
        this.unlockTheme(themeId);
        newlyUnlocked.push(themeId);
      }
    }

    return newlyUnlocked;
  }

  /**
   * 获取已解锁的主题列表
   */
  public getUnlockedThemes(): ThemeConfig[] {
    return this.getAllThemes().filter(theme => 
      this.unlockedThemes.has(theme.id)
    );
  }

  /**
   * 获取未解锁的主题列表
   */
  public getLockedThemes(): ThemeConfig[] {
    return this.getAllThemes().filter(theme => 
      !this.unlockedThemes.has(theme.id)
    );
  }

  /**
   * 获取主题解锁进度
   * @param themeId 主题ID
   * @param totalStars 当前总星数
   * @returns 解锁进度（0-100）
   */
  public getUnlockProgress(themeId: string, totalStars: number): number {
    const theme = this.themes.get(themeId);
    if (!theme) return 0;

    if (this.unlockedThemes.has(themeId)) {
      return 100;
    }

    const requirement = theme.unlockRequirement;
    if (requirement.type === 'stars') {
      return Math.min(100, Math.floor((totalStars / requirement.stars) * 100));
    }

    return 0;
  }

  /**
   * 获取宝石颜色（根据当前主题）
   * @param gemType 宝石类型
   * @returns 颜色值（十六进制）
   */
  public getGemColor(gemType: 'red' | 'blue' | 'green' | 'yellow' | 'purple' | 'orange'): string {
    const theme = this.getCurrentTheme();
    return theme.gemColors[gemType];
  }

  /**
   * 获取背景颜色
   */
  public getBackgroundColor(): string {
    return this.getCurrentTheme().backgroundColor;
  }

  /**
   * 导出解锁数据（用于存档）
   */
  public exportUnlockedThemes(): string[] {
    return Array.from(this.unlockedThemes);
  }

  /**
   * 加载解锁数据（从存档）
   */
  public loadUnlockedThemes(themeIds: string[]): void {
    for (const themeId of themeIds) {
      if (this.themes.has(themeId)) {
        this.unlockedThemes.add(themeId);
      }
    }
    console.log('[ThemeManager] Loaded', themeIds.length, 'unlocked themes');
  }

  /**
   * 重置主题管理器
   */
  public reset(): void {
    this.currentThemeId = DEFAULT_THEME;
    this.unlockedThemes.clear();
    this.unlockedThemes.add(DEFAULT_THEME);
    console.log('[ThemeManager] Reset to default');
  }
}

export default ThemeManager;
