// TileFactory - 棋子工厂
// 负责创建和管理 Tile 对象，实现工厂模式

import { Tile } from '../Tile';
import { TileType, SpecialTileType } from '../types/tile';

/**
 * Tile 纹理映射配置
 */
const TILE_TEXTURES: Record<TileType, string> = {
  [TileType.RED]: 'gem_red',
  [TileType.BLUE]: 'gem_blue',
  [TileType.GREEN]: 'gem_green',
  [TileType.YELLOW]: 'gem_yellow',
  [TileType.PURPLE]: 'gem_purple',
  [TileType.ORANGE]: 'gem_orange'
};

/**
 * 特殊棋子纹理映射
 */
const SPECIAL_TEXTURES: Record<SpecialTileType, string> = {
  [SpecialTileType.BOMB]: 'special_bomb',
  [SpecialTileType.LIGHTNING]: 'special_lightning',
  [SpecialTileType.RAINBOW]: 'special_rainbow',
  [SpecialTileType.NONE]: ''
};

/**
 * 工厂配置选项
 */
export interface TileFactoryOptions {
  availableTypes?: TileType[];  // 可用的棋子类型
  seed?: number;                // 随机种子（用于可重现的测试）
}

/**
 * TileFactory 类
 * 使用工厂模式创建棋子对象
 */
export class TileFactory {
  private static instance: TileFactory | null = null;
  private availableTypes: TileType[];
  private random: () => number;

  /**
   * 私有构造函数
   */
  private constructor(options: TileFactoryOptions = {}) {
    this.availableTypes = options.availableTypes || Object.values(TileType);
    
    // 初始化随机数生成器
    if (options.seed !== undefined) {
      this.random = this.createSeededRandom(options.seed);
    } else {
      this.random = Math.random;
    }
  }

  /**
   * 获取单例实例
   */
  public static getInstance(options?: TileFactoryOptions): TileFactory {
    if (!TileFactory.instance) {
      TileFactory.instance = new TileFactory(options);
    }
    return TileFactory.instance;
  }

  /**
   * 重置工厂（用于测试）
   */
  public static reset(): void {
    TileFactory.instance = null;
  }

  /**
   * 创建普通棋子
   */
  public create(
    row: number,
    col: number,
    type?: TileType,
    id?: string
  ): Tile {
    const tileType = type || this.getRandomType();
    const textureKey = TILE_TEXTURES[tileType];
    const tileId = id || Tile.generateId(row, col);
    
    return new Tile(
      tileId,
      row,
      col,
      tileType,
      textureKey,
      false,
      SpecialTileType.NONE
    );
  }

  /**
   * 创建特殊棋子
   */
  public createSpecial(
    row: number,
    col: number,
    specialType: SpecialTileType,
    baseType: TileType = TileType.RED,
    id?: string
  ): Tile {
    const textureKey = SPECIAL_TEXTURES[specialType];
    const tileId = id || Tile.generateId(row, col);
    
    return new Tile(
      tileId,
      row,
      col,
      baseType,
      textureKey,
      true,
      specialType
    );
  }

  /**
   * 创建随机类型的棋子
   */
  public createRandom(row: number, col: number, id?: string): Tile {
    return this.create(row, col, undefined, id);
  }

  /**
   * 批量创建棋子
   */
  public createBatch(
    positions: Array<{ row: number; col: number }>,
    types?: TileType[]
  ): Tile[] {
    return positions.map((pos, index) => {
      const type = types?.[index];
      return this.create(pos.row, pos.col, type);
    });
  }

  /**
   * 根据匹配数量创建对应的特殊棋子
   * @param matchCount - 匹配数量（3、4、5）
   * @param row - 行坐标
   * @param col - 列坐标
   * @param baseType - 基础类型
   */
  public createSpecialFromMatch(
    matchCount: number,
    row: number,
    col: number,
    baseType: TileType
  ): Tile | null {
    switch (matchCount) {
      case 4:
        // 4连生成火焰宝石（炸弹）
        return this.createSpecial(row, col, SpecialTileType.BOMB, baseType);
      case 5:
        // 5连生成彩虹炸弹
        return this.createSpecial(row, col, SpecialTileType.RAINBOW, baseType);
      default:
        // 3连不生成特殊棋子
        return null;
    }
  }

  /**
   * 获取纹理键名
   */
  public static getTextureKey(type: TileType): string {
    return TILE_TEXTURES[type];
  }

  /**
   * 获取特殊棋子纹理键名
   */
  public static getSpecialTextureKey(specialType: SpecialTileType): string {
    return SPECIAL_TEXTURES[specialType];
  }

  /**
   * 获取所有可用的棋子类型
   */
  public getAvailableTypes(): TileType[] {
    return [...this.availableTypes];
  }

  /**
   * 设置可用的棋子类型
   */
  public setAvailableTypes(types: TileType[]): void {
    this.availableTypes = [...types];
  }

  /**
   * 获取随机棋子类型
   */
  private getRandomType(): TileType {
    const index = Math.floor(this.random() * this.availableTypes.length);
    return this.availableTypes[index];
  }

  /**
   * 创建带种子的随机数生成器（用于测试）
   */
  private createSeededRandom(seed: number): () => number {
    let s = seed;
    return () => {
      s = Math.sin(s * 12.9898 + 78.233) * 43758.5453;
      return s - Math.floor(s);
    };
  }

  /**
   * 克隆现有棋子
   */
  public cloneTile(tile: Tile, newRow?: number, newCol?: number): Tile {
    const cloned = tile.clone();
    if (newRow !== undefined) cloned.row = newRow;
    if (newCol !== undefined) cloned.col = newCol;
    return cloned;
  }

  /**
   * 创建障碍物棋子
   */
  public createObstacle(
    row: number,
    col: number,
    obstacleType: string,
    textureKey: string
  ): Tile {
    // obstacleType 用于标识障碍物类型（如 ice、stone、chain）
    void obstacleType;
    
    // 障碍物使用 RED 类型作为基础，但标记为障碍物
    const tile = new Tile(
      Tile.generateId(row, col),
      row,
      col,
      TileType.RED,
      textureKey,
      false,
      SpecialTileType.NONE
    );
    tile.isObstacle = true;
    tile.lock();
    return tile;
  }
}
