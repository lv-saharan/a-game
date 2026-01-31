# 消消乐游戏实施计划

## 概览

本计划基于 `game-design-document.md` 和 `tech-stack.md` 文档，分阶段实施Web版消消乐游戏。

**技术栈**：Phaser 3.80+ + TypeScript 5.x + Vite 5.x + React 18 + Zustand
**目标**：500关卡、本地存储、6级难度系统

---

## 第一阶段：项目初始化

### 步骤1：创建项目脚手架
使用 Vite 创建 React + TypeScript 项目模板。

**验证**：运行 `npm run dev`，浏览器能访问 http://localhost:3000

### 步骤2：安装核心依赖
安装 Phaser 3.80+、Zustand、Tailwind CSS 及开发工具。

**验证**：检查 `package.json`，所有依赖正确安装，无版本冲突

### 步骤3：配置开发环境
创建 `vite.config.ts`、`tsconfig.json`、`.eslintrc.cjs`、`tailwind.config.js`。

**验证**：运行 `npm run type-check` 和 `npm run lint`，无错误

### 步骤4：设置目录结构
按 tech-stack.md 规范创建文件夹：src/core、src/ui、src/data、src/scenes。

**验证**：所有文件夹存在，符合预定结构

### 步骤5：准备 React + Phaser 集成容器
在 `public/index.html` 中创建两个独立 DOM 容器：
- `<div id="ui-root">`（z-index: 100）用于 React UI
- `<div id="phaser-root">`（z-index: 10）用于 Phaser Game

**验证**：HTML 中包含两个独立容器，z-index 正确设置

### 步骤6：配置 React + Phaser 共存
创建 `src/main.ts`（JS应用入口，被public/index.html加载）：
- 使用 `createRoot` 挂载 React 到 ui-root
- 初始化 Phaser Game，parent 指向 phaser-root
- 通过 EventManager 进行双向往数据通信

**验证**：React UI 和 Phaser Game 同时正常运行，无渲染冲突

---

## 第二阶段：类型定义

### 步骤7：定义核心数据类型
创建 `src/core/types/tile.ts`，定义 TileType 枚举（红、蓝、绿、黄、紫、橙）和 SpecialTileType（火焰、闪电、彩虹）。

**验证**：创建 Tile 类型实例，TypeScript 类型检查通过

### 步骤8：定义游戏事件类型
创建 `src/core/types/events.ts`，定义 GameEvents 枚举（TILE_MATCHED、TILE_SWAPPED、LEVEL_COMPLETE、LEVEL_FAILED、SCORE_UPDATED、COMBO_STARTED、COMBO_ENDED、ANIMATION_COMPLETE）。

**验证**：枚举包含所有游戏事件，无重复

### 步骤9：定义关卡数据结构
创建 `src/data/types/level.ts`，定义 LevelConfig 接口：
```typescript
interface LevelConfig {
  id: number;
  name: string;
  difficulty: 'EASY' | 'NORMAL' | 'HARD' | 'VERY_HARD' | 'NIGHTMARE';
  boardSize: { rows: number; cols: number };
  tileTypes: number;
  obstacles: Array<{ type: 'ice' | 'stone' | 'chain'; row: number; col: number; hp: number }>;
  goal: { type: 'score' | 'collect'; target: number; tileType?: TileType };
  maxMoves: number;
}
```

**验证**：创建关卡配置对象，符合接口定义

### 步骤10：定义存档数据结构
创建 `src/data/types/save.ts`，定义 GameSaveData 接口：
```typescript
interface GameSaveData {
  version: string;
  timestamp: number;
  player: { name: string; level: number; stars: number; coins: number; playTime: number };
  progress: { unlockedLevels: number[]; levelStars: Record<number, number>; levelScores: Record<number, number> };
  settings: { soundEnabled: boolean; musicEnabled: boolean; theme: string };
  achievements: Achievement[];
  daily: { lastLoginDate: string; consecutiveDays: number; claimedRewards: string[] };
}
```

**验证**：创建完整存档对象，序列化/反序列化成功

