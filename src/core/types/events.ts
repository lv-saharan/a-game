// 游戏事件类型定义

/**
 * 游戏事件枚举
 * 所有游戏内事件统一在此定义，用于 EventManager 的事件总线通信
 *
 * 事件分类:
 * 1. 逻辑事件: 由状态机/管理器发出，触发状态转换
 * 2. 动画事件: 由GameScene发出，通知动画完成
 * 3. 视觉事件: 通知UI层显示效果
 */
export enum GameEvents {
  // ==================== 棋子相关事件 ====================
  TILE_SELECTED = 'tile_selected', // 棋子被选中（视觉事件）
  TILE_DESELECTED = 'tile_deselected', // 棋子取消选中（视觉事件）
  TILE_SWAPPED = 'tile_swapped', // 棋子交换请求（逻辑事件，由IdleState发出）
  TILE_MATCHED = 'tile_matched', // 棋子匹配消除（视觉事件，通知GameScene播放动画）
  TILE_CREATED = 'tile_created', // 新棋子生成（视觉事件，通知GameScene创建精灵）
  TILE_FALLING = 'tile_falling', // 棋子开始下落（视觉事件，通知GameScene播放动画）

  // ==================== 逻辑事件（状态机使用） ====================
  SWAP_VALIDATED = 'swap_validated', // 交换验证通过（逻辑事件，由GameStateMachine发出）
  SWAP_CANCELLED = 'swap_cancelled', // 交换无效（逻辑事件，由GameStateMachine发出）
  ELIMINATION_COMPLETE = 'elimination_complete', // 消除逻辑完成（逻辑事件，由MatchingState发出）
  GRAVITY_COMPLETE = 'gravity_complete', // 重力下落逻辑完成（逻辑事件，由FallingState发出）

  // ==================== 动画事件（由GameScene发出） ====================
  SWAP_ANIMATION_COMPLETE = 'swap_animation_complete', // 交换动画完成（由GameScene发出）
  ELIMINATE_ANIMATION_COMPLETE = 'eliminate_animation_complete', // 消除动画完成（由GameScene发出）
  FALL_ANIMATION_COMPLETE = 'fall_animation_complete', // 下落动画完成（由GameScene发出）
  TILE_CREATION_ANIMATION_COMPLETE = 'tile_creation_animation_complete', // 新棋子生成动画完成（由GameScene发出）

  // 游戏流程事件
  LEVEL_START = 'level_start', // 关卡开始
  LEVEL_COMPLETE = 'level_complete', // 关卡完成
  LEVEL_FAILED = 'level_failed', // 关卡失败
  LEVEL_PAUSE = 'level_pause', // 游戏暂停
  LEVEL_RESUME = 'level_resume', // 游戏继续

  // 分数和连击事件
  SCORE_UPDATED = 'score_updated', // 分数更新
  MOVES_UPDATED = 'moves_updated', // 步数更新
  COMBO_STARTED = 'combo_started', // 连击开始
  COMBO_ENDED = 'combo_ended', // 连击结束
  COMBO_UPDATED = 'combo_updated', // 连击数更新

  // 特殊道具事件
  SPECIAL_CREATED = 'special_created', // 特殊道具生成
  SPECIAL_ACTIVATED = 'special_activated', // 特殊道具激活

  // 障碍物事件
  OBSTACLE_DAMAGED = 'obstacle_damaged', // 障碍物受损
  OBSTACLE_DESTROYED = 'obstacle_destroyed', // 障碍物被摧毁
  OBSTACLE_CLEARED = 'obstacle_cleared', // 障碍物被清除（成就统计用）

  // 成就事件
  ACHIEVEMENT_UNLOCKED = 'achievement_unlocked', // 成就解锁
  ACHIEVEMENT_PROGRESS = 'achievement_progress', // 成就进度更新

  // 输入事件
  INPUT_ENABLED = 'input_enabled', // 输入启用
  INPUT_DISABLED = 'input_disabled', // 输入禁用

  // 状态机事件
  STATE_CHANGED = 'state_changed', // 游戏状态改变

  // 设置事件
  SETTINGS_CHANGED = 'settings_changed', // 设置变更

  // 存储事件
  GAME_SAVED = 'game_saved', // 游戏已保存
  GAME_LOADED = 'game_loaded', // 游戏已加载

  // 音频事件
  SOUND_EFFECT_PLAY = 'sound_effect_play', // 播放音效
  MUSIC_PLAY = 'music_play', // 播放背景音乐
  MUSIC_STOP = 'music_stop', // 停止背景音乐

  // UI事件
  UI_SHOW_SETTINGS = 'ui_show_settings', // 显示设置界面
  UI_HIDE_SETTINGS = 'ui_hide_settings', // 隐藏设置界面
  UI_SHOW_PAUSE = 'ui_show_pause', // 显示暂停界面
  UI_HIDE_PAUSE = 'ui_hide_pause', // 隐藏暂停界面
}

/**
 * 事件数据类型定义
 */

// 棋子事件数据
export interface TileEventData {
  tileId: string;
  row: number;
  col: number;
  type?: string;
}

// 交换事件数据
export interface SwapEventData {
  tile1: TileEventData;
  tile2: TileEventData;
  isValid: boolean;
}

// 匹配事件数据
export interface MatchEventData {
  matchedTiles: TileEventData[];
  score: number;
  specialType?: string;
  combo: number;
}

// 关卡事件数据
export interface LevelEventData {
  levelId: number;
  stars?: number;
  score?: number;
  remainingMoves?: number;
}

// 分数事件数据
export interface ScoreEventData {
  currentScore: number;
  addedScore: number;
  targetScore?: number;
  combo: number;
}

// 步数事件数据
export interface MovesEventData {
  remainingMoves: number;
  maxMoves: number;
  consumed: number; // 本次消耗的步数（通常为1）
}

// 连击事件数据
export interface ComboEventData {
  combo: number;
  maxCombo: number;
}

// 障碍物事件数据
export interface ObstacleEventData {
  obstacleId: string;
  row: number;
  col: number;
  type: string;
  remainingHp: number;
}

// 状态改变事件数据
export interface StateChangeEventData {
  previousState: string;
  currentState: string;
}

// 动画完成事件数据
export interface AnimationCompleteEventData {
  animationType: string;
  tileIds?: string[];
}
