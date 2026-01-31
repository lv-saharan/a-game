# Architecture Documentation

## 项目概述

**项目名称**：a-game（消消乐Web游戏）
**技术栈**：Phaser 3.80+ + React 18 + TypeScript 5.x + Vite 5.x + Zustand
**架构模式**：分层架构 + 设计模式（单例、观察者、工厂、策略、状态、命令、对象池）

---

## 文件职责详解

### 📁 项目根目录

| 文件 | 职责 | 关键配置 |
|------|------|----------|
| `package.json` | 项目配置、依赖管理、脚本定义 | type: "module", scripts: dev/build/test |
| `vite.config.ts` | Vite构建配置、路径别名、插件 | @core, @data, @ui, @scenes 别名 |
| `tsconfig.json` | TypeScript编译配置 | strict: true, 路径映射 |
| `tsconfig.node.json` | Node环境配置 | 用于vite.config.ts |
| `.eslintrc.cjs` | ESLint代码检查规则 | no-explicit-any: error |
| `.prettierrc` | 代码格式化配置 | semi: true, singleQuote: true |
| `tailwind.config.js` | Tailwind CSS配置 | content: src/**/*.{js,ts,jsx,tsx} |

### 📁 public/（静态资源）

| 文件 | 职责 | 说明 |
|------|------|------|
| `index.html` | **应用入口HTML**（位于根目录） | 包含ui-root和phaser-root双容器，加载src/main.ts |

**双容器架构**：
```html
<div id="ui-root"></div>      <!-- React UI层，z-index: 100 -->
<div id="phaser-root"></div>  <!-- Phaser游戏层，z-index: 10 -->
```

### 📁 src/（源代码）

#### 🎮 核心层（src/core/）

**类型定义（src/core/types/）**

| 文件 | 职责 | 导出内容 |
|------|------|----------|
| `tile.ts` | 消除元素类型定义 | TileType, SpecialTileType, Tile, Position, ObstacleType, Obstacle, MatchResult, BoardSize, Difficulty |

**游戏核心**

| 文件 | 职责 | 设计模式 | 依赖 |
|------|------|----------|------|
| `GameManager.ts` | 游戏总控制器，协调所有管理器 | Singleton | EventManager, ScoreManager, LevelManager, SaveSystem, AudioManager |
| `Match3Engine.ts` | 消除逻辑核心 | Strategy | IMatchStrategy, Board, TileFactory |
| `Board.ts` | 8x8棋盘管理 | - | Tile, Position |
| `Tile.ts` | 棋子数据接口 | - | TileType, SpecialTileType |

**管理器（src/core/managers/）**

| 文件 | 职责 | 存储 | 事件 |
|------|------|------|------|
| `ScoreManager.ts` | 分数计算、星级评价、连击追踪 | 内存 | SCORE_UPDATED, COMBO_STARTED |
| `LevelManager.ts` | 关卡加载、解锁逻辑、进度跟踪 | localStorage | LEVEL_COMPLETE, LEVEL_FAILED |
| `AudioManager.ts` | BGM和音效播放、音量控制 | localStorage | - |
| `EffectManager.ts` | 消除特效、连击特效、粒子管理 | 内存 | - |

**策略模式（src/core/strategies/）**

| 文件 | 职责 | 输入 | 输出 |
|------|------|------|------|
| `IMatchStrategy.ts` | 策略接口 | Board, Tile[] | MatchResult |
| `NormalMatchStrategy.ts` | 3连消除 | 3个相同Tile | 分数x10 |
| `LTMatchStrategy.ts` | L/T型消除 | 4连Tile | 分数x15 + 闪电宝石 |
| `FiveMatchStrategy.ts` | 5连消除 | 5个相同Tile | 分数x20 + 彩虹炸弹 |

**状态模式（src/core/states/）**

| 文件 | 职责 | 生命周期 | 事件触发 |
|------|------|----------|----------|
| `IGameState.ts` | 状态接口 | enter, exit, update | - |
| `IdleState.ts` | 等待输入 | 启用/禁用输入 | - |
| `MatchingState.ts` | 匹配检查 | 执行匹配逻辑 | ANIMATION_COMPLETE |
| `FallingState.ts` | 下落动画 | 执行重力下落 | ANIMATION_COMPLETE |
| `GameStateMachine.ts` | 状态机 | change, update | 状态转换 |

**命令模式（src/core/commands/）**

| 文件 | 职责 | 方法 | 历史记录 |
|------|------|------|----------|
| `ICommand.ts` | 命令接口 | execute, undo | - |
| `SwapTileCommand.ts` | 交换命令 | 交换/恢复Tile | 支持撤销 |
| `CommandHistory.ts` | 命令栈 | push, pop, undo, redo | 最大50步 |

