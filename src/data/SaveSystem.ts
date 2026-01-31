import {
  SAVE_VERSION,
  DEFAULT_SAVE_DATA,
  type GameSaveData,
  type SaveExportData,
  type Achievement,
  type InventoryItem,
} from '../data/types/save';
import type { LevelProgress } from '../data/types/level';
import type { ThemeId } from '../data/types/theme';

/**
 * 每日签到奖励配置
 */
export interface DailyReward {
  day: number;
  coins: number;
  items?: InventoryItem[];
  description: string;
}

/**
 * 每日签到奖励列表（7天循环）
 */
export const DAILY_REWARDS: DailyReward[] = [
  { day: 1, coins: 100, description: '第1天：100金币' },
  { day: 2, coins: 200, description: '第2天：200金币' },
  { day: 3, coins: 300, items: [{ itemId: 'eraser', name: '橡皮擦', count: 1, type: 'eraser' }], description: '第3天：300金币 + 橡皮擦×1' },
  { day: 4, coins: 400, description: '第4天：400金币' },
  { day: 5, coins: 500, items: [{ itemId: 'bomb', name: '炸弹', count: 1, type: 'bomb' }], description: '第5天：500金币 + 炸弹×1' },
  { day: 6, coins: 800, description: '第6天：800金币' },
  { day: 7, coins: 1000, items: [
    { itemId: 'wand', name: '魔棒', count: 1, type: 'wand' },
    { itemId: 'extra_moves', name: '额外步数', count: 1, type: 'extra_moves' }
  ], description: '第7天：1000金币 + 魔棒×1 + 额外步数×1' },
];

/**
 * 获取今日奖励配置
 * @param consecutiveDays 连续签到天数
 * @returns 今日奖励配置
 */
export function getDailyReward(consecutiveDays: number): DailyReward {
  // 7天循环，超过7天按第7天计算
  const day = Math.min(consecutiveDays, 7);
  const reward = DAILY_REWARDS.find(r => r.day === day) || DAILY_REWARDS[0];
  
  // 如果连续超过7天，额外增加金币奖励
  if (consecutiveDays > 7) {
    const extraBonus = (consecutiveDays - 7) * 50;
    return {
      ...reward,
      coins: reward.coins + extraBonus,
      description: `${reward.description} + 连续签到奖励${extraBonus}金币`
    };
  }
  
  return reward;
}

/**
 * 存储系统 - 管理游戏存档的保存、加载、导出、导入
 * 使用 localStorage 作为存储后端
 * 设计模式：单例模式（Singleton）
 */
export class SaveSystem {
  private static instance: SaveSystem | null = null;

  // localStorage 键名
  private readonly SAVE_KEY = 'match3_save_data';
  private readonly VERSION_KEY = 'match3_version';

  // 存储空间警告阈值（约4MB）
  private readonly STORAGE_WARNING_THRESHOLD = 4 * 1024 * 1024;

  private constructor() {}

  /**
   * 获取 SaveSystem 单例实例
   */
  static getInstance(): SaveSystem {
    if (!SaveSystem.instance) {
      SaveSystem.instance = new SaveSystem();
    }
    return SaveSystem.instance;
  }

  /**
   * 重置单例（用于测试）
   */
  static reset(): void {
    SaveSystem.instance = null;
  }

  /**
   * 保存游戏数据到 localStorage
   * @param data 游戏存档数据
   * @returns 是否保存成功
   */
  save(data: GameSaveData): boolean {
    try {
      // 更新版本号和时间戳
      const dataToSave: GameSaveData = {
        ...data,
        version: SAVE_VERSION,
        timestamp: Date.now(),
      };

      const json = JSON.stringify(dataToSave);
      localStorage.setItem(this.SAVE_KEY, json);
      localStorage.setItem(this.VERSION_KEY, SAVE_VERSION);

      console.log('[SaveSystem] Game saved successfully');
      return true;
    } catch (error) {
      console.error('[SaveSystem] Save failed:', error);
      return false;
    }
  }

  /**
   * 从 localStorage 加载游戏数据
   * @returns 游戏存档数据，如果没有则返回 null
   */
  load(): GameSaveData | null {
    try {
      const json = localStorage.getItem(this.SAVE_KEY);
      if (!json) {
        console.log('[SaveSystem] No save data found');
        return null;
      }

      const data = JSON.parse(json) as GameSaveData;
      
      // 数据迁移（如果版本不匹配）
      const migratedData = this.migrateData(data);
      
      console.log('[SaveSystem] Game loaded successfully');
      return migratedData;
    } catch (error) {
      console.error('[SaveSystem] Load failed:', error);
      return null;
    }
  }