---

## 第三阶段：事件系统

### 步骤11：实现事件管理器
创建 `src/core/utils/EventManager.ts`，使用单例模式，实现 on、emit、off 方法。

**验证**：注册事件监听器，触发事件后监听器被调用

### 步骤12：编写事件管理器测试
创建 `src/core/utils/EventManager.test.ts`，测试事件注册、触发、移除、重复注册处理。

**验证**：运行 `npm run test -- --run EventManager.test.ts`，所有测试通过

---

## 第四阶段：棋子系统

### 步骤13：创建 Tile 接口
创建 `src/core/Tile.ts`，定义位置（row、col）、类型、状态（active、locked、obstacle）属性。

**验证**：创建 Tile 对象，所有属性类型正确

### 步骤14：实现 TileFactory
创建 `src/core/factories/TileFactory.ts`，实现 create、createSpecial 方法，根据 TileType 创建对应 Tile 对象。

**验证**：调用工厂方法，返回正确的 Tile 对象

### 步骤15：实现 Board 类
创建 `src/core/Board.ts`，实现 8x8 二维数组管理，添加获取、移除、交换、清除方法。

**验证**：创建 8x8 棋盘，获取指定位置 Tile 返回正确值

### 步骤16：编写棋子系统测试
创建 `src/core/Board.test.ts`，测试棋盘初始化、Tile 获取、边界检查、交换操作。

**验证**：运行测试，所有测试通过

---

## 第五阶段：对象池

### 步骤17：实现 TilePool
创建 `src/core/utils/TilePool.ts`，实现 get、release、grow 方法，管理 Tile Sprite 复用。

**验证**：从池中获取 Tile，释放后可再次获取

### 步骤18：编写对象池测试
创建 `src/core/utils/TilePool.test.ts`，测试对象池初始化、获取、释放、增长、边界情况。

**验证**：运行测试，对象池复用成功，无内存泄漏

---

## 第六阶段：匹配引擎

### 步骤19：定义匹配策略接口
创建 `src/core/strategies/IMatchStrategy.ts`，定义 execute 方法签名，返回 MatchResult。

**验证**：创建实现类，符合接口定义

### 步骤20：实现 NormalMatchStrategy
创建 `src/core/strategies/NormalMatchStrategy.ts`，实现 3 连消除逻辑，返回分数和匹配的 Tile 数组。

**验证**：传入 3 个相同 Tile，返回正确分数和 Tile 数组

### 步骤21：实现 LTMatchStrategy
创建 `src/core/strategies/LTMatchStrategy.ts`，实现 L/T 型（4 连）消除逻辑，返回闪电特殊道具。

**验证**：传入 L/T 型 Tile 数组，返回闪电特殊道具

### 步骤22：实现 FiveMatchStrategy
创建 `src/core/strategies/FiveMatchStrategy.ts`，实现 5 连消除逻辑，返回彩虹炸弹。

**验证**：传入 5 个相同 Tile，返回彩虹炸弹

### 步骤23：实现 Match3Engine
创建 `src/core/Match3Engine.ts`，实现：
- 横向匹配算法（逐行检测）
- 纵向匹配算法（逐列检测）
- 交换验证（交换后检查匹配，无匹配则恢复）
- 重力下落（上方元素下落，填充新 Tile）

**验证**：交换相邻 Tile 形成匹配返回 true，无效交换返回 false 并恢复

### 步骤24：编写匹配引擎测试
创建 `src/core/Match3Engine.test.ts`，测试各种匹配模式、交换验证、重力下落、边界情况。

**验证**：运行测试，所有匹配逻辑正确

---

## 第七阶段：游戏状态机

### 步骤25：定义游戏状态接口
创建 `src/core/states/IGameState.ts`，定义 enter、exit、update 方法。

**验证**：创建状态类，符合接口

### 步骤26：实现 IdleState
创建 `src/core/states/IdleState.ts`，进入时启用输入，退出时禁用，update 空实现。

**验证**：状态切换时输入状态正确改变

