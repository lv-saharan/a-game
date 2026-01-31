# 消消乐 Web 游戏技术栈

## 目录
1. [技术选型](#1-技术选型)
2. [核心架构](#2-核心架构)
3. [设计模式应用](#3-设计模式应用)
4. [模块化设计](#4-模块化设计)
5. [目录结构](#5-目录结构)
6. [开发工具链](#6-开发工具链)
7. [性能优化策略](#7-性能优化策略)

---

## 1. 技术选型

### 1.1 核心技术栈

| 技术选型 | 版本 | 选择理由 |
|---------|------|---------|
| **TypeScript** | 5.x | 类型安全，减少运行时错误，提高代码可维护性 |
| **Phaser 3** | 3.80+ | 成熟的2D游戏框架，内置物理引擎、场景管理、输入处理，开发效率高 |
| **Vite** | 5.x | 开发服务器启动快（~12s vs Webpack 24s+），HMR快，配置简单 |
| **React** | 18+ | UI界面管理，组件化开发，与Phaser结合 |
| **Tailwind CSS** | 3.x | 快速构建响应式UI，无需编写大量CSS |

### 1.2 技术选型对比

#### Phaser 3 vs PixiJS

| 维度 | Phaser 3 | PixiJS | 推荐 |
|------|-----------|---------|------|
| **定位** | 完整游戏框架 | 纯渲染库 | **Phaser** |
| **内置功能** | 物理引擎、场景管理、音频、输入、缓动 | 无 | **Phaser** |
| **Bundle大小** | ~1.2MB | ~450KB | PixiJS（但功能少） |
| **性能** | 良好 | 优秀（纯渲染快2倍） | PixiJS |
| **学习曲线** | 平缓 | 陡峭（需自己实现游戏逻辑） | **Phaser** |
| **开发效率** | 高（开箱即用） | 中（需自己封装） | **Phaser** |
| **社区支持** | 36k+ GitHub Stars | 43k+ GitHub Stars | 持平 |
| **适合场景** | 标准游戏、快速开发 | 自定义引擎、高性能渲染 | **Phaser** |

**结论**：对于消消乐这种标准2D游戏，选择 **Phaser 3**，因为内置功能齐全，开发效率更高。

#### Vite vs Webpack

| 维度 | Vite | Webpack | 推荐 |
|------|------|---------|------|
| **冷启动速度** | ~11-12s | ~24s+ | **Vite** |
| **HMR速度** | 50-200ms | 500-2000ms | **Vite** |
| **配置复杂度** | 低（零配置） | 高（复杂配置） | **Vite** |
| **生态成熟度** | 快速增长 | 成熟（57%市场） | Webpack |
| **插件生态** | 较少 | 丰富（几乎任何需求） | Webpack |
| **生产构建** | Rollup（优秀） | 自身（成熟） | 持平 |
| **未来趋势** | 现代标准 | 逐步被替代 | **Vite** |

**结论**：对于新项目，选择 **Vite**，开发体验更好。

### 1.3 依赖管理

```json
{
  "dependencies": {
    "phaser": "^3.80.0",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "zustand": "^4.4.0"
  },
  "devDependencies": {
    "vite": "^5.0.0",
    "typescript": "^5.3.0",
    "tailwindcss": "^3.4.0",
    "@types/react": "^18.2.0",
    "eslint": "^8.56.0",
    "prettier": "^3.1.0"
  }
}
```

---

## 2. 核心架构

### 2.1 整体架构图

```
┌─────────────────────────────────────────────────────────────┐
│                 Application Entry Points                  │
│  HTML: index.html  →  JS: src/main.ts                     │
└───────────────────┬─────────────────────────────────────┘
                    │
        ┌───────────┴───────────┐
        │                       │
┌───────▼────────┐   ┌────────▼────────┐
│  React UI      │   │  Phaser Game   │
│  (UI Layer)    │   │  Engine        │
└───────┬────────┘   └───────┬────────┘
        │                    │
        └────────┬───────────┘
                 │
        ┌────────▼────────────────────────┐
        │      Game Manager (Core)      │
        │      ┌────────────────┐      │
        │      │ Event System  │      │
        │      │ Save System   │      │
        │      │ Level Loader │      │
        │      └────────────────┘      │
        └────────┬──────────────────────┘
                 │
        ┌────────┼────────┐
        │        │        │
  ┌─────▼──┐ ┌─▼────┐ ┌─▼──────┐
  │ Storage │ │ Audio │ │ Assets │
  └────────┘ └──────┘ └────────┘
```

### 2.2 分层架构

#### Layer 1: 表现层 (Presentation)
- **React UI**: 主菜单、关卡选择、设置界面
- **Phaser Scenes**: 游戏场景、效果动画

#### Layer 2: 逻辑层 (Logic)
- **GameManager**: 游戏总控制器
- **Match3Logic**: 消除逻辑核心
- **LevelManager**: 关卡管理
- **ScoreManager**: 分数计算

#### Layer 3: 数据层 (Data)
- **SaveSystem**: 本地存储
- **ConfigManager**: 配置管理
- **StatsManager**: 统计数据

#### Layer 4: 工具层 (Utilities)
- **EventManager**: 事件总线
- **PoolManager**: 对象池
- **AssetLoader**: 资源加载

---

## 3. 设计模式应用

### 3.1 单例模式 (Singleton)

**应用场景**: 游戏中唯一的全局管理器

```typescript
// src/core/EventManager.ts
export class EventManager {
  private static instance: EventManager;
  private eventBus = new EventEmitter();

  private constructor() {}

  static getInstance(): EventManager {
    if (!EventManager.instance) {
      EventManager.instance = new EventManager();
    }
    return EventManager.instance;
  }

  on(event: string, handler: Function): void {
    this.eventBus.on(event, handler);
  }

  emit(event: string, data?: any): void {
    this.eventBus.emit(event, data);
  }
}
```

**优势**:
- 全局唯一的事件总线
- 避免重复创建实例
- 跨模块通信统一入口

### 3.2 观察者模式 (Observer)

**应用场景**: 游戏事件通知系统

```typescript
// src/core/EventTypes.ts
export enum GameEvents {
  TILE_MATCHED = 'tile_matched',
  TILE_SWAPPED = 'tile_swapped',
  LEVEL_COMPLETE = 'level_complete',
  LEVEL_FAILED = 'level_failed',
  SCORE_UPDATED = 'score_updated',
  COMBO_STARTED = 'combo_started',
  COMBO_ENDED = 'combo_ended'
}

// 使用示例
EventManager.getInstance().on(GameEvents.TILE_MATCHED, (data) => {
  ScoreManager.getInstance().addScore(data.score);
  EffectManager.getInstance().playMatchEffect(data.position);
});
```

### 3.3 工厂模式 (Factory)

**应用场景**: 创建不同类型的棋子、道具、特效

```typescript
// src/core/TileFactory.ts
export class TileFactory {
  private static textures: Record<TileType, string> = {
    [TileType.RED]: 'gem_red',
    [TileType.BLUE]: 'gem_blue',
    [TileType.GREEN]: 'gem_green',
    [TileType.YELLOW]: 'gem_yellow',
    [TileType.PURPLE]: 'gem_purple',
    [TileType.ORANGE]: 'gem_orange'
  };

  static create(type: TileType, row: number, col: number): Tile {
    return {
      type,
      row,
      col,
      textureKey: this.textures[type],
      isSpecial: false
    };
  }

  static createSpecial(type: SpecialTileType, row: number, col: number): Tile {
    const specialTiles: Record<SpecialTileType, TileType> = {
      [SpecialTileType.BOMB]: TileType.RED,
      [SpecialTileType.LIGHTNING]: TileType.BLUE,
      [SpecialTileType.RAINBOW]: TileType.GREEN
    };

    return {
      type: specialTiles[type],
      row,
      col,
      textureKey: `special_${type.toLowerCase()}`,
      isSpecial: true,
      specialType: type
    };
  }
}
```

### 3.4 策略模式 (Strategy)

**应用场景**: 不同类型道具的消除策略

```typescript
// src/core/strategies/TileMatchStrategy.ts
export interface IMatchStrategy {
  execute(board: Board, tiles: Tile[]): MatchResult;
}

// 普通消除策略
export class NormalMatchStrategy implements IMatchStrategy {
  execute(board: Board, tiles: Tile[]): MatchResult {
    return {
      matchedTiles: tiles,
      score: tiles.length * 10,
      specialCreated: null
    };
  }
}

// L型/T型消除策略
export class LTMatchStrategy implements IMatchStrategy {
  execute(board: Board, tiles: Tile[]): MatchResult {
    return {
      matchedTiles: tiles,
      score: tiles.length * 15,
      specialCreated: SpecialTileType.LIGHTNING
    };
  }
}

// 五连消除策略
export class FiveMatchStrategy implements IMatchStrategy {
  execute(board: Board, tiles: Tile[]): MatchResult {
    return {
      matchedTiles: tiles,
      score: tiles.length * 20,
      specialCreated: SpecialTileType.RAINBOW
    };
  }
}
```

### 3.5 对象池模式 (Object Pool)

**应用场景**: 复用消除棋子、特效，减少GC压力

```typescript
// src/core/TilePool.ts
export class TilePool {
  private pool: Phaser.GameObjects.Sprite[] = [];
  private scene: Phaser.Scene;

  constructor(scene: Phaser.Scene, initialSize: number = 20) {
    this.scene = scene;
    for (let i = 0; i < initialSize; i++) {
      this.pool.push(scene.add.sprite(0, 0, 'gem_red'));
      this.pool[i].setActive(false);
      this.pool[i].setVisible(false);
    }
  }

  get(textureKey: string): Phaser.GameObjects.Sprite | null {
    const tile = this.pool.find(t => !t.active && t.texture.key === textureKey);
    if (tile) {
      tile.setActive(true);
      tile.setVisible(true);
      return tile;
    }
    return null;
  }

  release(tile: Phaser.GameObjects.Sprite): void {
    tile.setActive(false);
    tile.setVisible(false);
    tile.setPosition(-100, -100); // 移出屏幕
  }

  grow(size: number): void {
    for (let i = 0; i < size; i++) {
      const textures = Object.keys(TileFactory.textures);
      const texture = textures[Math.floor(Math.random() * textures.length)];
      const tile = this.scene.add.sprite(0, 0, texture);
      tile.setActive(false);
      tile.setVisible(false);
      this.pool.push(tile);
    }
  }
}
```

### 3.6 命令模式 (Command)

**应用场景**: 撤销/重做操作

```typescript
// src/core/commands/ICommand.ts
export interface ICommand {
  execute(): void;
  undo(): void;
}

// 交换棋子命令
export class SwapTileCommand implements ICommand {
  constructor(
    private tile1: Tile,
    private tile2: Tile,
    private board: Board
  ) {}

  execute(): void {
    this.board.swapTiles(this.tile1, this.tile2);
  }

  undo(): void {
    this.board.swapTiles(this.tile1, this.tile2);
  }
}

// 使用
const commandHistory: ICommand[] = [];

function swapAndRecord(t1: Tile, t2: Tile) {
  const command = new SwapTileCommand(t1, t2, board);
  command.execute();
  commandHistory.push(command);
}

function undo() {
  const lastCommand = commandHistory.pop();
  if (lastCommand) {
    lastCommand.undo();
  }
}
```

### 3.7 状态模式 (State)

**应用场景**: 游戏状态管理（等待、动画中、检查消除、下落）

```typescript
// src/core/states/GameState.ts
export interface IGameState {
  enter(): void;
  exit(): void;
  update(delta: number): void;
}

// 等待输入状态
export class IdleState implements IGameState {
  constructor(private game: GameScene) {}

  enter(): void {
    this.game.input.enabled = true;
  }

  exit(): void {
    this.game.input.enabled = false;
  }

  update(delta: number): void {
    // 无需更新
  }
}

// 匹配检查状态
export class MatchingState implements IGameState {
  constructor(private game: GameScene) {}

  enter(): void {
    const matches = this.game.board.findMatches();
    if (matches.length > 0) {
      this.game.processMatches(matches);
    } else {
      this.game.stateMachine.change(new IdleState(this.game));
    }
  }

  exit(): void {}

  update(delta: number): void {}
}

// 状态机
export class GameStateMachine {
  private currentState: IGameState;

  constructor(initialState: IGameState) {
    this.currentState = initialState;
    this.currentState.enter();
  }

  change(newState: IGameState): void {
    this.currentState.exit();
    this.currentState = newState;
    this.currentState.enter();
  }

  update(delta: number): void {
    this.currentState.update(delta);
  }
}
```

---

## 4. 模块化设计

### 4.1 核心模块

#### 4.1.1 GameManager
**职责**: 游戏总控制器

```typescript
// src/core/GameManager.ts
export class GameManager {
  private static instance: GameManager;
  private scene: Phaser.Scene;
  private stateMachine: GameStateMachine;
  private scoreManager: ScoreManager;
  private levelManager: LevelManager;
  private saveSystem: SaveSystem;

  private constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.initializeManagers();
  }

  static getInstance(scene?: Phaser.Scene): GameManager {
    if (!GameManager.instance && scene) {
      GameManager.instance = new GameManager(scene);
    }
    return GameManager.instance!;
  }

  private initializeManagers(): void {
    this.scoreManager = new ScoreManager();
    this.levelManager = new LevelManager();
    this.saveSystem = new SaveSystem();
    this.stateMachine = new GameStateMachine(new IdleState(this.scene));
  }

  // 游戏流程控制
  startLevel(levelId: number): void {
    const levelConfig = this.levelManager.loadLevel(levelId);
    this.scene.launch(levelConfig);
  }

  pauseGame(): void {
    this.scene.scene.pause();
  }

  resumeGame(): void {
    this.scene.scene.resume();
  }

  endLevel(success: boolean): void {
    if (success) {
      this.levelComplete();
    } else {
      this.levelFailed();
    }
  }

  private levelComplete(): void {
    const stars = this.scoreManager.calculateStars();
    this.saveSystem.saveLevelProgress(this.levelManager.currentLevelId, stars);
    EventManager.getInstance().emit(GameEvents.LEVEL_COMPLETE, { stars });
  }

  private levelFailed(): void {
    EventManager.getInstance().emit(GameEvents.LEVEL_FAILED);
  }
}
```

#### 4.1.2 Match3Engine
**职责**: 消除逻辑核心

```typescript
// src/core/Match3Engine.ts
export class Match3Engine {
  private board: Tile[][];
  private matchStrategies: Record<number, IMatchStrategy> = {
    3: new NormalMatchStrategy(),
    4: new LTMatchStrategy(),
    5: new FiveMatchStrategy()
  };

  findMatches(): MatchResult[] {
    const horizontalMatches = this.findHorizontalMatches();
    const verticalMatches = this.findVerticalMatches();
    return this.mergeMatches(horizontalMatches, verticalMatches);
  }

  private findHorizontalMatches(): Tile[][] {
    const matches: Tile[][] = [];
    for (let row = 0; row < this.board.length; row++) {
      let match: Tile[] = [this.board[row][0]];
      for (let col = 1; col < this.board[row].length; col++) {
        const current = this.board[row][col];
        const previous = this.board[row][col - 1];

        if (current.type === previous.type) {
          match.push(current);
        } else {
          if (match.length >= 3) matches.push([...match]);
          match = [current];
        }
      }
      if (match.length >= 3) matches.push(match);
    }
    return matches;
  }

  private findVerticalMatches(): Tile[][] {
    // 类似横向检测的逻辑
  }

  swapTiles(tile1: Tile, tile2: Tile): boolean {
    const temp = this.board[tile1.row][tile1.col];
    this.board[tile1.row][tile1.col] = this.board[tile2.row][tile2.col];
    this.board[tile2.row][tile2.col] = temp;

    const matches = this.findMatches();
    if (matches.length === 0) {
      // 交换无效，恢复
      this.swapTiles(tile1, tile2);
      return false;
    }
    return true;
  }

  applyGravity(): void {
    for (let col = 0; col < this.board[0].length; col++) {
      let emptyRow = this.board.length - 1;
      for (let row = this.board.length - 1; row >= 0; row--) {
        if (this.board[row][col]) {
          if (row !== emptyRow) {
            this.board[emptyRow][col] = this.board[row][col];
            this.board[row][col] = null;
            emptyRow--;
          } else {
            emptyRow--;
          }
        }
      }
      // 填充新棋子
      for (let row = 0; row <= emptyRow; row++) {
        this.board[row][col] = TileFactory.createRandom(row, col);
      }
    }
  }
}
```

### 4.2 数据模块

#### 4.2.1 SaveSystem
**职责**: 本地存储管理

```typescript
// src/core/SaveSystem.ts
export class SaveSystem {
  private static readonly SAVE_KEY = 'match3_save';
  private static readonly SETTINGS_KEY = 'match3_settings';

  save(data: GameSaveData): boolean {
    try {
      const json = JSON.stringify(data);
      localStorage.setItem(SaveSystem.SAVE_KEY, json);
      return true;
    } catch (error) {
      console.error('Save failed:', error);
      return false;
    }
  }

  load(): GameSaveData | null {
    try {
      const json = localStorage.getItem(SaveSystem.SAVE_KEY);
      return json ? JSON.parse(json) : null;
    } catch (error) {
      console.error('Load failed:', error);
      return null;
    }
  }

  export(): string {
    const data = this.load();
    return btoa(JSON.stringify(data));
  }

  import(encoded: string): boolean {
    try {
      const json = atob(encoded);
      const data = JSON.parse(json);
      return this.save(data);
    } catch (error) {
      console.error('Import failed:', error);
      return false;
    }
  }

  clear(): void {
    localStorage.removeItem(SaveSystem.SAVE_KEY);
  }
}
```

### 4.3 UI模块

```typescript
// src/ui/components/LevelSelect.tsx
import React from 'react';
import { useSaveStore } from '../stores/saveStore';

export const LevelSelect: React.FC = () => {
  const { unlockedLevels, levelStars, currentLevel } = useSaveStore();

  return (
    <div className="level-grid">
      {Array.from({ length: 100 }, (_, i) => {
        const levelId = i + 1;
        const isUnlocked = unlockedLevels.includes(levelId);
        const stars = levelStars[levelId] || 0;

        return (
          <button
            key={levelId}
            disabled={!isUnlocked}
            className={`level-button ${isUnlocked ? 'unlocked' : 'locked'} ${
              currentLevel === levelId ? 'current' : ''
            }`}
            onClick={() => handleLevelSelect(levelId)}
          >
            <span className="level-number">{levelId}</span>
            <span className="stars">
              {Array(3).fill(null).map((_, i) => (
                <span
                  key={i}
                  className={`star ${i < stars ? 'earned' : ''}`}
                >
                  ★
                </span>
              ))}
            </span>
          </button>
        );
      })}
    </div>
  );
};
```

---

## 5. 目录结构

```
a-game/
├── src/
│   ├── main.ts                    # JS应用入口（被public/index.html加载）
│   │
│   ├── core/                     # 核心游戏逻辑
│   │   ├── GameManager.ts         # 游戏总控制器
│   │   ├── Match3Engine.ts       # 消除引擎
│   │   ├── Board.ts              # 棋盘管理
│   │   ├── Tile.ts               # 棋子定义
│   │   │
│   │   ├── managers/             # 管理器模块
│   │   │   ├── ScoreManager.ts
│   │   │   ├── LevelManager.ts
│   │   │   ├── AudioManager.ts
│   │   │   └── EffectManager.ts
│   │   │
│   │   ├── strategies/           # 策略模式
│   │   │   ├── IMatchStrategy.ts
│   │   │   ├── NormalMatchStrategy.ts
│   │   │   ├── LTMatchStrategy.ts
│   │   │   └── FiveMatchStrategy.ts
│   │   │
│   │   ├── states/               # 状态模式
│   │   │   ├── IGameState.ts
│   │   │   ├── IdleState.ts
│   │   │   ├── MatchingState.ts
│   │   │   ├── FallingState.ts
│   │   │   └── GameStateMachine.ts
│   │   │
│   │   ├── commands/             # 命令模式
│   │   │   ├── ICommand.ts
│   │   │   ├── SwapTileCommand.ts
│   │   │   └── CommandHistory.ts
│   │   │
│   │   ├── factories/            # 工厂模式
│   │   │   ├── TileFactory.ts
│   │   │   └── EffectFactory.ts
│   │   │
│   │   └── utils/               # 工具类
│   │       ├── TilePool.ts
│   │       ├── EventManager.ts
│   │       └── CoordinateHelper.ts
│   │
│   ├── data/                     # 数据层
│   │   ├── SaveSystem.ts         # 存储系统
│   │   ├── ConfigManager.ts      # 配置管理
│   │   ├── StatsManager.ts       # 统计管理
│   │   │
│   │   ├── config/              # 配置文件
│   │   │   ├── levels/
│   │   │   │   ├── level1.json
│   │   │   │   ├── level2.json
│   │   │   │   └── ...
│   │   │   └── game-config.json
│   │   │
│   │   └── types/               # 类型定义
│   │       ├── game.ts
│   │       ├── tile.ts
│   │       └── save.ts
│   │
│   ├── scenes/                   # Phaser场景
│   │   ├── GameScene.ts         # 游戏场景
│   │   ├── MenuScene.ts         # 菜单场景
│   │   ├── LoadingScene.ts      # 加载场景
│   │   └── ResultsScene.ts      # 结果场景
│   │
│   ├── ui/                      # React UI
│   │   ├── main.tsx
│   │   ├── components/
│   │   │   ├── LevelSelect.tsx
│   │   │   ├── Settings.tsx
│   │   │   ├── ScoreBoard.tsx
│   │   │   └── Achievements.tsx
│   │   └── stores/
│   │       └── saveStore.ts      # Zustand状态管理
│   │
│   └── assets/                   # 游戏资源
│       ├── images/
│       │   ├── gems/
│       │   │   ├── gem_red.png
│       │   │   ├── gem_blue.png
│       │   │   └── ...
│       │   ├── ui/
│       │   └── backgrounds/
│       ├── audio/
│       │   ├── bgm/
│       │   └── sfx/
│       └── fonts/
│
├── public/                      # 静态资源
│   └── index.html
│
├── types/                       # 全局类型定义
│   └── global.d.ts
│
├── vite.config.ts               # Vite配置
├── tsconfig.json               # TypeScript配置
├── tailwind.config.js          # Tailwind配置
├── package.json
└── README.md
```

---

## 6. 开发工具链

### 6.1 Vite配置

```typescript
// vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@core': path.resolve(__dirname, './src/core'),
      '@data': path.resolve(__dirname, './src/data'),
      '@ui': path.resolve(__dirname, './src/ui'),
      '@scenes': path.resolve(__dirname, './src/scenes')
    }
  },
  assetsInclude: ['**/*.json', '**/*.png', '**/*.mp3'],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'phaser': ['phaser'],
          'react-vendor': ['react', 'react-dom']
        }
      }
    }
  },
  server: {
    port: 3000,
    open: true
  }
});
```

### 6.2 TypeScript配置

```json
// tsconfig.json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"],
      "@core/*": ["src/core/*"],
      "@data/*": ["src/data/*"],
      "@ui/*": ["src/ui/*"],
      "@scenes/*": ["src/scenes/*"]
    }
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

### 6.3 ESLint配置

```javascript
// .eslintrc.cjs
module.exports = {
  root: true,
  env: { browser: true, es2020: true },
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
    'plugin:react-hooks/recommended'
  ],
  ignorePatterns: ['dist', '.eslintrc.cjs'],
  parser: '@typescript-eslint/parser',
  plugins: ['react-refresh'],
  rules: {
    'react-refresh/only-export-components': 'warn',
    '@typescript-eslint/no-explicit-any': 'error',
    '@typescript-eslint/explicit-function-return-type': 'warn'
  }
};
```

---

## 7. 性能优化策略

### 7.1 渲染优化

| 策略 | 实现方式 | 效果 |
|--------|----------|------|
| **对象池** | TilePool复用Sprite | 减少GC，提升20-30%性能 |
| **批量渲染** | 相同纹理合并绘制 | 减少Draw Calls |
| **纹理图集** | 单个图片包含多元素 | 减少纹理切换 |
| **离屏Canvas** | 静态UI预渲染 | 减少实时渲染开销 |
| **脏矩形** | 只重绘变化区域 | 降低CPU占用 |

### 7.2 内存优化

```typescript
// 资源懒加载
export class AssetLoader {
  private loadedAssets = new Set<string>();

  async loadLevelAssets(levelId: number): Promise<void> {
    const config = await import(`@/data/config/levels/level${levelId}.json`);
    const requiredAssets = this.extractAssetKeys(config);

    for (const asset of requiredAssets) {
      if (!this.loadedAssets.has(asset)) {
        await this.scene.load.image(asset, asset);
        this.loadedAssets.add(asset);
      }
    }
  }

  // 卸载未使用资源
  unloadAssets(levelId: number): void {
    const config = this.levelManager.getLevelConfig(levelId);
    const requiredAssets = this.extractAssetKeys(config);

    for (const asset of this.loadedAssets) {
      if (!requiredAssets.has(asset)) {
        this.scene.textures.remove(asset);
        this.loadedAssets.delete(asset);
      }
    }
  }
}
```

### 7.3 计算优化

```typescript
// 缓存计算结果
export class Board {
  private matchCache = new Map<string, MatchResult[]>();
  private lastBoardHash = '';

  findMatches(): MatchResult[] {
    const currentHash = this.calculateHash();
    if (currentHash === this.lastBoardHash && this.matchCache.has(currentHash)) {
      return this.matchCache.get(currentHash)!;
    }

    const matches = this.calculateMatches();
    this.matchCache.set(currentHash, matches);
    this.lastBoardHash = currentHash;

    return matches;
  }

  private calculateHash(): string {
    // 快速计算棋盘哈希
  }
}
```

### 7.4 Bundle优化

```typescript
// vite.config.ts - 代码分割
export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          if (id.includes('node_modules/phaser')) {
            return 'vendor-phaser';
          }
          if (id.includes('node_modules/react')) {
            return 'vendor-react';
          }
          if (id.includes('/src/scenes/')) {
            return 'scenes';
          }
          if (id.includes('/src/ui/')) {
            return 'ui';
          }
        }
      }
    },
    chunkSizeWarningLimit: 1000
  },
  // 启用压缩
  minify: 'terser',
  terserOptions: {
    compress: {
      drop_console: true,
      drop_debugger: true
    }
  }
});
```

---

## 8. 扩展性设计

### 8.1 插件系统

```typescript
// src/core/plugins/IPlugin.ts
export interface IGamePlugin {
  name: string;
  version: string;
  init(game: GameManager): void;
  update(delta: number): void;
  destroy(): void;
}