  /**
   * 加载存档或返回默认数据
   * @returns 游戏存档数据（如果无存档则返回默认数据）
   */
  loadOrDefault(): GameSaveData {
    const data = this.load();
    if (data) {
      return data;
    }
    
    // 返回默认数据的深拷贝
    return this.deepClone(DEFAULT_SAVE_DATA);
  }

  /**
   * 导出存档为 Base64 字符串（用于备份）
   * @returns Base64 编码的存档字符串
   */
  export(): string {
    try {
      const data = this.load();
      if (!data) {
        throw new Error('No save data to export');
      }

      const exportData: SaveExportData = {
        version: SAVE_VERSION,
        exportedAt: Date.now(),
        data,
        checksum: this.calculateChecksum(data),
      };

      const json = JSON.stringify(exportData);
      return btoa(json);
    } catch (error) {
      console.error('[SaveSystem] Export failed:', error);
      throw error;
    }
  }

  /**
   * 从 Base64 字符串导入存档
   * @param encoded Base64 编码的存档字符串
   * @returns 是否导入成功
   */
  import(encoded: string): boolean {
    try {
      const json = atob(encoded);
      const exportData = JSON.parse(json) as SaveExportData;

      // 验证数据完整性
      if (exportData.checksum) {
        const expectedChecksum = this.calculateChecksum(exportData.data);
        if (exportData.checksum !== expectedChecksum) {
          console.warn('[SaveSystem] Import checksum mismatch, data may be corrupted');
        }
      }

      // 迁移数据到当前版本
      const migratedData = this.migrateData(exportData.data);
      
      return this.save(migratedData);
    } catch (error) {
      console.error('[SaveSystem] Import failed:', error);
      return false;
    }
  }

  /**
   * 清除所有存档数据
   */
  clear(): void {
    try {
      localStorage.removeItem(this.SAVE_KEY);
      localStorage.removeItem(this.VERSION_KEY);
      console.log('[SaveSystem] Save data cleared');
    } catch (error) {
      console.error('[SaveSystem] Clear failed:', error);
    }
  }

  /**
   * 检查是否存在存档
   */
  hasSave(): boolean {
    return localStorage.getItem(this.SAVE_KEY) !== null;
  }

  /**
   * 获取存档版本号
   */
  getSaveVersion(): string | null {
    return localStorage.getItem(this.VERSION_KEY);
  }

