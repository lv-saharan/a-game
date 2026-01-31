import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { EventManager } from '../../core/utils/EventManager';
import { GameEvents } from '../../core/types/events';
import type { GameSettings } from '../../data/types/save';

/**
 * 可用语言列表
 */
export const AVAILABLE_LANGUAGES = [
  { code: 'zh-CN', name: '简体中文' },
  { code: 'en-US', name: 'English' },
  { code: 'ja-JP', name: '日本語' },
] as const;

export type LanguageCode = (typeof AVAILABLE_LANGUAGES)[number]['code'];

/**
 * 可用主题列表
 */
export const AVAILABLE_THEMES = [
  { id: 'classic', name: '经典', unlockRequirement: 0 },
  { id: 'forest', name: '森林', unlockRequirement: 100 },
  { id: 'ocean', name: '海洋', unlockRequirement: 300 },
  { id: 'space', name: '太空', unlockRequirement: 500 },
  { id: 'halloween', name: '万圣节', unlockRequirement: -1 }, // 特殊节日主题
  { id: 'spring', name: '春节', unlockRequirement: -1 }, // 特殊节日主题
] as const;

export type ThemeId = 'classic' | 'forest' | 'ocean' | 'space' | 'halloween' | 'spring';

/**
 * SettingsStore 状态接口
 * 管理游戏设置：音量、语言、主题等
 */
export interface SettingsStoreState extends GameSettings {
  // 操作方法
  setSoundEnabled: (enabled: boolean) => void;
  setMusicEnabled: (enabled: boolean) => void;
  setEffectsEnabled: (enabled: boolean) => void;
  setVibrationEnabled: (enabled: boolean) => void;
  setLanguage: (language: LanguageCode) => void;
  setTheme: (theme: ThemeId) => void;
  setShowHints: (show: boolean) => void;

  // 批量更新
  updateSettings: (settings: Partial<GameSettings>) => void;

  // 重置为默认
  resetSettings: () => void;

  // 检查主题是否解锁
  isThemeUnlocked: (themeId: ThemeId, totalStars: number) => boolean;

  // 获取解锁主题列表
  getUnlockedThemes: (totalStars: number) => typeof AVAILABLE_THEMES[number][];

  // 切换开关（便捷方法）
  toggleSound: () => void;
  toggleMusic: () => void;
  toggleEffects: () => void;
  toggleVibration: () => void;
  toggleHints: () => void;

  // 音量控制（0-100）
  masterVolume: number;
  bgmVolume: number;
  sfxVolume: number;
  setMasterVolume: (volume: number) => void;
  setBgmVolume: (volume: number) => void;
  setSfxVolume: (volume: number) => void;
}

/**
 * 默认设置
 */
const defaultSettings: GameSettings & { masterVolume: number; bgmVolume: number; sfxVolume: number } = {
  soundEnabled: true,
  musicEnabled: true,
  effectsEnabled: true,
  vibrationEnabled: true,
  language: 'zh-CN',
  theme: 'classic',
  showHints: true,
  masterVolume: 80,
  bgmVolume: 70,
  sfxVolume: 100,
};

/**
 * SettingsStore - 游戏设置状态管理
 * 使用 Zustand + persist 中间件实现状态持久化
 */
