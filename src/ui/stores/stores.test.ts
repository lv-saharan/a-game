import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { useSaveStore, initSaveStoreEventListeners, getNextUnlockedLevel, calculateAverageStars } from './saveStore';
import { useSettingsStore, getLanguageName, getThemeName, getThemeUnlockRequirement, AVAILABLE_THEMES, AVAILABLE_LANGUAGES } from './settingsStore';
import { SaveSystem } from '../../data/SaveSystem';
import { EventManager } from '../../core/utils/EventManager';
import { GameEvents } from '../../core/types/events';

describe('Zustand Stores', () => {
  // 清理函数
  let cleanupSaveListeners: (() => void) | null = null;
  let cleanupSettingsListeners: (() => void) | null = null;

  beforeEach(() => {
    // 重置 stores
    useSaveStore.getState().reset();
    useSettingsStore.getState().resetSettings();
    
    // 重置单例
    SaveSystem.reset();
    EventManager.reset();
    
    // 清理 localStorage
    localStorage.clear();
  });

  afterEach(() => {
    if (cleanupSaveListeners) {
      cleanupSaveListeners();
      cleanupSaveListeners = null;
    }
    if (cleanupSettingsListeners) {
      cleanupSettingsListeners();
      cleanupSettingsListeners = null;
    }
    localStorage.clear();
  });

  describe('SaveStore', () => {
    it('应该有正确的初始状态', () => {
      const state = useSaveStore.getState();
      
      expect(state.playerName).toBe('Player');
      expect(state.currentLevel).toBe(1);
      expect(state.totalStars).toBe(0);
      expect(state.coins).toBe(0);
      expect(state.unlockedLevels).toContain(1);
    });

    it('应该能设置玩家名称', () => {
      const store = useSaveStore.getState();
      store.setPlayerName('TestPlayer');
      
      expect(useSaveStore.getState().playerName).toBe('TestPlayer');
    });

    it('应该能设置当前关卡', () => {
      const store = useSaveStore.getState();
      store.setCurrentLevel(5);
      
      expect(useSaveStore.getState().currentLevel).toBe(5);
    });

    it('应该能添加金币', () => {
      const store = useSaveStore.getState();
      store.addCoins(100);
      
      expect(useSaveStore.getState().coins).toBe(100);
    });

    it('不应该添加负数金币', () => {
      const store = useSaveStore.getState();
      store.addCoins(-50);
      
      expect(useSaveStore.getState().coins).toBe(0);
    });

    it('应该能消费金币', () => {
      const store = useSaveStore.getState();
      store.addCoins(100);
      const result = store.spendCoins(30);
      
      expect(result).toBe(true);
      expect(useSaveStore.getState().coins).toBe(70);
    });

    it('金币不足时不应该消费', () => {
      const store = useSaveStore.getState();
      store.addCoins(50);
      const result = store.spendCoins(100);
      
      expect(result).toBe(false);
      expect(useSaveStore.getState().coins).toBe(50);
    });

    it('应该能添加游戏时长', () => {
      const store = useSaveStore.getState();
      store.addPlayTime(3600);
      
      expect(useSaveStore.getState().playTime).toBe(3600);
    });

    describe('关卡管理', () => {
      it('应该能解锁关卡', () => {
        const store = useSaveStore.getState();
        store.unlockLevel(2);
        
        expect(store.isLevelUnlocked(2)).toBe(true);
        expect(useSaveStore.getState().unlockedLevels).toContain(2);
      });

      it('不应该重复解锁已解锁的关卡', () => {
        const store = useSaveStore.getState();
        store.unlockLevel(2);
        store.unlockLevel(2);
        
        const levels = useSaveStore.getState().unlockedLevels;
        const count = levels.filter((l) => l === 2).length;
        expect(count).toBe(1);
      });

      it('应该按顺序解锁关卡', () => {
        const store = useSaveStore.getState();
        store.unlockLevel(5);
        store.unlockLevel(3);
        store.unlockLevel(10);
        
        const levels = useSaveStore.getState().unlockedLevels;
        expect(levels).toEqual([1, 3, 5, 10]);
      });

      it('应该能记录关卡完成', () => {
        const store = useSaveStore.getState();
        store.recordLevelComplete(1, 3, 1000);
        
        expect(store.getLevelStars(1)).toBe(3);
        expect(store.getLevelScore(1)).toBe(1000);
        expect(store.isLevelUnlocked(2)).toBe(true);
        expect(useSaveStore.getState().totalStars).toBe(3);
      });

      it('记录关卡完成时应该更新最高分', () => {
        const store = useSaveStore.getState();
        store.recordLevelComplete(1, 2, 1000);
        store.recordLevelComplete(1, 3, 1500);
        
        expect(store.getLevelStars(1)).toBe(3);
        expect(store.getLevelScore(1)).toBe(1500);
      });

      it('低分不应该覆盖高分', () => {
        const store = useSaveStore.getState();
        store.recordLevelComplete(1, 3, 1500);
        store.recordLevelComplete(1, 2, 1000);
        
        expect(store.getLevelStars(1)).toBe(3);
        expect(store.getLevelScore(1)).toBe(1500);
      });
    });

    describe('道具库存', () => {
      it('应该能添加道具', () => {
        const store = useSaveStore.getState();
        store.addInventoryItem({ itemId: 'eraser', name: '橡皮擦', count: 3, type: 'eraser' });
        
        const item = store.getInventoryItem('eraser');
        expect(item).toBeDefined();
        expect(item?.count).toBe(3);
      });

      it('添加相同道具应该增加数量', () => {
        const store = useSaveStore.getState();
        store.addInventoryItem({ itemId: 'eraser', name: '橡皮擦', count: 3, type: 'eraser' });
        store.addInventoryItem({ itemId: 'eraser', name: '橡皮擦', count: 2, type: 'eraser' });
        
        const item = store.getInventoryItem('eraser');
        expect(item?.count).toBe(5);
      });

      it('应该能移除道具', () => {
        const store = useSaveStore.getState();
        store.addInventoryItem({ itemId: 'eraser', name: '橡皮擦', count: 5, type: 'eraser' });
        const result = store.removeInventoryItem('eraser', 2);
        
        expect(result).toBe(true);
        expect(store.getInventoryItem('eraser')?.count).toBe(3);
      });

      it('使用道具应该减少数量', () => {
        const store = useSaveStore.getState();
        store.addInventoryItem({ itemId: 'eraser', name: '橡皮擦', count: 3, type: 'eraser' });
        const result = store.useItem('eraser');
        
        expect(result).toBe(true);
        expect(store.getInventoryItem('eraser')?.count).toBe(2);
      });

      it('道具数量为零时应该移除', () => {
        const store = useSaveStore.getState();
        store.addInventoryItem({ itemId: 'eraser', name: '橡皮擦', count: 2, type: 'eraser' });
        store.removeInventoryItem('eraser', 2);
        
        expect(store.getInventoryItem('eraser')).toBeUndefined();
      });

      it('移除超过现有数量应该失败', () => {
        const store = useSaveStore.getState();
        store.addInventoryItem({ itemId: 'eraser', name: '橡皮擦', count: 2, type: 'eraser' });
        const result = store.removeInventoryItem('eraser', 5);
        
        expect(result).toBe(false);
        expect(store.getInventoryItem('eraser')?.count).toBe(2);
      });
    });

    describe('每日签到', () => {
      it('应该能领取每日奖励', () => {
        const store = useSaveStore.getState();
        store.claimDailyReward('day1');
        
        expect(store.isDailyRewardClaimed('day1')).toBe(true);
        expect(useSaveStore.getState().daily.totalClaimed).toBe(1);
      });

      it('未领取的奖励应该返回 false', () => {
        const store = useSaveStore.getState();
        
        expect(store.isDailyRewardClaimed('day1')).toBe(false);
      });
    });

    describe('统计数据', () => {
      it('应该能记录消除', () => {
        const store = useSaveStore.getState();
        store.recordMatch(5);
        
        expect(useSaveStore.getState().stats.totalMatches).toBe(1);
        expect(useSaveStore.getState().stats.maxCombo).toBe(5);
      });

      it('应该更新最高连击', () => {
        const store = useSaveStore.getState();
        store.recordMatch(5);
        store.recordMatch(10);
        store.recordMatch(3);
        
        expect(useSaveStore.getState().stats.maxCombo).toBe(10);
      });

      it('应该能更新统计数据', () => {
        const store = useSaveStore.getState();
        store.updateStats({ totalLevelsCompleted: 5 });
        
        expect(useSaveStore.getState().stats.totalLevelsCompleted).toBe(5);
      });

      it('记录关卡完成应该增加统计', () => {
        const store = useSaveStore.getState();
        store.recordLevelEnd(true);
        
        expect(useSaveStore.getState().stats.totalLevelsCompleted).toBe(1);
      });
    });

    describe('工具函数', () => {
      it('getNextUnlockedLevel 应该返回下一关', () => {
        const next = getNextUnlockedLevel(1, [1, 2, 3, 5]);
        expect(next).toBe(2);
      });

      it('getNextUnlockedLevel 没有下一关时返回最后一关', () => {
        const next = getNextUnlockedLevel(5, [1, 2, 3, 5]);
        expect(next).toBe(5);
      });

      it('calculateAverageStars 应该计算平均星级', () => {
        const avg = calculateAverageStars({ 1: 3, 2: 2, 3: 1 });
        expect(avg).toBe(2);
      });

      it('calculateAverageStars 没有星级时返回 0', () => {
        const avg = calculateAverageStars({});
        expect(avg).toBe(0);
      });
    });

    describe('事件监听', () => {
      it('应该能初始化事件监听', () => {
        cleanupSaveListeners = initSaveStoreEventListeners();
        expect(cleanupSaveListeners).toBeTypeOf('function');
      });

      it('应该响应关卡完成事件', () => {
        cleanupSaveListeners = initSaveStoreEventListeners();
        const eventManager = EventManager.getInstance();
        
        eventManager.emit(GameEvents.LEVEL_COMPLETE, {
          levelId: 1,
          stars: 3,
          score: 1000,
        });
        
        expect(useSaveStore.getState().getLevelStars(1)).toBe(3);
      });

      it('应该响应消除事件', () => {
        cleanupSaveListeners = initSaveStoreEventListeners();
        const eventManager = EventManager.getInstance();
        
        eventManager.emit(GameEvents.TILE_MATCHED, { combo: 5 });
        
        expect(useSaveStore.getState().stats.totalMatches).toBe(1);
        expect(useSaveStore.getState().stats.maxCombo).toBe(5);
      });
    });
  });

  describe('SettingsStore', () => {
    it('应该有正确的初始状态', () => {
      const state = useSettingsStore.getState();
      
      expect(state.soundEnabled).toBe(true);
      expect(state.musicEnabled).toBe(true);
      expect(state.language).toBe('zh-CN');
      expect(state.theme).toBe('classic');
      expect(state.masterVolume).toBe(80);
    });

    it('应该能切换音效', () => {
      const store = useSettingsStore.getState();
      store.setSoundEnabled(false);
      
      expect(useSettingsStore.getState().soundEnabled).toBe(false);
    });

    it('应该能切换音乐', () => {
      const store = useSettingsStore.getState();
      store.setMusicEnabled(false);
      
      expect(useSettingsStore.getState().musicEnabled).toBe(false);
    });

    it('应该能设置语言', () => {
      const store = useSettingsStore.getState();
      store.setLanguage('en-US');
      
      expect(useSettingsStore.getState().language).toBe('en-US');
    });

    it('应该能设置主题', () => {
      const store = useSettingsStore.getState();
      store.setTheme('forest');
      
      expect(useSettingsStore.getState().theme).toBe('forest');
    });

    it('应该能批量更新设置', () => {
      const store = useSettingsStore.getState();
      store.updateSettings({ soundEnabled: false, language: 'en-US' });
      
      expect(useSettingsStore.getState().soundEnabled).toBe(false);
      expect(useSettingsStore.getState().language).toBe('en-US');
    });

    it('应该能重置设置', () => {
      const store = useSettingsStore.getState();
      store.setSoundEnabled(false);
      store.setLanguage('en-US');
      store.resetSettings();
      
      expect(useSettingsStore.getState().soundEnabled).toBe(true);
      expect(useSettingsStore.getState().language).toBe('zh-CN');
    });

    describe('便捷切换方法', () => {
      it('toggleSound 应该切换音效状态', () => {
        const store = useSettingsStore.getState();
        store.toggleSound();
        
        expect(useSettingsStore.getState().soundEnabled).toBe(false);
        
        store.toggleSound();
        expect(useSettingsStore.getState().soundEnabled).toBe(true);
      });

      it('toggleMusic 应该切换音乐状态', () => {
        const store = useSettingsStore.getState();
        store.toggleMusic();
        
        expect(useSettingsStore.getState().musicEnabled).toBe(false);
      });

      it('toggleHints 应该切换提示状态', () => {
        const store = useSettingsStore.getState();
        store.toggleHints();
        
        expect(useSettingsStore.getState().showHints).toBe(false);
      });
    });

    describe('音量控制', () => {
      it('应该能设置主音量', () => {
        const store = useSettingsStore.getState();
        store.setMasterVolume(50);
        
        expect(useSettingsStore.getState().masterVolume).toBe(50);
      });

      it('音量应该被限制在 0-100 范围内', () => {
        const store = useSettingsStore.getState();
        store.setMasterVolume(150);
        
        expect(useSettingsStore.getState().masterVolume).toBe(100);
        
        store.setMasterVolume(-10);
        expect(useSettingsStore.getState().masterVolume).toBe(0);
      });

      it('应该能设置 BGM 音量', () => {
        const store = useSettingsStore.getState();
        store.setBgmVolume(60);
        
        expect(useSettingsStore.getState().bgmVolume).toBe(60);
      });

      it('应该能设置 SFX 音量', () => {
        const store = useSettingsStore.getState();
        store.setSfxVolume(90);
        
        expect(useSettingsStore.getState().sfxVolume).toBe(90);
      });
    });

    describe('主题解锁', () => {
      it('应该能检查主题是否解锁', () => {
        const store = useSettingsStore.getState();
        
        expect(store.isThemeUnlocked('classic', 0)).toBe(true);
        expect(store.isThemeUnlocked('forest', 50)).toBe(false);
        expect(store.isThemeUnlocked('forest', 100)).toBe(true);
        expect(store.isThemeUnlocked('ocean', 300)).toBe(true);
      });

      it('特殊主题应该默认不解锁', () => {
        const store = useSettingsStore.getState();
        
        expect(store.isThemeUnlocked('halloween', 1000)).toBe(false);
      });

      it('应该能获取已解锁主题列表', () => {
        const store = useSettingsStore.getState();
        const unlocked = store.getUnlockedThemes(300);
        
        expect(unlocked.length).toBe(3);
        expect(unlocked.map((t) => t.id)).toContain('classic');
        expect(unlocked.map((t) => t.id)).toContain('forest');
        expect(unlocked.map((t) => t.id)).toContain('ocean');
      });
    });

    describe('工具函数', () => {
      it('getLanguageName 应该返回语言名称', () => {
        expect(getLanguageName('zh-CN')).toBe('简体中文');
        expect(getLanguageName('en-US')).toBe('English');
        expect(getLanguageName('ja-JP')).toBe('日本語');
      });

      it('getLanguageName 未知语言应该返回默认', () => {
        expect(getLanguageName('unknown' as never)).toBe('简体中文');
      });

      it('getThemeName 应该返回主题名称', () => {
        expect(getThemeName('classic')).toBe('经典');
        expect(getThemeName('forest')).toBe('森林');
        expect(getThemeName('ocean')).toBe('海洋');
      });

      it('getThemeName 未知主题应该返回默认', () => {
        expect(getThemeName('unknown' as never)).toBe('经典');
      });

      it('getThemeUnlockRequirement 应该返回解锁需求', () => {
        expect(getThemeUnlockRequirement('classic')).toBe(0);
        expect(getThemeUnlockRequirement('forest')).toBe(100);
        expect(getThemeUnlockRequirement('space')).toBe(500);
      });
    });

    describe('常量', () => {
      it('AVAILABLE_LANGUAGES 应该包含所有语言', () => {
        expect(AVAILABLE_LANGUAGES.length).toBe(3);
        expect(AVAILABLE_LANGUAGES.map((l) => l.code)).toContain('zh-CN');
        expect(AVAILABLE_LANGUAGES.map((l) => l.code)).toContain('en-US');
        expect(AVAILABLE_LANGUAGES.map((l) => l.code)).toContain('ja-JP');
      });

      it('AVAILABLE_THEMES 应该包含所有主题', () => {
        expect(AVAILABLE_THEMES.length).toBe(6);
        expect(AVAILABLE_THEMES.map((t) => t.id)).toContain('classic');
        expect(AVAILABLE_THEMES.map((t) => t.id)).toContain('forest');
        expect(AVAILABLE_THEMES.map((t) => t.id)).toContain('ocean');
        expect(AVAILABLE_THEMES.map((t) => t.id)).toContain('space');
      });
    });
  });
});