### 步骤27：实现 MatchingState
创建 `src/core/states/MatchingState.ts`，进入时调用 Match3Engine.findMatches()，处理匹配结果，完成后触发 ANIMATION_COMPLETE 事件。

**验证**：进入状态后匹配逻辑执行，动画完成事件正确触发

### 步骤28：实现 FallingState
创建 `src/core/states/FallingState.ts`，进入时调用 Board.applyGravity()，下落完成后触发 ANIMATION_COMPLETE 事件。

**验证**：进入状态后下落动画播放，完成事件正确触发

### 步骤29：实现 GameStateMachine
创建 `src/core/states/GameStateMachine.ts`，实现 change、update 方法，监听 ANIMATION_COMPLETE 事件自动切换状态。

**验证**：状态切换时 enter/exit 正确执行，事件驱动状态转换

### 步骤30：编写状态机测试
创建 `src/core/states/GameStateMachine.test.ts`，测试状态切换、生命周期、事件驱动转换。

**验证**：运行测试，状态转换正确

---

## 第八阶段：管理器系统

### 步骤31：实现 ScoreManager
创建 `src/core/managers/ScoreManager.ts`，实现分数添加、获取、重置、星级计算（基于剩余步数百分比）。

**验证**：添加分数后总分正确，星级计算符合文档标准（入门关：剩余>30%，标准关：剩余>50%，困难关：剩余>40%）

### 步骤32：实现 LevelManager
创建 `src/core/managers/LevelManager.ts`，实现关卡加载、解锁逻辑（第1-20关免费，之后累计星数解锁）、当前关卡跟踪。

**验证**：加载关卡返回配置，解锁检查正确

### 步骤33：实现 AudioManager
创建 `src/core/managers/AudioManager.ts`，实现 BGM 和音效播放、音量控制（设置存 localStorage）。

**验证**：播放音效声音正确输出，音量修改生效

### 步骤34：编写管理器测试
创建 `src/core/managers/ScoreManager.test.ts`，测试分数计算、星级评价、重置。

**验证**：运行测试，所有管理器功能正常

---

## 第九阶段：命令模式

### 步骤35：定义命令接口
创建 `src/core/commands/ICommand.ts`，定义 execute、undo 方法。

**验证**：创建命令类，符合接口

### 步骤36：实现 SwapTileCommand
创建 `src/core/commands/SwapTileCommand.ts`，实现交换和撤销逻辑。

**验证**：执行命令后 Tile 交换，撤销后恢复

### 步骤37：实现 CommandHistory
创建 `src/core/commands/CommandHistory.ts`，管理命令栈，支持撤销/重做，最多保存 50 步历史。

**验证**：记录多个命令，撤销/重做正确工作

### 步骤38：编写命令模式测试
创建 `src/core/commands/CommandHistory.test.ts`，测试命令执行、撤销、重做、栈溢出保护。

**验证**：运行测试，操作历史正确

---

## 第十阶段：Phaser 场景

### 步骤39：创建 LoadingScene
创建 `src/scenes/LoadingScene.ts`，实现资源预加载、进度条显示。资源加载完成后使用 `this.scene.start('GameScene')` 切换。

**验证**：启动游戏显示加载场景，资源加载完成后自动切换到GameScene

### 步骤40：创建 MenuScene
创建 `src/scenes/MenuScene.ts`，实现主菜单、开始游戏按钮，点击后切换到 GameScene。

**验证**：点击开始按钮进入游戏场景

### 步骤41：创建 GameScene 基础
创建 `src/scenes/GameScene.ts`，实现 preload、create、update 方法，初始化 GameStateMachine。

**验证**：场景启动成功，update 循环运行，状态机初始化

### 步骤42：在 GameScene 中集成 Board
在 GameScene 中实例化 Board，渲染 8x8 棋盘 Tile，使用 TileFactory 创建 Sprite。

**验证**：棋盘 8x8 Tile 正确显示