export const useSettingsStore = create<SettingsStoreState>()(
  persist(
    (set, get) => ({
      ...defaultSettings,

      /**
       * 设置音效开关
       */
      setSoundEnabled: (enabled: boolean) => {
        set({ soundEnabled: enabled });
        
        // 触发事件通知 AudioManager
        const eventManager = EventManager.getInstance();
        eventManager.emit(GameEvents.SETTINGS_CHANGED, {
          setting: 'soundEnabled',
          value: enabled,
        });
      },

      /**
       * 设置音乐开关
       */
      setMusicEnabled: (enabled: boolean) => {
        set({ musicEnabled: enabled });
        
        const eventManager = EventManager.getInstance();
        eventManager.emit(GameEvents.SETTINGS_CHANGED, {
          setting: 'musicEnabled',
          value: enabled,
        });
      },

      /**
       * 设置特效开关
       */
      setEffectsEnabled: (enabled: boolean) => {
        set({ effectsEnabled: enabled });
        
        const eventManager = EventManager.getInstance();
        eventManager.emit(GameEvents.SETTINGS_CHANGED, {
          setting: 'effectsEnabled',
          value: enabled,
        });
      },

      /**
       * 设置震动开关
       */
      setVibrationEnabled: (enabled: boolean) => {
        set({ vibrationEnabled: enabled });
        
        const eventManager = EventManager.getInstance();
        eventManager.emit(GameEvents.SETTINGS_CHANGED, {
          setting: 'vibrationEnabled',
          value: enabled,
        });
      },

      /**
       * 设置语言
       */
      setLanguage: (language: LanguageCode) => {
        set({ language });
        
        const eventManager = EventManager.getInstance();
        eventManager.emit(GameEvents.SETTINGS_CHANGED, {
          setting: 'language',
          value: language,
        });
      },

      /**
       * 设置主题
       */
      setTheme: (theme: ThemeId) => {
        set({ theme });
        
        const eventManager = EventManager.getInstance();
        eventManager.emit(GameEvents.SETTINGS_CHANGED, {
          setting: 'theme',
          value: theme,
        });
      },

      /**
       * 设置提示开关
       */
      setShowHints: (show: boolean) => {
        set({ showHints: show });
        
        const eventManager = EventManager.getInstance();
        eventManager.emit(GameEvents.SETTINGS_CHANGED, {
          setting: 'showHints',
          value: show,
        });
      },

      /**
       * 批量更新设置
       */
      updateSettings: (settings: Partial<GameSettings>) => {
        set((state) => ({ ...state, ...settings }));
        
        const eventManager = EventManager.getInstance();
        eventManager.emit(GameEvents.SETTINGS_CHANGED, {
          settings,
        });
      },

      /**
       * 重置为默认设置
       */
      resetSettings: () => {
        set(defaultSettings);
        
        const eventManager = EventManager.getInstance();
        eventManager.emit(GameEvents.SETTINGS_CHANGED, {
          setting: 'reset',
          value: defaultSettings,
        });
      },

      /**
       * 检查主题是否解锁
       */
      isThemeUnlocked: (themeId: ThemeId, totalStars: number): boolean => {
        const theme = AVAILABLE_THEMES.find((t) => t.id === themeId);
        if (!theme) return false;
        
        // 特殊主题（节日主题）需要特殊条件
        if (theme.unlockRequirement === -1) {
          // 这里可以添加节日判断逻辑
          return false; // 默认不解锁节日主题
        }
        
        return totalStars >= theme.unlockRequirement;
      },

      /**
       * 获取已解锁的主题列表
       */
      getUnlockedThemes: (totalStars: number): typeof AVAILABLE_THEMES[number][] => {
        return AVAILABLE_THEMES.filter((theme) => {
          if (theme.unlockRequirement === -1) return false;
          return totalStars >= theme.unlockRequirement;
        });
      },

      /**
       * 切换音效开关
       */
      toggleSound: () => {
        const newValue = !get().soundEnabled;
        get().setSoundEnabled(newValue);
      },

      /**
       * 切换音乐开关
       */
      toggleMusic: () => {
        const newValue = !get().musicEnabled;
        get().setMusicEnabled(newValue);
      },

      /**
       * 切换特效开关
       */
      toggleEffects: () => {
        const newValue = !get().effectsEnabled;
        get().setEffectsEnabled(newValue);
      },

      /**
       * 切换震动开关
       */
      toggleVibration: () => {
        const newValue = !get().vibrationEnabled;
        get().setVibrationEnabled(newValue);
      },

      /**
       * 切换提示开关
       */
      toggleHints: () => {
        const newValue = !get().showHints;
        get().setShowHints(newValue);
      },

      /**
       * 设置主音量
       */
      setMasterVolume: (volume: number) => {
        const clampedVolume = Math.max(0, Math.min(100, volume));
        set({ masterVolume: clampedVolume });
        
        const eventManager = EventManager.getInstance();
        eventManager.emit(GameEvents.SETTINGS_CHANGED, {
          setting: 'masterVolume',
          value: clampedVolume,
        });
      },

      /**
       * 设置背景音乐音量
       */
      setBgmVolume: (volume: number) => {
        const clampedVolume = Math.max(0, Math.min(100, volume));
        set({ bgmVolume: clampedVolume });
        
        const eventManager = EventManager.getInstance();
        eventManager.emit(GameEvents.SETTINGS_CHANGED, {
          setting: 'bgmVolume',
          value: clampedVolume,
        });
      },

      /**
       * 设置音效音量
       */
      setSfxVolume: (volume: number) => {
        const clampedVolume = Math.max(0, Math.min(100, volume));
        set({ sfxVolume: clampedVolume });
        
        const eventManager = EventManager.getInstance();
        eventManager.emit(GameEvents.SETTINGS_CHANGED, {
          setting: 'sfxVolume',
          value: clampedVolume,
        });
      },
    }),
    {
      name: 'match3-settings-store',
      storage: createJSONStorage(() => localStorage),
    }
  )
);

/**
 * 获取当前语言名称
 */
export function getLanguageName(code: LanguageCode): string {
  const lang = AVAILABLE_LANGUAGES.find((l) => l.code === code);
  return lang?.name || '简体中文';
}

/**
 * 获取当前主题名称
 */
export function getThemeName(themeId: ThemeId): string {
  const theme = AVAILABLE_THEMES.find((t) => t.id === themeId);
  return theme?.name || '经典';
}

/**
 * 获取主题解锁需求
 */
export function getThemeUnlockRequirement(themeId: ThemeId): number {
  const theme = AVAILABLE_THEMES.find((t) => t.id === themeId);
  return theme?.unlockRequirement || 0;
}

/**
 * 初始化 SettingsStore 事件监听
 * 监听其他模块的设置变更请求
 */
export function initSettingsStoreEventListeners(): () => void {
  // 可以在这里添加对其他事件的响应
  // 例如：游戏暂停时自动降低音量等

  return () => {
    // 清理函数
  };
}
