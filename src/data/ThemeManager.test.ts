import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { ThemeManager } from './ThemeManager';
import { DEFAULT_THEME } from './types/theme';

describe('ThemeManager', () => {
  let themeManager: ThemeManager;

  beforeEach(() => {
    ThemeManager.reset();
    themeManager = ThemeManager.getInstance();
  });

  afterEach(() => {
    ThemeManager.reset();
  });

  describe('单例模式', () => {
    it('应该返回相同的实例', () => {
      const instance1 = ThemeManager.getInstance();
      const instance2 = ThemeManager.getInstance();
      expect(instance1).toBe(instance2);
    });

    it('reset 后应该创建新实例', () => {
      const instance1 = ThemeManager.getInstance();
      ThemeManager.reset();
      const instance2 = ThemeManager.getInstance();
      expect(instance1).not.toBe(instance2);
    });
  });

  describe('主题加载', () => {
    it('应该加载所有主题配置', () => {
      const themes = themeManager.getAllThemes();
      expect(themes.length).toBeGreaterThan(0);
    });

    it('应该包含默认主题', () => {
      const defaultTheme = themeManager.getTheme(DEFAULT_THEME);
      expect(defaultTheme).toBeDefined();
      expect(defaultTheme?.id).toBe(DEFAULT_THEME);
    });

    it('主题应该包含必要的属性', () => {
      const theme = themeManager.getTheme('classic');
      expect(theme).toBeDefined();
      expect(theme?.name).toBeDefined();
      expect(theme?.description).toBeDefined();
      expect(theme?.backgroundColor).toBeDefined();
      expect(theme?.gemColors).toBeDefined();
      expect(theme?.unlockRequirement).toBeDefined();
    });
  });

  describe('主题切换', () => {
    it('默认主题应该是 classic', () => {
      expect(themeManager.getCurrentThemeId()).toBe(DEFAULT_THEME);
    });

    it('应该切换到已解锁的主题', () => {
      const result = themeManager.setTheme('classic');
      expect(result).toBe(true);
      expect(themeManager.getCurrentThemeId()).toBe('classic');
    });

    it('不应该切换到未解锁的主题', () => {
      // 先确保 forest 未解锁
      if (!themeManager.isThemeUnlocked('forest')) {
        const result = themeManager.setTheme('forest');
        expect(result).toBe(false);
      }
    });

    it('不应该切换到不存在的主题', () => {
      const result = themeManager.setTheme('non_existent' as any);
      expect(result).toBe(false);
    });
  });

  describe('主题解锁', () => {
    it('默认主题应该始终解锁', () => {
      expect(themeManager.isThemeUnlocked(DEFAULT_THEME)).toBe(true);
    });

    it('应该解锁主题', () => {
      const result = themeManager.unlockTheme('forest');
      expect(result).toBe(true);
      expect(themeManager.isThemeUnlocked('forest')).toBe(true);
    });

    it('重复解锁不应该报错', () => {
      themeManager.unlockTheme('forest');
      const result = themeManager.unlockTheme('forest');
      expect(result).toBe(true);
    });

    it('不应该解锁不存在的主题', () => {
      const result = themeManager.unlockTheme('non_existent');
      expect(result).toBe(false);
    });
  });

  describe('解锁条件检查', () => {
    it('经典主题应该始终满足解锁条件', () => {
      const canUnlock = themeManager.checkUnlockCondition('classic', 0);
      expect(canUnlock).toBe(true);
    });

    it('森林主题需要100星', () => {
      const canUnlockWith50 = themeManager.checkUnlockCondition('forest', 50);
      const canUnlockWith100 = themeManager.checkUnlockCondition('forest', 100);
      const canUnlockWith200 = themeManager.checkUnlockCondition('forest', 200);
      
      expect(canUnlockWith50).toBe(false);
      expect(canUnlockWith100).toBe(true);
      expect(canUnlockWith200).toBe(true);
    });

    it('海洋主题需要300星', () => {
      const canUnlockWith200 = themeManager.checkUnlockCondition('ocean', 200);
      const canUnlockWith300 = themeManager.checkUnlockCondition('ocean', 300);
      
      expect(canUnlockWith200).toBe(false);
      expect(canUnlockWith300).toBe(true);
    });

    it('太空主题需要500星', () => {
      const canUnlockWith400 = themeManager.checkUnlockCondition('space', 400);
      const canUnlockWith500 = themeManager.checkUnlockCondition('space', 500);
      
      expect(canUnlockWith400).toBe(false);
      expect(canUnlockWith500).toBe(true);
    });
  });

  describe('自动解锁', () => {
    it('应该自动解锁满足条件的主题', () => {
      const newlyUnlocked = themeManager.tryUnlockThemes(100);
      expect(newlyUnlocked).toContain('forest');
    });

    it('不应该重复解锁已解锁的主题', () => {
      themeManager.tryUnlockThemes(100);
      const newlyUnlocked = themeManager.tryUnlockThemes(100);
      expect(newlyUnlocked).not.toContain('forest');
    });

    it('应该解锁多个主题', () => {
      const newlyUnlocked = themeManager.tryUnlockThemes(500);
      expect(newlyUnlocked).toContain('forest');
      expect(newlyUnlocked).toContain('ocean');
      expect(newlyUnlocked).toContain('space');
    });
  });

  describe('解锁进度', () => {
    it('已解锁主题进度应该是100%', () => {
      themeManager.unlockTheme('forest');
      const progress = themeManager.getUnlockProgress('forest', 50);
      expect(progress).toBe(100);
    });

    it('应该正确计算解锁进度', () => {
      const progress50 = themeManager.getUnlockProgress('forest', 50);
      const progress75 = themeManager.getUnlockProgress('forest', 75);
      const progress100 = themeManager.getUnlockProgress('forest', 100);
      
      expect(progress50).toBe(50);
      expect(progress75).toBe(75);
      expect(progress100).toBe(100);
    });

    it('进度不应该超过100%', () => {
      const progress = themeManager.getUnlockProgress('forest', 200);
      expect(progress).toBe(100);
    });
  });

  describe('获取主题列表', () => {
    it('应该获取已解锁主题列表', () => {
      themeManager.unlockTheme('forest');
      const unlocked = themeManager.getUnlockedThemes();
      expect(unlocked.some(t => t.id === 'forest')).toBe(true);
    });

    it('应该获取未解锁主题列表', () => {
      const locked = themeManager.getLockedThemes();
      expect(locked.some(t => t.id === 'classic')).toBe(false); // classic 默认解锁
    });
  });

  describe('宝石颜色', () => {
    it('应该返回当前主题的宝石颜色', () => {
      const color = themeManager.getGemColor('red');
      expect(color).toBeDefined();
      expect(typeof color).toBe('string');
    });

    it('不同主题应该有不同的颜色', () => {
      const classicColor = themeManager.getGemColor('red');
      
      themeManager.unlockTheme('forest');
      themeManager.setTheme('forest');
      const forestColor = themeManager.getGemColor('red');
      
      expect(classicColor).not.toBe(forestColor);
    });
  });

  describe('背景颜色', () => {
    it('应该返回当前主题的背景颜色', () => {
      const bgColor = themeManager.getBackgroundColor();
      expect(bgColor).toBeDefined();
      expect(typeof bgColor).toBe('string');
    });
  });

  describe('存档导入导出', () => {
    it('应该导出已解锁主题', () => {
      themeManager.unlockTheme('forest');
      themeManager.unlockTheme('ocean');
      
      const exported = themeManager.exportUnlockedThemes();
      expect(exported).toContain('forest');
      expect(exported).toContain('ocean');
    });

    it('应该从存档加载已解锁主题', () => {
      themeManager.loadUnlockedThemes(['forest', 'ocean']);
      
      expect(themeManager.isThemeUnlocked('forest')).toBe(true);
      expect(themeManager.isThemeUnlocked('ocean')).toBe(true);
    });

    it('加载不存在的主题不应该报错', () => {
      expect(() => {
        themeManager.loadUnlockedThemes(['non_existent']);
      }).not.toThrow();
    });
  });

  describe('重置功能', () => {
    it('应该重置主题管理器', () => {
      themeManager.unlockTheme('forest');
      themeManager.setTheme('forest');
      
      themeManager.reset();
      
      expect(themeManager.getCurrentThemeId()).toBe(DEFAULT_THEME);
      expect(themeManager.isThemeUnlocked('forest')).toBe(false);
    });

    it('重置后默认主题应该仍然解锁', () => {
      themeManager.reset();
      expect(themeManager.isThemeUnlocked(DEFAULT_THEME)).toBe(true);
    });
  });
});
