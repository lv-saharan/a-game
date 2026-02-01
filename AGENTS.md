# AGENTS.md - Agent Development Guide

This file provides essential guidelines for agentic coding agents working on this Match-3 game project.

# 重要提示：
# 思考问题时需要阅读技术栈约束 docs/@tech-stack.md
# 当技术栈调整后需要调整 docs/@tech-stack.md
# 写任何代码前必须完整阅读 docs/@architecture.md（包含完整数据库结构）
# 写任何代码前必须完整阅读 docs/@game-design-document.md
# 每完成一个重大功能或里程碑后，必须更新 docs/@architecture.md
# 每个bug修复都在 docs/@bugs.md 文件中记录bug描述、解决办法，提供后续的修改参考

## Build Commands

```bash
# Install dependencies
npm install

# Start development server (Vite)
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Run type checking
npm run type-check

# Run linting
npm run lint

# Format code
npm run format

# Run all tests
npm run test

# Run single test (specific file)
npm run test -- --run LevelManager.test.ts
npm run test -- --run src/core/managers/LevelManager.test.ts

# Run tests in watch mode
npm run test -- --watch

# Run tests with coverage
npm run test:coverage
```

## Code Style Guidelines

### TypeScript & Type Safety
- **Never** use `any`, `unknown`, or type assertions (`as Type`) unless absolutely necessary
- Use strict TypeScript mode (enabled in tsconfig.json)
- Define interfaces/types for all data structures
- Use `readonly` for immutable arrays/objects
- Prefer `const` over `let`, use `let` only when reassignment is needed

```typescript
// Good
interface Tile {
  type: TileType;
  row: number;
  col: number;
  readonly textureKey: string;
}

const tiles: readonly Tile[] = [...];

// Bad
const tiles: any[] = [];
const type = tile as TileType;
```

### Import Order & Style
```typescript
// 1. External libraries (third-party)
import Phaser from 'phaser';
import React from 'react';

// 2. Internal modules (with path aliases)
import { GameManager } from '@core/GameManager';
import { TileFactory } from '@core/factories/TileFactory';
import { LevelSelect } from '@ui/components/LevelSelect';

// 3. Types (if exported separately)
import type { GameConfig, Tile } from '@data/types/game';
```

### Naming Conventions

| Category | Convention | Example |
|-----------|-------------|----------|
| Classes | PascalCase | `GameManager`, `Match3Engine`, `TilePool` |
| Interfaces | PascalCase with `I` prefix | `IGameState`, `IMatchStrategy`, `ICommand` |
| Enums | PascalCase | `TileType`, `GameEvents`, `SpecialTileType` |
| Functions/Methods | camelCase | `findMatches()`, `swapTiles()`, `calculateScore()` |
| Variables/Properties | camelCase | `boardSize`, `currentScore`, `tilePool` |
| Constants | UPPER_SNAKE_CASE | `MAX_MOVES`, `DEFAULT_LEVEL`, `SAVE_KEY` |
| Private members | prefixed with `private` or use TypeScript's `private` keyword | `private board`, `private matchCache` |
| Static members | camelCase | `getInstance()`, `VERSION` |

### File & Folder Structure
```
src/
  core/
    GameManager.ts          # Class files: PascalCase
    managers/
      ScoreManager.ts
    strategies/
      IMatchStrategy.ts       # Interfaces: I+PascalCase
      NormalMatchStrategy.ts
    states/
      IGameState.ts
      IdleState.ts
  ui/
    components/
      LevelSelect.tsx           # React components: PascalCase
    stores/
      saveStore.ts             # Zustand stores: camelCase
  data/
    SaveSystem.ts
```

### Design Patterns Usage
Follow the patterns defined in `tech-stack.md`:

1. **Singleton**: Use for global managers (EventManager, GameManager)
   ```typescript
   private static instance: Manager;
   static getInstance(): Manager { /* ... */ }
   ```

2. **Strategy**: Use for algorithms that vary
   ```typescript
   interface IMatchStrategy { execute(): Result }
   class NormalMatchStrategy implements IMatchStrategy { /* ... */ }
   ```