  /**
   * 数据迁移 - 将旧版本数据升级到当前版本
   * @param data 任意版本的游戏数据
   * @returns 当前版本的游戏数据
   */
  migrateData(data: unknown): GameSaveData {
    if (!data || typeof data !== 'object') {
      console.warn('[SaveSystem] Invalid data, returning default');
      return this.deepClone(DEFAULT_SAVE_DATA);
    }

    const dataObj = data as Record<string, unknown>;
    const dataVersion = (dataObj.version as string) || '0.0.0';

    // 如果版本已经是最新，直接返回
    if (dataVersion === SAVE_VERSION) {
      return data as GameSaveData;
    }

    console.log(`[SaveSystem] Migrating data from ${dataVersion} to ${SAVE_VERSION}`);

    // 从默认数据开始，合并旧数据
    let migrated = this.deepClone(DEFAULT_SAVE_DATA);

    // 迁移玩家数据
    if (dataObj.player && typeof dataObj.player === 'object') {
      const player = dataObj.player as Record<string, unknown>;
      migrated.player = {
        ...migrated.player,
        name: (player.name as string) || migrated.player.name,
        level: (player.level as number) || migrated.player.level,
        stars: (player.stars as number) || migrated.player.stars,
        coins: (player.coins as number) || migrated.player.coins,
        playTime: (player.playTime as number) || migrated.player.playTime,
      };
    }

    // 迁移进度数据
    if (dataObj.progress && typeof dataObj.progress === 'object') {
      const progress = dataObj.progress as Record<string, unknown>;
      migrated.progress = {
        unlockedLevels: Array.isArray(progress.unlockedLevels) 
          ? progress.unlockedLevels 
          : migrated.progress.unlockedLevels,
        levelStars: (progress.levelStars as Record<number, number>) || migrated.progress.levelStars,
        levelScores: (progress.levelScores as Record<number, number>) || migrated.progress.levelScores,
        levelProgress: (progress.levelProgress as Record<number, LevelProgress>) || migrated.progress.levelProgress,
        bestCombinations: (progress.bestCombinations as Record<number, number>) || migrated.progress.bestCombinations,
      };
    }

    // 迁移设置
    if (dataObj.settings && typeof dataObj.settings === 'object') {
      const settings = dataObj.settings as Record<string, unknown>;
      migrated.settings = {
        ...migrated.settings,
        soundEnabled: (settings.soundEnabled as boolean) ?? migrated.settings.soundEnabled,
        musicEnabled: (settings.musicEnabled as boolean) ?? migrated.settings.musicEnabled,
        effectsEnabled: (settings.effectsEnabled as boolean) ?? migrated.settings.effectsEnabled,
        vibrationEnabled: (settings.vibrationEnabled as boolean) ?? migrated.settings.vibrationEnabled,
        language: (settings.language as string) || migrated.settings.language,
        theme: ((settings.theme as ThemeId) || migrated.settings.theme) as ThemeId,
        showHints: (settings.showHints as boolean) ?? migrated.settings.showHints,
      };
    }

    // 迁移成就
    if (dataObj.achievements && Array.isArray(dataObj.achievements)) {
      migrated.achievements = dataObj.achievements as Achievement[];
    }

    // 迁移道具库存
    if (dataObj.inventory && Array.isArray(dataObj.inventory)) {
      migrated.inventory = dataObj.inventory as typeof migrated.inventory;
    }

    // 迁移每日签到
    if (dataObj.daily && typeof dataObj.daily === 'object') {
      const daily = dataObj.daily as Record<string, unknown>;
      migrated.daily = {
        lastLoginDate: (daily.lastLoginDate as string) || migrated.daily.lastLoginDate,
        consecutiveDays: (daily.consecutiveDays as number) || migrated.daily.consecutiveDays,
        claimedRewards: Array.isArray(daily.claimedRewards) 
          ? daily.claimedRewards 
          : migrated.daily.claimedRewards,
        totalClaimed: (daily.totalClaimed as number) || migrated.daily.totalClaimed,
      };
    }

    // 迁移统计数据
    if (dataObj.stats && typeof dataObj.stats === 'object') {
      const stats = dataObj.stats as Record<string, unknown>;
      migrated.stats = {
        totalPlayTime: (stats.totalPlayTime as number) || migrated.stats.totalPlayTime,
        totalLevelsCompleted: (stats.totalLevelsCompleted as number) || migrated.stats.totalLevelsCompleted,
        totalMatches: (stats.totalMatches as number) || migrated.stats.totalMatches,
        maxCombo: (stats.maxCombo as number) || migrated.stats.maxCombo,
        totalScore: (stats.totalScore as number) || migrated.stats.totalScore,
        averageStars: (stats.averageStars as number) || migrated.stats.averageStars,
        firstLoginDate: (stats.firstLoginDate as string) || migrated.stats.firstLoginDate,
        lastLoginDate: (stats.lastLoginDate as string) || migrated.stats.lastLoginDate,
      };
    }

    // 更新版本号
    migrated.version = SAVE_VERSION;
    migrated.timestamp = Date.now();

    console.log('[SaveSystem] Data migration completed');
    return migrated;
  }

  /**
   * 检查存储空间使用情况
   * @returns 存储使用信息
   */
  checkStorageUsage(): { used: number; total: number; percentage: number } {
    let used = 0;
    for (const key in localStorage) {
      if (localStorage.hasOwnProperty(key)) {
        used += localStorage[key].length + key.length;
      }
    }
    const total = 5 * 1024 * 1024; // localStorage 通常限制约 5MB
    const percentage = (used / total) * 100;

    // 如果超过阈值，发出警告
    if (used > this.STORAGE_WARNING_THRESHOLD) {
      console.warn(`[SaveSystem] Storage usage high: ${percentage.toFixed(1)}%`);
    }

    return { used, total, percentage };
  }

