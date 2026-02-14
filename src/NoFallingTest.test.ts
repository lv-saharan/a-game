// NoFallingTest.test.ts - 验证禁用下落：只保留交换和消除

import { describe, it, expect, beforeEach } from 'vitest';
import { Board } from './core/Board';
import { Match3Engine } from './core/Match3Engine';
import { EventManager } from './core/utils/EventManager';
import { GameStateMachine } from './core/states/GameStateMachine';
import { FallingState } from './core/states/FallingState';
import { GameEvents } from './core/types/events';
import { GameStateType } from './core/states/IGameState';
import { Tile } from './core/Tile';
import { TileType } from './core/types/tile';

describe('禁用下落模式：只保留交换和消除', () => {
  let board: Board;
  let engine: Match3Engine;
  let eventManager: EventManager;
  let machine: GameStateMachine;

  beforeEach(() => {
    EventManager.reset();
    board = new Board(8, 8);
    engine = new Match3Engine(board);
    eventManager = EventManager.getInstance();
    machine = new GameStateMachine({
      engine,
      board,
      eventManager,
    });

    // 配置：禁用下落，禁用连锁反应
    GameStateMachine.disableFalling = true;
    FallingState.disableCascadeDetection = true;
  });

  it('流程：交换 → 消除 → 直接回到 IdleState（跳过下落）', () => {
    machine.start();
    console.log('\n========================================');
    console.log('禁用下落模式测试');
    console.log('========================================');
    console.log('配置：disableFalling =', GameStateMachine.disableFalling);
    console.log('配置：disableCascadeDetection =', FallingState.disableCascadeDetection);

    // 设置匹配场景
    board.clear();
    board.setTile(0, 0, new Tile('t1', 0, 0, TileType.RED, 'gem_red'));
    board.setTile(0, 1, new Tile('t2', 0, 1, TileType.RED, 'gem_red'));
    board.setTile(0, 2, new Tile('t3', 0, 2, TileType.RED, 'gem_red'));

    console.log('\n初始棋盘（第0行：红红红）:');
    logBoard(board);

    // 步骤1：交换
    console.log('\n--- Step 1: TILE_SWAPPED ---');
    eventManager.emit(GameEvents.TILE_SWAPPED, {
      tile1: { row: 0, col: 0 },
      tile2: { row: 0, col: 1 },
      isValid: true,
    });
    console.log('状态:', machine.getCurrentStateType());
    expect(machine.getCurrentStateType()).toBe(GameStateType.IDLE);

    // 步骤2：交换动画完成
    console.log('\n--- Step 2: SWAP_ANIMATION_COMPLETE ---');
    eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE);
    console.log('状态:', machine.getCurrentStateType());
    expect(machine.getCurrentStateType()).toBe(GameStateType.MATCHING);

    // 验证消除已执行
    console.log('消除后棋盘:');
    logBoard(board);
    expect(board.getTile(0, 0)).toBeNull();
    expect(board.getTile(0, 1)).toBeNull();
    expect(board.getTile(0, 2)).toBeNull();
    console.log('✅ 消除已执行，棋子被移除');

    // 步骤3：消除动画完成
    console.log('\n--- Step 3: ELIMINATE_ANIMATION_COMPLETE ---');
    eventManager.emit(GameEvents.ELIMINATE_ANIMATION_COMPLETE);
    console.log('状态:', machine.getCurrentStateType());

    // 关键验证：禁用下落时，应该直接回到 IdleState
    expect(machine.getCurrentStateType()).toBe(GameStateType.IDLE);
    console.log('✅ 禁用下落生效：消除后直接回到 IdleState');

    // 验证没有进入 FallingState
    console.log('\n========================================');
    console.log('验证：未进入 FallingState');
    console.log('========================================');
    console.log('✅ 流程：交换 → 消除 → IdleState（无下落）');
  });

  it('连续交换测试：第一次消除后立即进行第二次交换', () => {
    machine.start();

    // 第一次交换和消除
    console.log('\n--- 第一次交换 ---');
    board.clear();
    board.setTile(0, 0, new Tile('t1', 0, 0, TileType.RED, 'gem_red'));
    board.setTile(0, 1, new Tile('t2', 0, 1, TileType.RED, 'gem_red'));
    board.setTile(0, 2, new Tile('t3', 0, 2, TileType.RED, 'gem_red'));

    eventManager.emit(GameEvents.TILE_SWAPPED, {
      tile1: { row: 0, col: 0 },
      tile2: { row: 0, col: 1 },
      isValid: true,
    });
    eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE);
    eventManager.emit(GameEvents.ELIMINATE_ANIMATION_COMPLETE);

    expect(machine.getCurrentStateType()).toBe(GameStateType.IDLE);
    console.log('✅ 第一次消除完成，状态:', machine.getCurrentStateType());

    // 第二次交换
    console.log('\n--- 第二次交换 ---');
    board.clear();
    board.setTile(2, 0, new Tile('new1', 2, 0, TileType.BLUE, 'gem_blue'));
    board.setTile(2, 1, new Tile('new2', 2, 1, TileType.BLUE, 'gem_blue'));
    board.setTile(2, 2, new Tile('new3', 2, 2, TileType.BLUE, 'gem_blue'));

    eventManager.emit(GameEvents.TILE_SWAPPED, {
      tile1: { row: 2, col: 0 },
      tile2: { row: 2, col: 1 },
      isValid: true,
    });
    eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE);

    // 验证进入 MatchingState（第二次消除）
    expect(machine.getCurrentStateType()).toBe(GameStateType.MATCHING);
    console.log('✅ 第二次交换成功触发消除');

    // 完成第二次消除
    eventManager.emit(GameEvents.ELIMINATE_ANIMATION_COMPLETE);
    expect(machine.getCurrentStateType()).toBe(GameStateType.IDLE);
    console.log('✅ 第二次消除完成，回到 IdleState');

    console.log('\n========================================');
    console.log('连续交换测试通过');
    console.log('流程：交换→消除→IdleState→交换→消除→IdleState');
    console.log('========================================');
  });

  it('消除功能验证：匹配检测和消除执行正确', () => {
    machine.start();

    // 测试水平匹配
    board.clear();
    board.setTile(3, 0, new Tile('h1', 3, 0, TileType.GREEN, 'gem_green'));
    board.setTile(3, 1, new Tile('h2', 3, 1, TileType.GREEN, 'gem_green'));
    board.setTile(3, 2, new Tile('h3', 3, 2, TileType.GREEN, 'gem_green'));

    console.log('水平匹配测试:');
    logBoard(board);

    eventManager.emit(GameEvents.TILE_SWAPPED, {
      tile1: { row: 3, col: 0 },
      tile2: { row: 3, col: 1 },
      isValid: true,
    });
    eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE);

    // 验证匹配被检测
    expect(machine.getCurrentStateType()).toBe(GameStateType.MATCHING);
    console.log('✅ 水平匹配检测成功');

    // 验证消除执行
    expect(board.getTile(3, 0)).toBeNull();
    expect(board.getTile(3, 1)).toBeNull();
    expect(board.getTile(3, 2)).toBeNull();
    console.log('✅ 水平消除执行成功');

    // 完成流程
    eventManager.emit(GameEvents.ELIMINATE_ANIMATION_COMPLETE);
    expect(machine.getCurrentStateType()).toBe(GameStateType.IDLE);

    // 测试垂直匹配
    console.log('\n垂直匹配测试:');
    board.clear();
    board.setTile(0, 5, new Tile('v1', 0, 5, TileType.YELLOW, 'gem_yellow'));
    board.setTile(1, 5, new Tile('v2', 1, 5, TileType.YELLOW, 'gem_yellow'));
    board.setTile(2, 5, new Tile('v3', 2, 5, TileType.YELLOW, 'gem_yellow'));
    logBoard(board);

    eventManager.emit(GameEvents.TILE_SWAPPED, {
      tile1: { row: 0, col: 5 },
      tile2: { row: 1, col: 5 },
      isValid: true,
    });
    eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE);

    expect(machine.getCurrentStateType()).toBe(GameStateType.MATCHING);
    expect(board.getTile(0, 5)).toBeNull();
    expect(board.getTile(1, 5)).toBeNull();
    expect(board.getTile(2, 5)).toBeNull();
    console.log('✅ 垂直匹配检测和消除成功');
  });

  it('无匹配场景：交换后无匹配，交换回来保持在 IdleState', () => {
    machine.start();

    board.clear();
    board.setTile(0, 0, new Tile('t1', 0, 0, TileType.RED, 'gem_red'));
    board.setTile(0, 1, new Tile('t2', 0, 1, TileType.BLUE, 'gem_blue'));
    board.setTile(0, 2, new Tile('t3', 0, 2, TileType.GREEN, 'gem_green'));

    const tile1 = board.getTile(0, 0);
    const tile2 = board.getTile(0, 1);

    console.log('无匹配场景测试:');
    logBoard(board);

    eventManager.emit(GameEvents.TILE_SWAPPED, {
      tile1: { row: 0, col: 0 },
      tile2: { row: 0, col: 1 },
      isValid: true,
    });
    eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE);

    // 无匹配，应该交换回来并保持在 IdleState
    expect(machine.getCurrentStateType()).toBe(GameStateType.IDLE);
    expect(board.getTile(0, 0)).toBe(tile1);
    expect(board.getTile(0, 1)).toBe(tile2);
    console.log('✅ 无匹配时正确交换回来');
  });
});

function logBoard(board: Board): void {
  const size = board.getSize();
  for (let row = 0; row < 4; row++) {
    let rowStr = `  [${row}] `;
    for (let col = 0; col < size.cols; col++) {
      const tile = board.getTile(row, col);
      rowStr += tile ? `${tile.type[0].toUpperCase()} ` : '. ';
    }
    console.log(rowStr);
  }
}
