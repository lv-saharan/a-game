// 主题系统类型定义

/**
 * 主题解锁要求类型
 */
export type UnlockRequirement =
  | { type: 'default' }
  | { type: 'stars'; stars: number }
  | { type: 'event'; event: string }
  | { type: 'achievement'; achievementId: string };

/**
 * 主题配置接口
 */
export interface ThemeConfig {
  id: string;
  name: string;
  nameEn: string;
  description: string;
  backgroundColor: string;
  gemColors: {
    red: string;
    blue: string;
    green: string;
    yellow: string;
    purple: string;
    orange: string;
  };
  unlockRequirement: UnlockRequirement;
}

/**
 * 可用主题ID
 */
export type ThemeId = 'classic' | 'forest' | 'ocean' | 'space' | 'halloween' | 'spring';

/**
 * 主题列表
 */
export const AVAILABLE_THEMES: ThemeId[] = [
  'classic',
  'forest',
  'ocean',
  'space',
  'halloween',
  'spring',
];

/**
 * 默认主题
 */
export const DEFAULT_THEME: ThemeId = 'classic';