**工厂模式（src/core/factories/）**

| 文件 | 职责 | 创建对象 | 纹理映射 |
|------|------|----------|----------|
| `TileFactory.ts` | Tile工厂 | create, createSpecial | TileType -> textureKey |
| `EffectFactory.ts` | 特效工厂 | createParticle, createTween | - |

**工具类（src/core/utils/）**

| 文件 | 职责 | 设计模式 | 性能优化 |
|------|------|----------|----------|
| `EventManager.ts` | 事件总线 | Singleton, Observer | - |
| `TilePool.ts` | Tile对象池 | Object Pool | 减少GC |
| `CoordinateHelper.ts` | 坐标计算 | - | - |
| `AssetLoader.ts` | 资源加载 | - | 懒加载 |

#### 📱 数据层（src/data/）

**类型定义（src/data/types/）**

| 文件 | 职责 | 导出内容 |
|------|------|----------|
| `level.ts` | 关卡配置类型 | LevelConfig, Goal |
| `save.ts` | 存档数据类型 | GameSaveData, Achievement |
| `game.ts` | 游戏核心类型 | GameState, PlayerStats |

**数据管理**

| 文件 | 职责 | 存储方式 | 关键方法 |
|------|------|----------|----------|
| `SaveSystem.ts` | 存档管理 | localStorage | save, load, export, import |
| `ConfigManager.ts` | 配置管理 | JSON文件 | loadConfig, getConfig |
| `StatsManager.ts` | 统计管理 | localStorage | track, analyze |
| `AchievementManager.ts` | 成就系统 | localStorage | unlock, updateProgress |

**配置（src/data/config/）**

| 文件/目录 | 职责 | 格式 |
|-----------|------|------|
| `levels/` | 关卡配置文件 | level1.json, level2.json... |
| `game-config.json` | 全局游戏配置 | JSON |
| `themes.json` | 主题配置 | JSON |

#### 🎨 场景层（src/scenes/）

| 文件 | 职责 | Phaser场景 | 生命周期 |
|------|------|------------|----------|
| `LoadingScene.ts` | 资源加载、进度条 | Scene | preload, create |
| `MenuScene.ts` | 主菜单、开始按钮 | Scene | create |
| `GameScene.ts` | 游戏主场景 | Scene | preload, create, update |
| `ResultsScene.ts` | 关卡结算 | Scene | create |

**GameScene核心流程**：
```
preload() -> 加载资源
    ↓
create() -> 初始化Board、StateMachine、Input
    ↓
update() -> 每帧更新StateMachine
    ↓
handleInput() -> 检测点击、交换Tile
    ↓
Match3Engine.findMatches() -> 检测匹配
    ↓
processMatches() -> 消除、计分、特效
    ↓
applyGravity() -> 下落、填充新Tile
```

#### 🖼️ UI层（src/ui/）

**组件（src/ui/components/）**

| 文件 | 职责 | React特性 | 数据来源 |
|------|------|-----------|----------|
| `LevelSelect.tsx` | 关卡选择网格 | useStore | saveStore |
| `ScoreBoard.tsx` | 分数、步数、目标 | useStore | saveStore |
| `Settings.tsx` | 设置界面 | useStore | settingsStore |
| `Achievements.tsx` | 成就展示 | useStore | saveStore |
| `DailyReward.tsx` | 每日签到 | useStore | saveStore |
| `ThemeSelect.tsx` | 主题选择 | useStore | settingsStore |

**状态管理（src/ui/stores/）**

| 文件 | 职责 | 库 | 持久化 | 同步方式 |
|------|------|-----|--------|----------|
| `saveStore.ts` | 游戏进度 | Zustand | localStorage | EventManager订阅 |
| `settingsStore.ts` | 设置状态 | Zustand | localStorage | 直接修改 |

#### 🎨 资源（src/assets/）

| 目录 | 职责 | 文件类型 |
|------|------|----------|
| `images/gems/` | 宝石图片 | gem_red.png, gem_blue.png... |
| `images/ui/` | UI图片 | buttons, backgrounds |
| `audio/bgm/` | 背景音乐 | .mp3, .ogg |
| `audio/sfx/` | 音效 | match.mp3, swap.mp3... |

---

## 架构设计决策

### 1. React + Phaser 集成方式

**决策**：DOM覆盖层（z-index分层）

**理由**：
- React专注于菜单和设置UI（z-index: 100）
- Phaser专注于游戏板和动画（z-index: 10）
- 两者独立渲染，互不干扰
- 通过EventManager进行双向数据通信

