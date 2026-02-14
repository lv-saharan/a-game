// DebugSecondSwap.test.ts - 诊断第二次交换问题

import { describe, it, expect, beforeEach } from 'vitest';
import { Board } from './core/Board';
import { Match3Engine } from './core/Match3Engine';
import { EventManager } from './core/utils/EventManager';
import { GameStateMachine } from './core/states/GameStateMachine';
import { GameEvents } from './core/types/events';
import { GameStateType } from './core/states/IGameState';
import { Tile } from './core/Tile';
import { TileType } from './core/types/tile';
import { FallingState } from './core/states/FallingState';

describe('诊断：第二次交换问题', () => {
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

    // 禁用连锁反应
    FallingState.disableCascadeDetection = true;
    // 正常流程（不禁用下落）
    GameStateMachine.disableFalling = false;
  });

  it('详细日志：第一次消除后再次交换', () => {
    machine.start();
    console.log('\n========================================');
    console.log('第一步：第一次交换和消除');
    console.log('========================================');

    // 设置棋盘
    board.clear();
    board.setTile(0, 0, new Tile('t1', 0, 0, TileType.RED, 'gem_red'));
    board.setTile(0, 1, new Tile('t2', 0, 1, TileType.RED, 'gem_red'));
    board.setTile(0, 2, new Tile('t3', 0, 2, TileType.RED, 'gem_red'));

    console.log('初始棋盘：');
    logBoard(board);
    console.log('当前状态:', machine.getCurrentStateType());

    // 第一次交换
    console.log('\n--- 发出 TILE_SWAPPED ---');
    eventManager.emit(GameEvents.TILE_SWAPPED, {
      tile1: { row: 0, col: 0 },
      tile2: { row: 0, col: 1 },
      isValid: true,
    });
    console.log('当前状态:', machine.getCurrentStateType());

    // 交换动画完成
    console.log('\n--- 发出 SWAP_ANIMATION_COMPLETE ---');
    eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE);
    console.log('当前状态:', machine.getCurrentStateType());

    // 消除动画完成
    console.log('\n--- 发出 ELIMINATE_ANIMATION_COMPLETE ---');
    eventManager.emit(GameEvents.ELIMINATE_ANIMATION_COMPLETE);
    console.log('当前状态:', machine.getCurrentStateType());

    // 下落完成
    console.log('\n--- 发出 GRAVITY_COMPLETE ---');
    eventManager.emit(GameEvents.GRAVITY_COMPLETE, { hasCascade: false });
    console.log('当前状态:', machine.getCurrentStateType());

    // 验证在 IDLE
    expect(machine.getCurrentStateType()).toBe(GameStateType.IDLE);
    console.log('\n✅ 第一次流程完成，确认在 IdleState');

    console.log('\n========================================');
    console.log('第二步：准备第二次交换');
    console.log('========================================');

    // 设置新的匹配场景
    board.clear();
    board.setTile(2, 0, new Tile('new1', 2, 0, TileType.BLUE, 'gem_blue'));
    board.setTile(2, 1, new Tile('new2', 2, 1, TileType.BLUE, 'gem_blue'));
    board.setTile(2, 2, new Tile('new3', 2, 2, TileType.BLUE, 'gem_blue'));

    console.log('新棋盘（第二行有3连蓝）:');
    logBoard(board);
    console.log('当前状态:', machine.getCurrentStateType());
    console.log('输入是否启用:', machine.isInputEnabled());

    // 第二次交换
    console.log('\n--- 发出第二次 TILE_SWAPPED ---');
    eventManager.emit(GameEvents.TILE_SWAPPED, {
      tile1: { row: 2, col: 0 },
      tile2: { row: 2, col: 1 },
      isValid: true,
    });
    console.log('第二次交换发出后的状态:', machine.getCurrentStateType());

    // 交换动画完成
    console.log('\n--- 发出第二次 SWAP_ANIMATION_COMPLETE ---');
    eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE);
    console.log('第二次交换动画完成后的状态:', machine.getCurrentStateType());

    // 关键验证：应该进入 MatchingState
    console.log('\n========================================');
    console.log('验证：第二次交换是否产生消除');
    console.log('========================================');
    console.log('期望状态: matching');
    console.log('实际状态:', machine.getCurrentStateType());

    expect(machine.getCurrentStateType()).toBe(GameStateType.MATCHING);
    console.log('✅ 第二次交换成功产生新的消除！');
  });

  it('验证 TILE_SWAPPED 被正确处理', () => {
    machine.start();

    // 第一次流程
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
    eventManager.emit(GameEvents.GRAVITY_COMPLETE, { hasCascade: false });

    expect(machine.getCurrentStateType()).toBe(GameStateType.IDLE);
    console.log('✅ 完成第一次流程，状态:', machine.getCurrentStateType());

    // 第二次交换
    board.clear();
    board.setTile(3, 0, new Tile('new1', 3, 0, TileType.GREEN, 'gem_green'));
    board.setTile(3, 1, new Tile('new2', 3, 1, TileType.GREEN, 'gem_green'));
    board.setTile(3, 2, new Tile('new3', 3, 2, TileType.GREEN, 'gem_green'));

    // 记录 TILE_SWAPPED 是否被处理
    let tileSwappedProcessed = false;
    const originalLog = console.log;
    console.log = (...args: any[]) => {
      const message = args.join(' ');
      if (message.includes('TILE_SWAPPED received')) {
        tileSwappedProcessed = true;
        console.log('✓ TILE_SWAPPED 事件被接收');
      }
      originalLog(...args);
    };

    eventManager.emit(GameEvents.TILE_SWAPPED, {
      tile1: { row: 3, col: 0 },
      tile2: { row: 3, col: 1 },
      isValid: true,
    });

    console.log = originalLog;

    expect(tileSwappedProcessed).toBe(true);
    expect(machine.getCurrentStateType()).toBe(GameStateType.IDLE);

    // 发出动画完成
    eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE);

    // 应该进入 MatchingState
    expect(machine.getCurrentStateType()).toBe(GameStateType.MATCHING);
    console.log('✅ 第二次交换正确触发 MatchingState');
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