### 步骤43：在 GameScene 中集成输入处理
添加 pointerdown 事件，实现 Tile 点击选择和交换。选择第一个 Tile 时高亮，点击相邻 Tile 时触发交换。

**验证**：点击 Tile 高亮，点击相邻 Tile 触发交换

### 步骤44：在 GameScene 中集成 Match3Engine
交换后调用 Match3Engine，触发匹配检查。匹配成功后触发 ANIMATION_COMPLETE 事件，由状态机处理。

**验证**：匹配成功消除 Tile，失败恢复

### 步骤45：编写场景测试
创建 `src/scenes/GameScene.test.ts`，创建 Mock Scene 工厂，测试场景初始化、preload、create、update。

**验证**：运行测试，场景生命周期正确

---

## 第十一阶段：本地存储

### 步骤46：实现 SaveSystem
创建 `src/data/SaveSystem.ts`，实现 save、load、export、import 方法。保存 GameSaveData 到 localStorage。

**验证**：保存数据到 localStorage，加载后数据完整，支持导出/导入

### 步骤47：实现数据迁移
添加 migrateData 方法，检查存档版本号，支持从 v1.0 升级到当前版本。

**验证**：加载旧版本数据自动迁移到新版本

### 步骤48：编写存储系统测试
创建 `src/data/SaveSystem.test.ts`，测试保存、加载、导出、导入、数据迁移、错误处理。

**验证**：运行测试，存储功能正常，数据完整性保证

---

## 第十二阶段：Zustand 状态管理

### 步骤49：创建 saveStore
创建 `src/ui/stores/saveStore.ts`，实现解锁关卡、星级、金币状态，通过 EventManager 监听 Phaser 游戏数据更新。

**验证**：状态更新后使用 hook 获取最新值

### 步骤50：创建 settingsStore
创建 `src/ui/stores/settingsStore.ts`，实现音量、语言、主题设置状态，持久化到 localStorage。

**验证**：设置修改立即生效并保存

### 步骤51：编写 Zustand store 测试
创建 `src/ui/stores/saveStore.test.ts`，测试状态更新、订阅、持久化。

**验证**：运行测试，状态管理正常

---

## 第十三阶段：React UI 组件

### 步骤52：创建 LevelSelect 组件
创建 `src/ui/components/LevelSelect.tsx`，显示 100 关卡网格、解锁状态、星级。使用 saveStore 获取数据。

**验证**：关卡按钮正确显示，锁定/解锁状态正确，星级显示准确

### 步骤53：创建 ScoreBoard 组件
创建 `src/ui/components/ScoreBoard.tsx`，显示当前分数、步数、目标进度条。使用 saveStore 获取数据。

**验证**：分数和步数实时更新，目标进度条准确

### 步骤54：创建 Settings 组件
创建 `src/ui/components/Settings.tsx`，实现音量、语言、主题设置。修改 settingsStore，设置持久化。

**验证**：设置修改立即生效

### 步骤55：创建 Achievements 组件
创建 `src/ui/components/Achievements.tsx`，显示成就列表、解锁状态、进度条。使用 saveStore 获取数据。

**验证**：成就正确显示，进度条准确

### 步骤56：编写 UI 组件测试
创建 `src/ui/components/LevelSelect.test.tsx`，测试组件渲染、交互、状态更新。

**验证**：运行测试，UI 组件功能正常

---

## 第十四阶段：React 集成

### 步骤57：创建 React UI 组件入口
创建 `src/ui/main.tsx`（React组件根组件，被src/main.ts导入使用）：
- 定义 App 组件，集成 LevelSelect、ScoreBoard、Settings、Achievements
- 使用 createRoot 渲染到 ui-root 容器

**验证**：UI 正确渲染到页面，组件正常工作

---

## 第十五阶段：关卡数据

### 步骤58：创建关卡配置模板
创建 `src/data/config/levels/level1.json`，定义入门级教学关：
```json
{
  "id": 1,
  "name": "第一课：基础操作",
  "difficulty": "EASY",
  "boardSize": { "rows": 6, "cols": 6 },
  "tileTypes": 5,
  "obstacles": [],
  "goal": { "type": "score", "target": 500 },
  "maxMoves": 10
}
```

