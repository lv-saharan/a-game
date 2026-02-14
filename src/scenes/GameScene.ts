// GameScene - 游戏主场景
// 负责渲染棋盘、处理输入、播放动画
// 步骤74-76: 实现交换、消除、下落动画

import Phaser from 'phaser';
import { GameManager } from '../core/GameManager';
import { EventManager } from '../core/utils/EventManager';
import { TilePool } from '../core/utils/TilePool';
import { GameEvents } from '../core/types/events';
import type { Tile } from '../core/types/tile';
import type { Position } from '../core/types/tile';

/**
 * 动画配置
 */
export interface AnimationConfig {
  swapDuration: number; // 交换动画时长（毫秒）
  eliminateDuration: number; // 消除动画时长（毫秒）
  fallDuration: number; // 下落动画时长（毫秒）
  fallGravity: number; // 下落重力加速度
}

/**
 * 棋盘渲染配置
 */
export interface BoardRenderConfig {
  tileSize: number; // 棋子大小（像素）
  tileSpacing: number; // 棋子间距（像素）
  boardOffsetX: number; // 棋盘X偏移
  boardOffsetY: number; // 棋盘Y偏移
}

/**
 * GameScene 类
 * Phaser 游戏场景，负责视觉呈现和动画
 */
export class GameScene extends Phaser.Scene {
  // 游戏管理器
  private gameManager!: GameManager;
  private eventManager!: EventManager;

  // 对象池
  private tilePool!: TilePool;

  // 动画配置
  private animConfig: AnimationConfig;
  private renderConfig: BoardRenderConfig;

  // 棋子精灵映射（key: "row,col" -> Sprite）
  private tileSprites: Map<string, Phaser.GameObjects.Sprite>;

  // 选中的棋子
  private selectedTile: Position | null = null;

  // 动画进行中标志
  private isAnimating: boolean = false;

  // 星级显示文本
  private starsText: Phaser.GameObjects.Text | null = null;

  // 当前显示的星级
  private currentStars: number = 0;

  constructor() {
    super({ key: 'GameScene' });

    // 初始化配置
    this.animConfig = {
      swapDuration: 300,
      eliminateDuration: 400,
      fallDuration: 500,
      fallGravity: 2000,
    };

    this.renderConfig = {
      tileSize: 64,
      tileSpacing: 4,
      boardOffsetX: 100,
      boardOffsetY: 100,
    };

    this.tileSprites = new Map();
    this.selectedTile = null;
  }

  /**
   * 预加载资源
   * 使用 Phaser 图形 API 动态生成纹理（无需外部图片文件）
   */
  preload(): void {
    // 动态生成宝石纹理
    this.generateGemTexture('gem_red', 0xff0000);
    this.generateGemTexture('gem_blue', 0x0000ff);
    this.generateGemTexture('gem_green', 0x00ff00);
    this.generateGemTexture('gem_yellow', 0xffff00);
    this.generateGemTexture('gem_purple', 0xff00ff);
    this.generateGemTexture('gem_orange', 0xffa500);

    // 动态生成特殊棋子纹理
    this.generateSpecialTexture('special_bomb', 0xff4444, '💥');
    this.generateSpecialTexture('special_lightning', 0x4444ff, '⚡');
    this.generateSpecialTexture('special_rainbow', 0xff44ff, '🌈');

    // 动态生成障碍物纹理
    this.generateObstacleTexture('obstacle_ice', 0xaaddff, '❄️');
    this.generateObstacleTexture('obstacle_stone', 0x888888, '🪨');
    this.generateObstacleTexture('obstacle_chain', 0x444444, '⛓️');

    console.log('[GameScene] Textures generated dynamically');
  }

  /**
   * 生成宝石纹理
   */
  private generateGemTexture(key: string, color: number): void {
    const graphics = this.add.graphics();
    const size = 64;

    // 绘制圆形宝石
    graphics.fillStyle(color, 1);
    graphics.fillCircle(size / 2, size / 2, size / 2 - 4);

    // 添加高光效果
    graphics.fillStyle(0xffffff, 0.3);
    graphics.fillCircle(size / 2 - 8, size / 2 - 8, 8);

    // 生成纹理
    graphics.generateTexture(key, size, size);
    graphics.destroy();
  }