3. **Factory**: Use for object creation
   ```typescript
   class TileFactory { static create(type): Tile { /* ... */ } }
   ```

4. **Command**: Use for undoable operations
   ```typescript
   interface ICommand { execute(): void; undo(): void }
   class SwapTileCommand implements ICommand { /* ... */ }
   ```

5. **State**: Use for game states
   ```typescript
   interface IGameState { enter(): void; exit(): void; update(delta): void }
   class IdleState implements IGameState { /* ... */ }
   ```

6. **Observer**: Use via EventManager for cross-module communication
   ```typescript
   EventManager.getInstance().on(GameEvents.TILE_MATCHED, handler);
   EventManager.getInstance().emit(GameEvents.LEVEL_COMPLETE, data);
   ```

### Error Handling

```typescript
// Use try-catch for I/O operations (storage, network, file loading)
export class SaveSystem {
  save(data: GameSaveData): boolean {
    try {
      const json = JSON.stringify(data);
      localStorage.setItem(SAVE_KEY, json);
      return true;
    } catch (error) {
      console.error('Save failed:', error);
      // Log error but don't crash the game
      return false;
    }
  }
}

// For logic errors, throw descriptive errors
export class Match3Engine {
  swapTiles(tile1: Tile, tile2: Tile): boolean {
    if (!tile1 || !tile2) {
      throw new Error('Cannot swap: invalid tiles');
    }
    // ... logic
  }
}
```

### Phaser-Specific Guidelines

```typescript
// Use object pooling for sprites
export class TilePool {
  get(textureKey: string): Phaser.GameObjects.Sprite | null { /* ... */ }
  release(tile: Phaser.GameObjects.Sprite): void { /* ... */ }
}

// Scene lifecycle
export class GameScene extends Phaser.Scene {
  preload(): void {
    // Load assets
    this.load.image('gem_red', 'assets/gems/gem_red.png');
  }

  create(): void {
    // Initialize game objects
    this.board = new Board(this);
    this.input.on('pointerdown', this.handleInput, this);
  }

  update(time: number, delta: number): void {
    // Update game state each frame
    this.stateMachine.update(delta);
  }
}
```

### React Component Guidelines

```typescript
// Use TypeScript with interfaces for props
interface LevelButtonProps {
  levelId: number;
  isUnlocked: boolean;
  stars: number;
  onSelect: (levelId: number) => void;
}

export const LevelButton: React.FC<LevelButtonProps> = ({
  levelId,
  isUnlocked,
  stars,
  onSelect
}) => {
  return (
    <button
      disabled={!isUnlocked}
      onClick={() => onSelect(levelId)}
    >
      <span>{levelId}</span>
      <Stars count={stars} />
    </button>
  );
};

// Use Zustand for state
import { create } from 'zustand';

interface SaveStore {
  unlockedLevels: number[];
  levelStars: Record<number, number>;
  unlockLevel: (levelId: number) => void;
}

export const useSaveStore = create<SaveStore>((set) => ({
  unlockedLevels: [1],
  levelStars: {},
  unlockLevel: (levelId) => set((state) => ({
    unlockedLevels: [...state.unlockedLevels, levelId]
  }))
}));
```

### Testing Guidelines

```typescript
// Unit test structure
describe('GameManager', () => {
  let mockScene: Phaser.Scene;
  let gameManager: GameManager;

  beforeEach(() => {
    mockScene = createMockScene();
    gameManager = GameManager.getInstance(mockScene);
  });

  afterEach(() => {
    GameManager.reset();
  });

  it('should start level correctly', () => {
    gameManager.startLevel(1);
    expect(gameManager.currentLevelId).toBe(1);
  });

  it('should calculate stars based on remaining moves', () => {
    // Arrange
    gameManager.scoreManager.setScore(1000);
    gameManager.setRemainingMoves(10);
    gameManager.setMaxMoves(20); // 50% remaining

    // Act
    const stars = gameManager.calculateStars();

    // Assert
    expect(stars).toBe(3); // 3 stars for >50% remaining
  });
});
```