**验证**：关卡加载后配置正确解析，符合 LevelConfig 接口

### 步骤59：创建简单关卡
创建 5 个简单级别（level2-6.json），根据难度调节参数逐步增加难度：
- level2: 12步，无障碍
- level3: 15步，2个冰层障碍
- level4: 18步，3个石块障碍
- level5: 20步，石块+冰层组合
- level6: 20步，5种元素

**验证**：每个关卡正确加载，目标明确，难度递增

### 步骤60：创建普通关卡
创建 5 个普通级别（level7-11.json），使用 8x8 棋盘、6种元素，引入多种障碍物组合。

**验证**：障碍物正确渲染，破除逻辑工作

### 步骤61：编写关卡数据测试
创建 `src/data/config/levels.test.ts`，测试关卡加载、JSON 解析、默认值、难度参数验证。

**验证**：运行测试，关卡数据结构正确

---

## 第十六阶段：特殊道具

### 步骤62：实现火焰宝石效果
在 Match3Engine 中添加火焰宝石逻辑，消除后清除 3x3 范围内所有 Tile。

**验证**：火焰宝石触发，周围 Tile 正确消除

### 步骤63：实现闪电宝石效果
在 Match3Engine 中添加闪电宝石逻辑，清除整行和整列所有 Tile。

**验证**：闪电宝石触发，行列 Tile 正确清除

### 步骤64：实现彩虹炸弹效果
在 Match3Engine 中添加彩虹炸弹逻辑，与任意 Tile 交换后，消除所有同色 Tile。

**验证**：彩虹炸弹与任意 Tile 交换，同色 Tile 全部消除

### 步骤65：编写特殊道具测试
创建 `src/core/Match3Engine.test.ts` 扩展测试，测试火焰、闪电、彩虹炸弹效果，边界情况。

**验证**：运行测试，特殊道具效果正确

---

## 第十七阶段：障碍物系统

### 步骤66：定义障碍物类型
在 LevelConfig 接口 obstacles 数组中，定义 ice、stone、chain 类型及 HP 属性。

**验证**：障碍物类型正确定义，属性完整（row、col、type、hp）

### 步骤67：实现冰层障碍
在 Match3Engine 中添加冰层逻辑，需要消除上方元素 1 次，HP 归零时消失。

**验证**：冰层正确渲染，消除后 HP 减少，HP 归零时消失

### 步骤68：实现石块障碍
在 Match3Engine 中添加石块逻辑，需要消除上方元素 2 次，HP 归零时消失。

**验证**：石块正确渲染，两次消除后消失

### 步骤69：编写障碍物测试
创建 `src/core/Match3Engine.test.ts` 扩展测试，测试障碍物 HP、破除逻辑、多层障碍。

**验证**：运行测试，障碍物 HP 和破除逻辑正确

---

## 第十八阶段：GameManager 核心

### 步骤70：实现 GameManager 单例
创建 `src/core/GameManager.ts`，实现 getInstance、初始化管理器。

**验证**：获取单例实例，多次调用返回同一实例

### 步骤71：实现游戏流程控制
在 GameManager 中实现 startLevel、pauseGame、resumeGame、endLevel 方法。

**验证**：调用方法游戏流程正确执行（开始 → 暂停 → 继续 → 结束）

### 步骤72：集成所有管理器
在 GameManager 初始化中集成 EventManager、ScoreManager、LevelManager、SaveSystem、AudioManager。

**验证**：所有管理器正确初始化，无循环依赖

### 步骤73：编写 GameManager 测试
创建 `src/core/GameManager.test.ts`，测试单例、游戏流程、管理器集成。

**验证**：运行测试，GameManager 功能正常

---

## 第十九阶段：动画系统

### 步骤74：实现 Tile 交换动画
在 GameScene 中使用 Phaser Tweens 实现平滑交换动画（position tween），完成后触发 GameEvents.SWAP_COMPLETE。