  /**
   * 更新玩家最后登录日期
   * @param data 当前存档数据
   * @returns 更新后的存档数据
   */
  updateLoginDate(data: GameSaveData): GameSaveData {
    const today = new Date().toISOString().split('T')[0];
    const updated = this.deepClone(data);
    
    // 更新最后登录日期
    updated.stats.lastLoginDate = today;
    
    // 如果是首次登录
    if (!updated.stats.firstLoginDate) {
      updated.stats.firstLoginDate = today;
    }

    // 处理每日签到连续天数
    const lastLogin = updated.daily.lastLoginDate;
    if (lastLogin) {
      const lastDate = new Date(lastLogin);
      const todayDate = new Date(today);
      const diffDays = Math.floor((todayDate.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));

      if (diffDays === 1) {
        // 连续登录
        updated.daily.consecutiveDays += 1;
      } else if (diffDays > 1) {
        // 断签，重置
        updated.daily.consecutiveDays = 1;
        updated.daily.claimedRewards = [];
      }
      // diffDays === 0 表示今天已经登录过，不做处理
    } else {
      // 首次登录
      updated.daily.consecutiveDays = 1;
    }

    updated.daily.lastLoginDate = today;
    return updated;
  }

  /**
   * 检查今日是否可以签到
   * @param data 当前存档数据
   * @returns 是否可以签到
   */
  canCheckInToday(data: GameSaveData): boolean {
    const today = new Date().toISOString().split('T')[0];
    const todayRewardId = `daily_${today}`;
    return !data.daily.claimedRewards.includes(todayRewardId);
  }

  /**
   * 执行每日签到并发放奖励
   * @param data 当前存档数据
   * @returns 签到结果，包含奖励信息和更新后的数据
   */
  checkIn(data: GameSaveData): { 
    success: boolean; 
    reward?: DailyReward; 
    data: GameSaveData;
    message: string;
  } {
    const today = new Date().toISOString().split('T')[0];
    const todayRewardId = `daily_${today}`;
    
    // 检查是否已经签到过
    if (data.daily.claimedRewards.includes(todayRewardId)) {
      return {
        success: false,
        data,
        message: '今日已经签到过了，明天再来吧！'
      };
    }

    // 更新登录日期（处理连续天数）
    let updated = this.updateLoginDate(data);
    
    // 获取今日奖励
    const reward = getDailyReward(updated.daily.consecutiveDays);
    
    // 发放金币奖励
    updated.player.coins += reward.coins;
    
    // 发放道具奖励
    if (reward.items) {
      for (const item of reward.items) {
        const existingItem = updated.inventory.find(i => i.itemId === item.itemId);
        if (existingItem) {
          existingItem.count += item.count;
        } else {
          updated.inventory.push({ ...item });
        }
      }
    }
    
    // 记录已领取的奖励
    updated.daily.claimedRewards.push(todayRewardId);
    updated.daily.totalClaimed += 1;
    
    // 保存数据
    this.save(updated);
    
    return {
      success: true,
      reward,
      data: updated,
      message: `签到成功！连续签到${updated.daily.consecutiveDays}天，获得${reward.description}`
    };
  }

  /**
   * 获取今日签到奖励预览（不实际发放）
   * @param data 当前存档数据
   * @returns 今日奖励配置
   */
  getTodayRewardPreview(data: GameSaveData): DailyReward {
    // 先计算连续天数（不修改数据）
    const today = new Date().toISOString().split('T')[0];
    let consecutiveDays = data.daily.consecutiveDays;
    
    const lastLogin = data.daily.lastLoginDate;
    if (lastLogin) {
      const lastDate = new Date(lastLogin);
      const todayDate = new Date(today);
      const diffDays = Math.floor((todayDate.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
      
      if (diffDays === 1) {
        consecutiveDays += 1;
      } else if (diffDays > 1) {
        consecutiveDays = 1;
      }
      // diffDays === 0 保持原天数
    } else {
      consecutiveDays = 1;
    }
    
    return getDailyReward(consecutiveDays);
  }

  /**
   * 计算数据校验和（简单的字符串哈希）
   * @param data 游戏数据
   * @returns 校验和字符串
   */
  private calculateChecksum(data: GameSaveData): string {
    const str = JSON.stringify(data);
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // 转换为 32bit 整数
    }
    return hash.toString(16);
  }

  /**
   * 深拷贝对象
   * @param obj 要拷贝的对象
   * @returns 深拷贝后的对象
   */
  private deepClone<T>(obj: T): T {
    return JSON.parse(JSON.stringify(obj));
  }
}