**数据流向**：
```
Phaser → React: emit事件 → saveStore更新 → React重新渲染
React → Phaser: 调用GameManager方法 → Phaser响应
```

### 2. 状态管理策略

**游戏状态（Phaser）**：
- 使用GameStateMachine管理游戏流程
- 状态：Idle → Matching → Falling → Idle
- 事件驱动状态转换

**UI状态（React）**：
- 使用Zustand管理UI状态
- 自动持久化到localStorage
- 订阅Phaser事件同步数据

### 3. 性能优化策略

| 优化点 | 实现方式 | 效果 |
|--------|----------|------|
| 对象池 | TilePool复用Sprite | 减少20-30% GC压力 |
| 纹理图集 | 打包Tile精灵 | 减少Draw Calls |
| 懒加载 | AssetLoader按需加载 | 减少初始加载时间 |
| 缓存计算 | Board.findMatches()缓存 | 避免重复计算 |
| 代码分割 | Vite manualChunks | 优化Bundle大小 |

---

## 设计模式映射

| 模式 | 实现文件 | 核心思想 | 使用场景 |
|------|----------|----------|----------|
| **Singleton** | EventManager, GameManager, AudioManager | 全局唯一实例 | 管理器类 |
| **Observer** | EventManager + GameEvents | 解耦通信，事件驱动 | 跨模块通信 |
| **Factory** | TileFactory, EffectFactory | 统一创建逻辑 | 对象创建 |
| **Strategy** | Match3Engine + IMatchStrategy | 算法可替换 | 匹配算法 |
| **Object Pool** | TilePool | 复用对象，减少GC | Tile Sprite |
| **Command** | SwapTileCommand, CommandHistory | 支持撤销/重做 | 玩家操作 |
| **State** | GameStateMachine + IGameState | 状态转换清晰 | 游戏流程 |

---

## 关键约定

### 命名规范
- **类**：PascalCase（`GameManager`）
- **接口**：PascalCase + `I`前缀（`IGameState`, `IMatchStrategy`）
- **枚举**：PascalCase（`TileType`, `GameEvents`）
- **常量**：UPPER_SNAKE_CASE（`MAX_MOVES`, `SAVE_KEY`）
- **变量/方法**：camelCase（`findMatches`, `swapTiles`）
- **文件名**：PascalCase（`EventManager.ts`）

### 导入顺序
```typescript
// 1. 外部库（第三方）
import Phaser from 'phaser';
import React from 'react';

// 2. 内部模块（路径别名）
import { GameManager } from '@core/GameManager';
import { TileFactory } from '@core/factories/TileFactory';
import { LevelSelect } from '@ui/components/LevelSelect';

// 3. 类型（如果单独导出）
import type { Tile, MatchResult } from '@core/types/tile';
```

### 事件命名
- 使用GameEvents枚举
- 格式：`DOMAIN_ACTION`（如`TILE_MATCHED`, `LEVEL_COMPLETE`）

### 类型安全
- 严格模式：`"strict": true`
- 禁用`any`，使用具体类型
- 接口优于类型别名
- `readonly`用于不可变数据

---

## 依赖关系图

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
│  (src/ui/)     │   │  (src/scenes/) │
└───────┬────────┘   └───────┬────────┘
        │                    │
        └────────┬───────────┘
                 │
        ┌────────▼────────────────────────┐
        │      Game Manager (Core)      │
        │      (src/core/GameManager.ts)│
        └────────┬──────────────────────┘
                 │
    ┌────────────┼────────────┐
    │            │            │
┌───▼───┐  ┌───▼───┐  ┌────▼─────┐
│ Event │  │ Score │  │  Level   │
│Manager│  │Manager│  │ Manager  │
└───┬───┘  └───┬───┘  └────┬─────┘
    │          │           │
    └──────────┼───────────┘
               │
        ┌──────▼──────┐
        │  SaveSystem │
        │ (localStorage)│
        └─────────────┘
```

---

## 测试策略

### 单元测试
- **工具**：Vitest + @testing-library/react
- **覆盖**：core/, data/, ui/ 所有模块
- **Mock**：createMockScene() 工厂函数

### 集成测试
- **E2E**：完整游戏流程测试
- **存储**：save/load流程测试

### 性能测试
- **帧率**：Phaser内置工具（game.loop.timeFps）
- **Draw Calls**：game.renderer.gl.drawCalls
- **内存**：Chrome DevTools Performance

---

## 版本历史

| 版本 | 日期 | 变更 |
|------|------|------|
| v1.0 | 2026-01-31 | 初始架构文档，第一阶段完成 |

---

**文档版本**: v1.0
**创建日期**: 2026-01-31
**维护者**: Tech Team
