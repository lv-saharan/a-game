// Tile 类 - 消除棋子实体
// 包含棋子的位置、类型、状态和渲染相关属性

import type { TileType, SpecialTileType, Position } from './types/tile';

/**
 * 棋子状态枚举
 */
export enum TileState {
  IDLE = 'idle',           // 空闲状态
  SELECTED = 'selected',   // 被选中
  MATCHING = 'matching',   // 匹配中（待消除）
  FALLING = 'falling',     // 下落中
  DESTROYED = 'destroyed'  // 已销毁
}

/**
 * Tile 类
 * 表示棋盘上的一个消除棋子
 */
export class Tile {
  // 唯一标识符
  public readonly id: string;
  
  // 位置（行列坐标）
  public row: number;
  public col: number;
  
  // 类型
  public type: TileType;
  
  // 是否为特殊棋子
  public isSpecial: boolean;
  
  // 特殊类型（如果是特殊棋子）
  public specialType: SpecialTileType;
  
  // 纹理键名（用于 Phaser 渲染）
  public textureKey: string;
  
  // 当前状态
  public state: TileState;
  
  // 是否被锁定（无法交换）
  public isLocked: boolean;
  
  // 是否为障碍物
  public isObstacle: boolean;
  
  // Phaser 精灵引用（可选，用于渲染）
  public sprite?: Phaser.GameObjects.Sprite;

  /**
   * 构造函数
   */
  constructor(
    id: string,
    row: number,
    col: number,
    type: TileType,
    textureKey: string,
    isSpecial: boolean = false,
    specialType: SpecialTileType = 'none' as SpecialTileType
  ) {
    this.id = id;
    this.row = row;
    this.col = col;
    this.type = type;
    this.textureKey = textureKey;
    this.isSpecial = isSpecial;
    this.specialType = specialType;
    this.state = TileState.IDLE;
    this.isLocked = false;
    this.isObstacle = false;
  }

  /**
   * 获取棋子位置
   */
  public getPosition(): Position {
    return { row: this.row, col: this.col };
  }

  /**
   * 设置棋子位置
   */
  public setPosition(row: number, col: number): void {
    this.row = row;
    this.col = col;
  }

  /**
   * 检查是否与另一个棋子相邻
   */
  public isAdjacentTo(other: Tile): boolean {
    const rowDiff = Math.abs(this.row - other.row);
    const colDiff = Math.abs(this.col - other.col);
    
    // 相邻条件：行差为1且列差为0，或行差为0且列差为1
    return (rowDiff === 1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1);
  }

  /**
   * 检查是否与另一个棋子类型相同
   */
  public isSameTypeAs(other: Tile): boolean {
    return this.type === other.type;
  }

  /**
   * 选中棋子
   */
  public select(): void {
    if (!this.isLocked && !this.isObstacle) {
      this.state = TileState.SELECTED;
    }
  }

  /**
   * 取消选中
   */
  public deselect(): void {
    if (this.state === TileState.SELECTED) {
      this.state = TileState.IDLE;
    }
  }

  /**
   * 标记为匹配中
   */
  public markForMatch(): void {
    this.state = TileState.MATCHING;
  }

  /**
   * 标记为下落中
   */
  public markForFall(): void {
    this.state = TileState.FALLING;
  }

  /**
   * 标记为已销毁
   */
  public destroy(): void {
    this.state = TileState.DESTROYED;
    this.isLocked = true;
  }

  /**
   * 重置为空闲状态
   */
  public reset(): void {
    this.state = TileState.IDLE;
    this.isLocked = false;
  }

  /**
   * 锁定棋子（无法交换）
   */
  public lock(): void {
    this.isLocked = true;
  }

  /**
   * 解锁棋子
   */
  public unlock(): void {
    this.isLocked = false;
  }

  /**
   * 检查是否可以交换
   */
  public canSwap(): boolean {
    return !this.isLocked && !this.isObstacle && this.state === TileState.IDLE;
  }

  /**
   * 转换为特殊棋子
   */
  public convertToSpecial(specialType: SpecialTileType, textureKey: string): void {
    this.isSpecial = true;
    this.specialType = specialType;
    this.textureKey = textureKey;
  }

  /**
   * 克隆棋子（创建副本）
   */
  public clone(): Tile {
    const cloned = new Tile(
      this.id,
      this.row,
      this.col,
      this.type,
      this.textureKey,
      this.isSpecial,
      this.specialType
    );
    cloned.state = this.state;
    cloned.isLocked = this.isLocked;
    cloned.isObstacle = this.isObstacle;
    return cloned;
  }

  /**
   * 生成唯一ID
   */
  public static generateId(row: number, col: number): string {
    return `tile_${row}_${col}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}
