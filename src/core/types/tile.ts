// 消消乐游戏元素类型定义

// 基础消除元素类型（6种）
export enum TileType {
  RED = 'red',
  BLUE = 'blue',
  GREEN = 'green',
  YELLOW = 'yellow',
  PURPLE = 'purple',
  ORANGE = 'orange'
}

// 特殊道具类型
export enum SpecialTileType {
  BOMB = 'bomb',           // 火焰宝石
  LIGHTNING = 'lightning',   // 闪电宝石
  RAINBOW = 'rainbow',     // 彩虹炸弹
  NONE = 'none'
}

// Tile 接口
export interface Tile {
  type: TileType;
  row: number;
  col: number;
  textureKey: string;
  isSpecial: boolean;
  specialType: SpecialTileType;
  id: string; // 唯一标识符
}

// 位置坐标
export interface Position {
  row: number;
  col: number;
}

// 障碍物类型
export enum ObstacleType {
  ICE = 'ice',
  STONE = 'stone',
  CHAIN = 'chain',
  PORTAL = 'portal',
  POISON = 'poison'
}

// 障碍物接口
export interface Obstacle {
  type: ObstacleType;
  row: number;
  col: number;
  hp: number; // 破除所需的消除次数
  textureKey?: string;
  id: string;
}

// 消除结果
export interface MatchResult {
  matchedTiles: Tile[];
  score: number;
  specialCreated: SpecialTileType | null;
  obstaclesDestroyed: Obstacle[];
}

// 棋盘大小
export interface BoardSize {
  rows: number;
  cols: number;
}

// 难度等级
export enum Difficulty {
  EASY = 'EASY',       // 入门（85%+通过率）
  NORMAL = 'NORMAL',   // 简单（75-85%通过率）
  HARD = 'HARD',     // 普通（60-75%通过率）
  VERY_HARD = 'VERY_HARD', // 困难（40-60%通过率）
  NIGHTMARE = 'NIGHTMARE' // 极难（10-40%通过率）
}