// 插件管理器
export class PluginManager {
  private plugins = new Map<string, IGamePlugin>();

  register(plugin: IGamePlugin): void {
    if (this.plugins.has(plugin.name)) {
      console.warn(`Plugin ${plugin.name} already registered`);
      return;
    }
    plugin.init(GameManager.getInstance());
    this.plugins.set(plugin.name, plugin);
  }

  unregister(name: string): void {
    const plugin = this.plugins.get(name);
    if (plugin) {
      plugin.destroy();
      this.plugins.delete(name);
    }
  }

  update(delta: number): void {
    this.plugins.forEach(plugin => plugin.update(delta));
  }
}
```

### 8.2 自定义元素

```typescript
// 支持通过配置添加新元素
interface CustomTileConfig {
  type: string;
  texture: string;
  matchScore: number;
  specialEffect?: (position: Vector2) => void;
}

export class TileRegistry {
  private static customTiles = new Map<string, CustomTileConfig>();

  static register(config: CustomTileConfig): void {
    this.customTiles.set(config.type, config);
  }

  static create(type: string, row: number, col: number): Tile {
    const config = this.customTiles.get(type);
    if (config) {
      return {
        type,
        row,
        col,
        textureKey: config.texture,
        matchScore: config.matchScore,
        customEffect: config.specialEffect
      };
    }
    return TileFactory.create(type as TileType, row, col);
  }
}
```

---

## 9. 总结

### 技术栈优势

| 维度 | 优势 |
|------|------|
| **简单** | Phaser内置功能齐全，Vite零配置，TypeScript类型提示完善 |
| **强大** | 支持WebGL渲染，对象池优化，设计模式可扩展性强 |
| **稳定** | 成熟生态系统，社区活跃，长期维护 |

### 设计模式收益

| 模式 | 收益 |
|------|------|
| 单例模式 | 全局唯一管理器，避免重复创建 |
| 观察者模式 | 解耦模块间通信，易于扩展 |
| 工厂模式 | 统一创建逻辑，减少重复代码 |
| 策略模式 | 算法可替换，易于测试 |
| 对象池模式 | 性能优化，减少GC压力 |
| 命令模式 | 支持撤销/重做，操作历史可追溯 |
| 状态模式 | 状态转换清晰，易于管理 |

### 下一步

1. 初始化项目脚手架
2. 实现核心Game Manager
3. 构建棋盘系统
4. 实现消除逻辑
5. 添加UI界面
6. 集成存储系统
7. 性能测试与优化

---

**文档版本**: v1.0
**创建日期**: 2026-01-31
**作者**: Tech Team