**验证**：交换动画流畅，结束后触发 SWAP_COMPLETE 事件

### 步骤75：实现 Tile 消除动画
在 GameScene 中实现 Tile 消除时的缩小和淡出效果，完成后触发 GameEvents.ELIMINATE_COMPLETE。

**验证**：消除动画流畅，Tile 正确从棋盘移除

### 步骤76：实现 Tile 下落动画
在 GameScene 中实现 Tile 下落时的加速下落动画，完成后触发 GameEvents.FALL_COMPLETE。

**验证**：下落动画流畅，符合重力效果，完成后触发 FALL_COMPLETE 事件

### 步骤77：编写动画测试
创建 `src/scenes/GameScene.test.ts` 扩展测试，测试动画完成事件触发、动画时序。

**验证**：运行测试，动画系统工作正常，与状态机协调正确

---

## 第二十阶段：特效系统

### 步骤78：实现 EffectManager
创建 `src/core/managers/EffectManager.ts`，管理消除特效、连击特效、粒子池。

**验证**：调用特效方法，Phaser 粒子正确播放

### 步骤79：实现消除特效
在 EffectManager 中添加播放消除粒子效果方法。

**验证**：消除时粒子效果正确显示

### 步骤80：实现连击特效
在 EffectManager 中添加连击数字飘字和屏幕震动。连击时从 ScoreManager 获取连击数，显示飘字。

**验证**：连击时数字正确飘字，屏幕震动

### 步骤81：编写特效系统测试
创建 `src/core/managers/EffectManager.test.ts`，测试特效播放、粒子池、连击数字。

**验证**：运行测试，特效系统正常

---

## 第二十一阶段：星级评价

### 步骤82：实现星级计算逻辑
在 ScoreManager 中实现 calculateStars 方法，基于剩余步数百分比计算星级：
- 入门关：剩余步数 >30% → 3星，>15% → 2星
- 标准关：剩余步数 >50% → 3星，>20% → 2星
- 困难关：剩余步数 >40% → 3星，>25% → 2星

**验证**：不同表现返回 1-3 星，符合文档标准

### 步骤83：集成星级显示
在 GameScene 和 React UI 中显示星级评价。关卡结束触发 GameEvents.LEVEL_COMPLETE 事件，包含星级信息。

**验证**：关卡结束星级正确显示

### 步骤84：编写星级系统测试
创建 `src/core/managers/ScoreManager.test.ts` 扩展测试，测试星级计算各种场景。

**验证**：运行测试，星级计算准确

---

## 第二十二阶段：每日签到

### 步骤85：实现签到系统
在 SaveSystem 中添加每日签到逻辑，记录连续天数、最后登录日期、已领取奖励。

**验证**：每日首次登录签到成功，连续天数正确累加

### 步骤86：创建签到 UI 组件
创建 `src/ui/components/DailyReward.tsx`，显示签到按钮、连续天数、奖励预览。

**验证**：点击签到按钮奖励正确发放，连续天数显示正确

### 步骤87：编写签到系统测试
创建 `src/data/SaveSystem.test.ts` 扩展测试，测试签到逻辑、连续天数计算、奖励发放、日期判断。

**验证**：运行测试，签到系统正常

---

## 第二十三阶段：成就系统

### 步骤88：定义成就类型
在 GameSaveData 中添加 achievements 数组，定义 Achievement 接口：
```typescript
interface Achievement {
  id: string;
  name: string;
  description: string;
  target: number;
  progress: number;
  unlocked: boolean;
  unlockedAt?: number;
  reward: { coins: number; };
}
```

**验证**：成就数据结构完整，类型正确

### 步骤89：实现 AchievementManager
创建 `src/data/AchievementManager.ts`，实现成就解锁、进度更新、奖励发放。

**验证**：达成条件后成就自动解锁，奖励正确发放

### 步骤90：实现成就奖励发放
在成就解锁时自动发放金币奖励到 SaveSystem。

**验证**：成就解锁后奖励正确发放，金币总数增加