  /**
   * 生成特殊棋子纹理
   */
  private generateSpecialTexture(key: string, color: number, _emoji: string): void {
    const graphics = this.add.graphics();
    const size = 64;

    // 绘制背景圆形
    graphics.fillStyle(color, 1);
    graphics.fillCircle(size / 2, size / 2, size / 2 - 2);

    // 添加发光效果
    graphics.lineStyle(3, 0xffffff, 0.8);
    graphics.strokeCircle(size / 2, size / 2, size / 2 - 4);

    // 生成纹理
    graphics.generateTexture(key, size, size);
    graphics.destroy();

    // 注意：emoji 会在渲染时通过文本对象添加
    void _emoji;
  }

  /**
   * 生成障碍物纹理
   */
  private generateObstacleTexture(key: string, color: number, _emoji: string): void {
    const graphics = this.add.graphics();
    const size = 64;

    // 绘制方形背景
    graphics.fillStyle(color, 0.8);
    graphics.fillRoundedRect(4, 4, size - 8, size - 8, 8);

    // 添加边框
    graphics.lineStyle(2, 0xffffff, 0.5);
    graphics.strokeRoundedRect(4, 4, size - 8, size - 8, 8);

    // 生成纹理
    graphics.generateTexture(key, size, size);
    graphics.destroy();

    void _emoji;
  }

  /**
   * 创建场景
   */
  create(): void {
    // 初始化游戏管理器
    this.gameManager = GameManager.getInstance(this);
    this.eventManager = EventManager.getInstance();

    // 初始化对象池
    this.tilePool = new TilePool(this, { initialSize: 64 });

    // 注册事件监听器
    this.registerEventListeners();

    // 设置输入处理
    this.setupInput();

    // 初始化棋盘渲染
    this.initializeBoard();

    // 初始化星级显示
    this.initializeStarsDisplay();

    console.log('[GameScene] Scene created');
  }

  /**
   * 每帧更新
   */
  update(_time: number, delta: number): void {
    // 更新游戏管理器的状态机
    const stateMachine = this.gameManager.getStateMachine();
    if (stateMachine) {
      stateMachine.update(delta);
    }
  }

  /**
   * 注册事件监听器
   */
  private registerEventListeners(): void {
    // 监听关卡开始事件，初始化棋盘渲染
    this.eventManager.on(GameEvents.LEVEL_START, () => {
      console.log('[GameScene] Level started, initializing board...');
      this.initializeBoard();
    });

    // 监听棋子交换事件（由IdleState发出）
    this.eventManager.on(
      GameEvents.TILE_SWAPPED,
      (data: { tile1: Position; tile2: Position; isValid: boolean }) => {
        // 总是播放交换动画（无论是否有效）
        this.animateSwap(data.tile1, data.tile2);
      }
    );

    // 监听交换取消事件（无效交换时触发）
    this.eventManager.on(GameEvents.SWAP_CANCELLED, () => {
      console.log('[GameScene] Swap cancelled, will swap back tiles');
      // 注意：交换回来已经在逻辑层执行，这里只需要播放动画
      // 由于GameStateMachine已经立即执行了swapTiles()恢复数据，
      // 我们无法知道原来的位置，所以这个事件主要用于日志记录
      // 实际的"交换回来"动画可以在这里实现，但需要额外数据传递
    });

    // 监听棋子匹配事件 - 播放消除动画（纯视觉效果）
    this.eventManager.on(
      GameEvents.TILE_MATCHED,
      (data: { positions: Array<{ row: number; col: number }> }) => {
        console.log(`[GameScene] TILE_MATCHED received with ${data.positions?.length || 0} tiles`);
        if (data.positions && data.positions.length > 0) {
          this.animateElimination(data.positions);
        }
      }
    );

    // 监听重力下落事件 - 播放下落动画（纯视觉效果）
    this.eventManager.on(
      GameEvents.TILE_FALLING,
      (data: {
        fallingTiles: Array<{
          from: { row: number; col: number };
          to: { row: number; col: number };
        }>;
      }) => {
        console.log(
          `[GameScene] TILE_FALLING received with ${data.fallingTiles?.length || 0} tiles`
        );
        // 即使没有下落棋子，也要调用 animateFalling 以发送完成事件
        this.animateFalling(data.fallingTiles || []);
      }
    );

    // 监听新棋子生成事件
    // 注意：现在新棋子的下落动画已合并到 TILE_FALLING 事件中
    // TILE_CREATED 只用于创建精灵，不触发单独动画
    this.eventManager.on(
      GameEvents.TILE_CREATED,
      (data: { tiles: Array<{ position: Position; tile: Tile }> }) => {
        console.log(`[GameScene] TILE_CREATED received with ${data.tiles?.length || 0} tiles`);
        // 只创建精灵，不播放动画（动画在 TILE_FALLING 中统一处理）
        this.createNewTileSprites(data.tiles || []);
      }
    );

    // 监听关卡完成事件，显示最终星级
    this.eventManager.on(GameEvents.LEVEL_COMPLETE, (data: { stars?: number }) => {
      if (data.stars !== undefined) {
        this.showFinalStars(data.stars);
      }
    });
  }