### Performance Requirements

- **Target framerate**: 60 FPS
- **Object pooling**: Required for Tiles, Effects, Particles
- **Texture atlases**: Use texture atlases instead of individual images
- **Lazy loading**: Load level assets on demand
- **Cache invalidation**: Clear caches when switching levels

### Git Workflow

```bash
# Feature branch naming
feature/phase1-core-game-manager
feature/phase2-match3-engine
bugfix/fix-tile-swap-animation

# Commit message format
[type]: brief description

[type] options:
- feat: new feature
- fix: bug fix
- refactor: code refactoring
- docs: documentation changes
- test: adding/updating tests
- perf: performance improvements

Examples:
feat: implement match-3 core engine
fix: resolve tile swap animation timing issue
refactor: extract TileFactory from Board class
```

### Code Review Checklist

- [ ] TypeScript strict mode compliance
- [ ] No `any` or type assertions
- [ ] Follows naming conventions
- [ ] Uses appropriate design patterns
- [ ] Error handling for I/O operations
- [ ] Performance considerations (object pooling, caching)
- [ ] Tests added/updated
- [ ] Documentation comments for complex logic
- [ ] No console.log in production code

## Project-Specific Notes

- **Language**: TypeScript 5.x with strict mode enabled
- **Framework**: Phaser 3.80+ for game engine, React 18 for UI
- **Build Tool**: Vite 5.x
- **Styling**: Tailwind CSS 3.x for UI
- **State Management**: Zustand for React state
- **Storage**: localStorage/IndexedDB (client-side only)

## Architecture Principles

1. **Separation of Concerns**: Game logic (Phaser) separate from UI (React)
2. **Single Responsibility**: Each manager/class has one clear purpose
3. **Dependency Injection**: Pass dependencies rather than hardcoding
4. **Event-Driven**: Use EventManager for cross-module communication
5. **Modular Design**: Each feature in its own folder/module
6. **Testability**: Write code that's easy to unit test

## Common Tasks Patterns

### Adding a New Manager
```typescript
// 1. Create interface (if needed)
export interface IScoreManager {
  addScore(amount: number): void;
  getScore(): number;
  reset(): void;
}

// 2. Implement as singleton if global
export class ScoreManager implements IScoreManager {
  private static instance: ScoreManager;
  private score = 0;

  static getInstance(): ScoreManager { /* ... */ }

  addScore(amount: number): void {
    this.score += amount;
    EventManager.getInstance().emit(GameEvents.SCORE_UPDATED, { score: this.score });
  }

  // ... other methods
}

// 3. Register in GameManager
this.scoreManager = ScoreManager.getInstance();
```

### Adding a New Event
```typescript
// 1. Add to enum in src/core/EventTypes.ts
export enum GameEvents {
  // existing events...
  CUSTOM_EVENT = 'custom_event'
}

// 2. Emit where needed
EventManager.getInstance().emit(GameEvents.CUSTOM_EVENT, data);

// 3. Subscribe where needed
EventManager.getInstance().on(GameEvents.CUSTOM_EVENT, handler);
```

### Adding a New Level
```typescript
// Create JSON file in src/data/config/levels/level{N}.json
{
  "id": 1,
  "name": "First Steps",
  "difficulty": "EASY",
  "boardSize": { "rows": 8, "cols": 8 },
  "tileTypes": 5,
  "obstacles": [
    { "type": "ice", "row": 2, "col": 3, "hp": 1 }
  ],
  "goal": {
    "type": "score",
    "target": 1000
  },
  "maxMoves": 20
}
```

## Resources

- **Architecture**: See `tech-stack.md` for detailed design patterns
- **Game Design**: See `game-design-document.md` for game mechanics
- **Phaser Docs**: https://photonstorm.github.io/phaser3-docs/
- **React Docs**: https://react.dev/
- **Vite Docs**: https://vitejs.dev/

---
**Version**: 1.0
**Last Updated**: 2026-01-31