### 步骤91：编写成就系统测试
创建 `src/data/AchievementManager.test.ts`，测试成就解锁逻辑、进度更新、奖励发放。

**验证**：运行测试，成就系统正常

---

## 第二十四阶段：主题系统

### 步骤92：定义主题配置
创建 `src/data/config/themes.json`，定义主题配置：
```json
{
  "classic": { "name": "经典", "background": "bg_classic.png", "tilePrefix": "gem_" },
  "forest": { "name": "森林", "background": "bg_forest.png", "tilePrefix": "gem_forest_" },
  "ocean": { "name": "海洋", "background": "bg_ocean.png", "tilePrefix": "gem_ocean_" }
}
```

**验证**：主题配置正确加载，样式参数完整

### 步骤93：实现主题切换逻辑
在 settingsStore 中添加 theme 字段和 setTheme 方法。切换主题时重新加载 Phaser 资源并更新 React 状态。

**验证**：切换主题后游戏元素外观改变

### 步骤94：创建主题选择 UI
创建 `src/ui/components/ThemeSelect.tsx`，显示可用主题列表，解锁条件（累计星数）。

**验证**：点击主题后成功切换，未解锁主题显示锁定

### 步骤95：编写主题系统测试
创建 `src/ui/stores/settingsStore.test.ts` 扩展测试，测试主题切换、资源重新加载。

**验证**：运行测试，主题系统正常

---

## 第二十五阶段：性能优化

### 步骤96：实现纹理图集
将所有 Tile 精灵打包为图集，减少 Draw Call。使用纹理打包工具生成图集。

**验证**：使用图集后 Draw Call 数量减少

### 步骤97：优化对象池大小
根据实际测试调整 TilePool 初始大小（建议 64 个 Tile），平衡内存和性能。添加自动增长机制。

**验证**：运行游戏，内存占用稳定，无卡顿

### 步骤98：实现资源懒加载
修改 AssetLoader，按需加载关卡资源。切换关卡时卸载未使用资源，释放内存。

**验证**：切换关卡时只加载必要资源，内存占用降低

### 步骤99：编写性能测试
创建性能测试脚本，测量帧率、内存使用、Draw Calls。使用 Phaser 内置性能工具：
```typescript
// 在 GameScene 中
this.game.loop.timeFps; // 实际帧率
this.game.renderer.gl.drawCalls; // Draw Call 数量
```

**验证**：运行测试，目标 60fps 达成，Draw Calls 合理

---

## 第二十六阶段：集成测试

### 步骤100：创建端到端测试
创建 `integration/complete-game-flow.test.ts`，测试完整游戏流程：加载场景 → 菜单 → 游戏开始 → 完成关卡 → 保存进度。

**验证**：从加载到关卡通关全流程正常

### 步骤101：测试保存加载集成
创建 `integration/save-load-flow.test.ts`，测试存档和恢复：游戏进行中保存 → 重新加载恢复游戏状态。

**验证**：保存后重新加载游戏状态完整恢复

### 步骤102：运行完整测试套件
运行 `npm run test`，确保所有测试通过，无错误无失败。

**验证**：所有测试通过

---

## 第二十七阶段：构建与部署

### 步骤103：执行生产构建
运行 `npm run build`，检查构建输出无错误、无警告。

**验证**：dist 目录生成正确，bundle 大小合理（主 bundle <500KB）

### 步骤104：预览生产版本
运行 `npm run preview`，在本地预览构建产物。

**验证**：生产版本功能正常，与开发版本一致

---

## 验收标准

每个步骤完成后必须满足：

1. **类型检查**：`npm run type-check` 无错误
2. **Lint 检查**：`npm run lint` 无警告
3. **单元测试**：对应测试文件所有测试通过
4. **功能验证**：手动测试该步骤功能符合预期
5. **性能检查**：帧率保持在 60fps 左右，无明显卡顿

---

**计划版本**：v2.0
**创建日期**：2026-01-31
**总步骤数**：104
**预计工期**：11周（按 tech-stack.md 开发阶段）