  /**
   * 设置输入处理
   */
  private setupInput(): void {
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.isAnimating) return;

      const position = this.screenToBoard(pointer.x, pointer.y);
      if (position) {
        this.handleTileClick(position);
      }
    });
  }

  /**
   * 处理棋子点击
   */
  private handleTileClick(position: Position): void {
    const board = this.gameManager.getBoard();
    if (!board) return;

    const tile = board.getTile(position.row, position.col);
    if (!tile) return;

    // 如果没有选中棋子，选中当前棋子
    if (!this.selectedTile) {
      this.selectedTile = position;
      this.highlightTile(position, true);
      return;
    }

    // 如果点击的是已选中的棋子，取消选中
    if (this.selectedTile.row === position.row && this.selectedTile.col === position.col) {
      this.highlightTile(position, false);
      this.selectedTile = null;
      return;
    }

    // 检查是否相邻
    if (this.isAdjacent(this.selectedTile, position)) {
      // 交换棋子
      const from = this.selectedTile;
      const to = position;

      // 取消高亮
      this.highlightTile(from, false);
      this.selectedTile = null;

      // 执行交换（通过事件通知 GameManager）
      this.eventManager.emit(GameEvents.TILE_SWAPPED, {
        tile1: from,
        tile2: to,
        isValid: true,
      });
    } else {
      // 不相邻，切换到新选中的棋子
      this.highlightTile(this.selectedTile, false);
      this.selectedTile = position;
      this.highlightTile(position, true);
    }
  }

  /**
   * 检查两个位置是否相邻
   */
  private isAdjacent(pos1: Position, pos2: Position): boolean {
    const rowDiff = Math.abs(pos1.row - pos2.row);
    const colDiff = Math.abs(pos1.col - pos2.col);
    return (rowDiff === 1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1);
  }

  /**
   * 高亮/取消高亮棋子
   */
  private highlightTile(position: Position, highlight: boolean): void {
    const key = `${position.row},${position.col}`;
    const sprite = this.tileSprites.get(key);
    if (sprite) {
      if (highlight) {
        sprite.setTint(0xffff00); // 黄色高亮
      } else {
        sprite.clearTint();
      }
    }
  }

  /**
   * 屏幕坐标转棋盘坐标
   */
  private screenToBoard(screenX: number, screenY: number): Position | null {
    const x = screenX - this.renderConfig.boardOffsetX;
    const y = screenY - this.renderConfig.boardOffsetY;

    const totalSize = this.renderConfig.tileSize + this.renderConfig.tileSpacing;

    const col = Math.floor(x / totalSize);
    const row = Math.floor(y / totalSize);

    const board = this.gameManager.getBoard();
    if (!board) return null;

    const boardSize = board.getSize();
    if (row >= 0 && row < boardSize.rows && col >= 0 && col < boardSize.cols) {
      return { row, col };
    }

    return null;
  }

  /**
   * 棋盘坐标转屏幕坐标
   */
  private boardToScreen(row: number, col: number): { x: number; y: number } {
    const totalSize = this.renderConfig.tileSize + this.renderConfig.tileSpacing;
    return {
      x: this.renderConfig.boardOffsetX + col * totalSize + this.renderConfig.tileSize / 2,
      y: this.renderConfig.boardOffsetY + row * totalSize + this.renderConfig.tileSize / 2,
    };
  }

  // ==================== 步骤74: 交换动画 ====================

  /**
   * 播放交换动画
   * @param pos1 - 第一个棋子位置
   * @param pos2 - 第二个棋子位置
   *
   * 新设计：
   * - 只播放交换动画，不判断有效性
   * - 动画完成后只更新精灵映射
   * - 不发出任何事件（动画独立于逻辑）
   */
  private animateSwap(pos1: Position, pos2: Position): void {
    this.isAnimating = true;

    const key1 = `${pos1.row},${pos1.col}`;
    const key2 = `${pos2.row},${pos2.col}`;
    const sprite1 = this.tileSprites.get(key1);
    const sprite2 = this.tileSprites.get(key2);

    if (!sprite1 || !sprite2) {
      this.isAnimating = false;
      return;
    }

    const screen1 = this.boardToScreen(pos1.row, pos1.col);
    const screen2 = this.boardToScreen(pos2.row, pos2.col);

    // 创建交换动画
    const tween1 = this.tweens.add({
      targets: sprite1,
      x: screen2.x,
      y: screen2.y,
      duration: this.animConfig.swapDuration,
      ease: 'Power2',
    });

    this.tweens.add({
      targets: sprite2,
      x: screen1.x,
      y: screen1.y,
      duration: this.animConfig.swapDuration,
      ease: 'Power2',
    });

    // 动画完成后处理
    tween1.on('complete', () => {
      // 更新精灵映射
      this.tileSprites.set(key1, sprite2);
      this.tileSprites.set(key2, sprite1);
      this.isAnimating = false;

      // 发出动画完成事件（供其他可能的需求使用，但不影响状态机）
      this.eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE, {});
    });
  }

  // ==================== 步骤75: 消除动画 ====================

  /**
   * 播放消除动画（纯视觉效果，数据已在 MatchingState 中更新）
   * @param positions - 要消除的棋子位置数组
   */
  private animateElimination(positions: Array<{ row: number; col: number }>): void {
    this.isAnimating = true;

    let completedCount = 0;
    const totalCount = positions.length;

    console.log(`[GameScene] Playing elimination animation for ${totalCount} tiles`);

    // 如果没有要消除的棋子，直接发送完成事件
    if (totalCount === 0) {
      this.isAnimating = false;
      this.eventManager.emit(GameEvents.ELIMINATE_ANIMATION_COMPLETE, {});
      return;
    }

    for (const position of positions) {
      const key = `${position.row},${position.col}`;
      const sprite = this.tileSprites.get(key);

      if (sprite) {
        // 缩小并淡出动画
        this.tweens.add({
          targets: sprite,
          scale: 0,
          alpha: 0,
          duration: this.animConfig.eliminateDuration,
          ease: 'Back.easeIn',
          onComplete: () => {
            // 动画完成，清理精灵
            this.tileSprites.delete(key);
            this.tilePool.release(sprite);

            completedCount++;
            if (completedCount === totalCount) {
              console.log('[GameScene] Elimination animation complete');
              this.isAnimating = false;
              // 发出消除动画完成事件，通知状态机继续
              this.eventManager.emit(GameEvents.ELIMINATE_ANIMATION_COMPLETE, {});
            }
          },
        });
      } else {
        completedCount++;
        if (completedCount === totalCount) {
          this.isAnimating = false;
          // 发出消除动画完成事件，通知状态机继续
          this.eventManager.emit(GameEvents.ELIMINATE_ANIMATION_COMPLETE, {});
        }
      }
    }
  }

  // ==================== 步骤76: 下落动画 ====================

  /**
   * 播放下落动画（纯视觉效果）
   * 统一处理现有棋子下落和新棋子从屏幕外下落
   * @param movements - 棋子移动数组（from.row < 0 表示从屏幕外下落）
   */
  private animateFalling(
    movements: Array<{ from: { row: number; col: number }; to: { row: number; col: number } }>
  ): void {
    this.isAnimating = true;

    let completedCount = 0;
    const totalCount = movements.length;

    // 如果没有移动的棋子，直接完成并发送事件
    if (totalCount === 0) {
      this.isAnimating = false;
      this.eventManager.emit(GameEvents.FALL_ANIMATION_COMPLETE, {});
      return;
    }

    for (const movement of movements) {
      const fromKey = `${movement.from.row},${movement.from.col}`;
      const toKey = `${movement.to.row},${movement.to.col}`;

      // 尝试查找精灵
      let sprite = this.tileSprites.get(fromKey);

      // 如果没找到且是从屏幕外下落（新棋子），尝试查找目标位置的精灵
      if (!sprite && movement.from.row < 0) {
        sprite = this.tileSprites.get(toKey);
        // 如果找到，从屏幕外位置开始下落
        if (sprite) {
          const screenPos = this.boardToScreen(movement.to.row, movement.to.col);
          sprite.setPosition(screenPos.x, screenPos.y - 200);
        }
      }

      if (sprite) {
        const targetPos = this.boardToScreen(movement.to.row, movement.to.col);

        // 计算下落距离，用于动态调整时长
        // 新棋子（from.row < 0）使用更大的基础时长
        const baseDuration = movement.from.row < 0 ? 400 : 200;
        const distance = Math.abs(movement.to.row - movement.from.row);
        const duration = Math.min(this.animConfig.fallDuration, baseDuration + distance * 100);

        // 下落动画（带重力效果）
        this.tweens.add({
          targets: sprite,
          x: targetPos.x,
          y: targetPos.y,
          duration: duration,
          ease: 'Bounce.easeOut',
          onComplete: () => {
            // 更新精灵映射
            this.tileSprites.delete(fromKey);
            this.tileSprites.set(toKey, sprite);

            completedCount++;
            if (completedCount === totalCount) {
              this.isAnimating = false;
              this.eventManager.emit(GameEvents.FALL_ANIMATION_COMPLETE, {});
            }
          },
        });
      } else {
        completedCount++;
        if (completedCount === totalCount) {
          this.isAnimating = false;
          this.eventManager.emit(GameEvents.FALL_ANIMATION_COMPLETE, {});
        }
      }
    }
  }

  /**
   * 创建新棋子精灵（仅创建，不播放动画）
   * 用于 TILE_CREATED 事件，新棋子的下落动画已合并到 TILE_FALLING
   */
  private createNewTileSprites(tiles: Array<{ position: Position; tile: Tile }>): void {
    // 为每列计算新棋子的起始位置
    const colNewTileIndices = new Map<number, number>();

    for (const { position, tile } of tiles) {
      const screenPos = this.boardToScreen(position.row, position.col);
      const textureKey = this.getTextureKey(tile);

      // 从对象池获取精灵
      const sprite = this.tilePool.get(textureKey);
      if (sprite) {
        // 计算该列这是第几个新棋子（用于确定从屏幕外的哪个位置开始）
        const col = position.col;
        let index = colNewTileIndices.get(col) || 0;
        index++;
        colNewTileIndices.set(col, index);

        // 初始位置在屏幕外上方（将在 TILE_FALLING 动画中下落到正确位置）
        // 每个新棋子根据index错开起始高度
        const startY = screenPos.y - 200 - index * 100;
        sprite.setPosition(screenPos.x, startY);
        sprite.setScale(1);
        sprite.setAlpha(1);
        sprite.clearTint();

        // 使用"屏幕外起始位置"作为 key，这样 animateFalling 能找到它
        const fromRow = -(colNewTileIndices.get(col) || 1);
        const fromKey = `${fromRow},${col}`;
        this.tileSprites.set(fromKey, sprite);
      }
    }
  }

  /**
   * 获取棋子纹理键名
   */
  private getTextureKey(tile: Tile): string {
    if (tile.isSpecial) {
      return `special_${tile.specialType}`;
    }
    return `gem_${tile.type}`;
  }

  /**
   * 初始化棋盘渲染
   */
  private initializeBoard(): void {
    const board = this.gameManager.getBoard();
    if (!board) return;

    // 清空现有精灵
    for (const sprite of this.tileSprites.values()) {
      this.tilePool.release(sprite);
    }
    this.tileSprites.clear();

    // 渲染所有棋子
    const boardSize = board.getSize();
    for (let row = 0; row < boardSize.rows; row++) {
      for (let col = 0; col < boardSize.cols; col++) {
        const tile = board.getTile(row, col);
        if (tile) {
          const screenPos = this.boardToScreen(row, col);
          const textureKey = this.getTextureKey(tile);

          const sprite = this.tilePool.get(textureKey);
          if (sprite) {
            sprite.setPosition(screenPos.x, screenPos.y);
            sprite.setScale(1);
            sprite.setAlpha(1);
            sprite.clearTint();

            const key = `${row},${col}`;
            this.tileSprites.set(key, sprite);
          }
        }
      }
    }
  }

  /**
   * 获取动画配置
   */
  public getAnimationConfig(): AnimationConfig {
    return { ...this.animConfig };
  }

  /**
   * 设置动画配置
   */
  public setAnimationConfig(config: Partial<AnimationConfig>): void {
    this.animConfig = { ...this.animConfig, ...config };
  }

  /**
   * 获取渲染配置
   */
  public getRenderConfig(): BoardRenderConfig {
    return { ...this.renderConfig };
  }

  /**
   * 设置渲染配置
   */
  public setRenderConfig(config: Partial<BoardRenderConfig>): void {
    this.renderConfig = { ...this.renderConfig, ...config };
  }

  /**
   * 检查是否正在播放动画
   */
  public getIsAnimating(): boolean {
    return this.isAnimating;
  }

  // ==================== 星级显示 ====================

  /**
   * 初始化星级显示
   */
  private initializeStarsDisplay(): void {
    // 创建星级文本显示（位于屏幕右上角）
    this.starsText = this.add.text(this.cameras.main.width - 20, 20, '⭐ 0', {
      fontSize: '24px',
      fontStyle: 'bold',
      color: '#FFD700',
      stroke: '#000000',
      strokeThickness: 3,
    });
    this.starsText.setOrigin(1, 0); // 右对齐
    this.starsText.setDepth(100); // 确保在最上层
    this.starsText.setVisible(false); // 初始隐藏
  }

  /**
   * 更新星级显示
   * @param stars - 星级（1-3）
   */
  public updateStarsDisplay(stars: number): void {
    if (stars < 1 || stars > 3) return;

    this.currentStars = stars;

    if (this.starsText) {
      const starsString = '⭐'.repeat(stars);
      this.starsText.setText(starsString);
      this.starsText.setVisible(true);

      // 播放星级更新动画
      this.tweens.add({
        targets: this.starsText,
        scale: 1.3,
        duration: 200,
        yoyo: true,
        ease: 'Power2',
      });
    }
  }

  /**
   * 显示关卡完成时的最终星级
   * @param stars - 最终星级（1-3）
   */
  public showFinalStars(stars: number): void {
    if (stars < 1 || stars > 3) return;

    this.currentStars = stars;

    // 创建居中显示的星级文本
    const centerX = this.cameras.main.centerX;
    const centerY = this.cameras.main.centerY - 100;

    const finalStarsText = this.add.text(centerX, centerY, '⭐'.repeat(stars), {
      fontSize: '64px',
      fontStyle: 'bold',
      color: '#FFD700',
      stroke: '#000000',
      strokeThickness: 6,
    });
    finalStarsText.setOrigin(0.5);
    finalStarsText.setDepth(200);
    finalStarsText.setScale(0);

    // 播放弹出动画
    this.tweens.add({
      targets: finalStarsText,
      scale: 1,
      duration: 500,
      ease: 'Back.easeOut',
    });

    // 播放星星闪烁动画
    this.tweens.add({
      targets: finalStarsText,
      alpha: 0.5,
      duration: 300,
      yoyo: true,
      repeat: 2,
      delay: 500,
    });

    // 3秒后淡出
    this.tweens.add({
      targets: finalStarsText,
      alpha: 0,
      y: centerY - 50,
      duration: 500,
      delay: 3000,
      onComplete: () => {
        finalStarsText.destroy();
      },
    });
  }

  /**
   * 获取当前显示的星级
   */
  public getCurrentStars(): number {
    return this.currentStars;
  }
}
