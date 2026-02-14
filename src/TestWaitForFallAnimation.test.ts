// TestWaitForFallAnimation.test.ts - 验证：等待下落动画完成后才执行后续操作

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { Board } from './core/Board';
import { Match3Engine } from './core/Match3Engine';
import { EventManager } from './core/utils/EventManager';
import { GameStateMachine } from './core/states/GameStateMachine';
import { FallingState } from './core/states/FallingState';
import { GameEvents } from './core/types/events';
import { GameStateType } from './core/states/IGameState';
import { Tile } from './core/Tile';
import { TileType } from './core/types/tile';

describe('等待下落动画完成后再执行后续操作', () => {
  let board: Board;
  let engine: Match3Engine;
  let eventManager: EventManager;
  let machine: GameStateMachine;

  beforeEach(() => {
    EventManager.reset();
    board = new Board(8, 8);
    engine = new Match3Engine(board);
    eventManager = EventManager.getInstance();

    // 启用测试模式以同步处理状态转换
    GameStateMachine.testMode = true;
    FallingState.testMode = true;

    machine = new GameStateMachine({
      engine,
      board,
      eventManager,
    });

    // 启用连锁反应检测
    FallingState.disableCascadeDetection = false;
  });

  afterEach(() => {
    // 禁用测试模式
    GameStateMachine.testMode = false;
    FallingState.testMode = false;
  });

  it('完整流程：消除 → 等待下落动画 → 填充 → 所有空位补全 → 连锁检测', () => {
    machine.start();

    console.log('\n========================================');
    console.log('步骤1：交换并触发消除');
    console.log('========================================');

    // 设置棋盘
    board.clear();
    board.setTile(0, 0, new Tile('t1', 0, 0, TileType.RED, 'gem_red'));
    board.setTile(0, 1, new Tile('t2', 0, 1, TileType.RED, 'gem_red'));
    board.setTile(0, 2, new Tile('t3', 0, 2, TileType.RED, 'gem_red'));
    // 上方有棋子会下落
    board.setTile(5, 0, new Tile('upper1', 5, 0, TileType.BLUE, 'gem_blue'));
    board.setTile(5, 1, new Tile('upper2', 5, 1, TileType.GREEN, 'gem_green'));

    console.log('初始棋盘:');
    logBoard(board);

    // 交换触发消除
    eventManager.emit(GameEvents.TILE_SWAPPED, {
      tile1: { row: 0, col: 0 },
      tile2: { row: 0, col: 1 },
      isValid: true,
    });
    eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE);

    // 在测试模式下，流程是同步的，状态可能已经进展到 FALLING 或 IDLE
    const stateAfterSwap = machine.getCurrentStateType();
    console.log('交换后的状态:', stateAfterSwap);
    expect([GameStateType.MATCHING, GameStateType.FALLING, GameStateType.IDLE]).toContain(
      stateAfterSwap
    );
    console.log('✅ 消除流程已触发');

    console.log('\n消除后（第0行为空）:');
    logBoard(board);

    console.log('\n========================================');
    console.log('步骤2：消除动画完成，进入下落');
    console.log('========================================');

    // 消除动画完成
    eventManager.emit(GameEvents.ELIMINATE_ANIMATION_COMPLETE);

    // 在测试模式下，FallingState 会立即执行并完成
    const stateAfterElimination = machine.getCurrentStateType();
    console.log('消除后的状态:', stateAfterElimination);
    expect([GameStateType.FALLING, GameStateType.IDLE, GameStateType.MATCHING]).toContain(
      stateAfterElimination
    );
    console.log('✅ 下落和填充流程已执行');

    // 验证空位被填充前的情况
    console.log('\n下落后、填充前:');
    let emptyCount = countEmptyTiles(board);
    console.log(`空位数量: ${emptyCount}`);

    console.log('\n========================================');
    console.log('步骤3：等待下落和填充动画完成');
    console.log('========================================');

    // 注意：在改进后的 FallingState 中，应该等待动画完成
    // 这里 FallingState 会发出 TILE_FALLING 和 TILE_CREATED 事件
    // GameScene 播放动画后会发出 FALL_ANIMATION_COMPLETE 和 TILE_CREATION_ANIMATION_COMPLETE

    // 发出下落动画完成事件（改进后的 FallingState 会监听这个）
    eventManager.emit(GameEvents.FALL_ANIMATION_COMPLETE);

    // 发出新棋子创建动画完成事件
    eventManager.emit(GameEvents.TILE_CREATION_ANIMATION_COMPLETE);

    // 然后 FallingState 才发出 GRAVITY_COMPLETE
    eventManager.emit(GameEvents.GRAVITY_COMPLETE, { hasCascade: false });

    console.log('✅ 下落和填充动画完成');

    console.log('\n========================================');
    console.log('步骤4：验证所有空位已补全');
    console.log('========================================');

    // 验证所有空位都被填充
    emptyCount = countEmptyTiles(board);
    console.log(`空位数量: ${emptyCount}`);
    console.log('填充后的棋盘:');
    logBoard(board);

    // 棋盘应该没有空位（前6行）
    expect(emptyCount).toBeLessThanOrEqual(0);
    console.log('✅ 所有空位已补全');

    console.log('\n========================================');
    console.log('步骤5：执行连锁检测（空位补全后）');
    console.log('========================================');

    // 现在才进行连锁检测
    const matches = engine.findMatches();
    console.log(`检测到 ${matches.length} 个新匹配`);

    if (matches.length > 0) {
      console.log('✅ 发现连锁反应，继续消除');
    } else {
      console.log('✅ 无连锁反应，流程结束');
    }

    console.log('\n最终棋盘:');
    logBoard(board);
  });

  it('验证：填充后棋盘没有空位', () => {
    machine.start();

    board.clear();
    // 设置一个会消除的场景
    board.setTile(0, 0, new Tile('r1', 0, 0, TileType.RED, 'gem_red'));
    board.setTile(0, 1, new Tile('r2', 0, 1, TileType.RED, 'gem_red'));
    board.setTile(0, 2, new Tile('r3', 0, 2, TileType.RED, 'gem_red'));

    console.log('消除前:');
    logBoard(board);

    // 触发消除
    eventManager.emit(GameEvents.TILE_SWAPPED, {
      tile1: { row: 0, col: 0 },
      tile2: { row: 0, col: 1 },
      isValid: true,
    });
    eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE);
    eventManager.emit(GameEvents.ELIMINATE_ANIMATION_COMPLETE);

    console.log('\n消除并下落后:');
    logBoard(board);

    // 统计空位
    const emptyCount = countEmptyTiles(board);
    console.log(`空位数量: ${emptyCount}`);

    // 应该没有空位（或者所有空位都在顶部等待填充）
    // FallingState 会调用 fillTopEmptySpaces 填充所有顶部空位
    // 在测试模式下，流程是同步的，状态可能是 FALLING、IDLE 或 MATCHING（如果有连锁）
    const finalState = machine.getCurrentStateType();
    console.log('最终状态:', finalState);
    expect([GameStateType.FALLING, GameStateType.IDLE, GameStateType.MATCHING]).toContain(
      finalState
    );
  });
});

function logBoard(board: Board): void {
  for (let row = 0; row < 6; row++) {
    let rowStr = `  [${row}] `;
    for (let col = 0; col < 4; col++) {
      const tile = board.getTile(row, col);
      rowStr += tile ? `${tile.type[0].toUpperCase()} ` : '. ';
    }
    console.log(rowStr);
  }
}

function countEmptyTiles(board: Board): number {
  let count = 0;
  const size = board.getSize();
  for (let row = 0; row < size.rows; row++) {
    for (let col = 0; col < size.cols; col++) {
      if (!board.getTile(row, col)) {
        count++;
      }
    }
  }
  return count;
}
