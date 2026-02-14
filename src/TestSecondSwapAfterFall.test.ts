// TestSecondSwapAfterFall.test.ts - 验证：下落后再次交换是否能触发消除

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

describe('下落后再次交换是否能触发消除', () => {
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

    // 禁用连锁反应，这样 FallingState 后会回到 IdleState
    // 用户可以在 IdleState 再次交换
    FallingState.disableCascadeDetection = true;
  });

  it('关键测试：第一次消除下落填充后，第二次交换应该能触发消除', () => {
    machine.start();

    console.log('\n========================================');
    console.log('步骤1：第一次交换和消除');
    console.log('========================================');

    // 设置第一次匹配
    board.clear();
    board.setTile(0, 0, new Tile('r1', 0, 0, TileType.RED, 'gem_red'));
    board.setTile(0, 1, new Tile('r2', 0, 1, TileType.RED, 'gem_red'));
    board.setTile(0, 2, new Tile('r3', 0, 2, TileType.RED, 'gem_red'));

    console.log('初始棋盘（第0行红红红）:');
    logBoard(board);

    // 第一次交换
    eventManager.emit(GameEvents.TILE_SWAPPED, {
      tile1: { row: 0, col: 0 },
      tile2: { row: 0, col: 1 },
      isValid: true,
    });
    eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE);

    expect(machine.getCurrentStateType()).toBe(GameStateType.MATCHING);
    console.log('✅ 第一次交换触发 MatchingState');

    // 消除动画完成
    eventManager.emit(GameEvents.ELIMINATE_ANIMATION_COMPLETE);

    // 进入 FallingState
    expect(machine.getCurrentStateType()).toBe(GameStateType.FALLING);
    console.log('✅ 进入 FallingState');

    // 下落动画完成
    eventManager.emit(GameEvents.FALL_ANIMATION_COMPLETE);
    eventManager.emit(GameEvents.TILE_CREATION_ANIMATION_COMPLETE);

    // 连锁检测
    eventManager.emit(GameEvents.GRAVITY_COMPLETE, { hasCascade: false });

    // 应该回到 IdleState
    expect(machine.getCurrentStateType()).toBe(GameStateType.IDLE);
    console.log('✅ 第一次流程完成，回到 IdleState');

    console.log('\n========================================');
    console.log('步骤2：第二次交换（关键测试）');
    console.log('========================================');

    // 关键：手动设置一个匹配场景
    board.clear();
    board.setTile(2, 0, new Tile('b1', 2, 0, TileType.BLUE, 'gem_blue'));
    board.setTile(2, 1, new Tile('b2', 2, 1, TileType.BLUE, 'gem_blue'));
    board.setTile(2, 2, new Tile('b3', 2, 2, TileType.BLUE, 'gem_blue'));

    console.log('设置新棋盘（第2行蓝蓝蓝）:');
    logBoard(board);
    console.log(`当前状态: ${machine.getCurrentStateType()}`);

    // 第二次交换
    console.log('\n发出第二次 TILE_SWAPPED...');
    eventManager.emit(GameEvents.TILE_SWAPPED, {
      tile1: { row: 2, col: 0 },
      tile2: { row: 2, col: 1 },
      isValid: true,
    });

    console.log('等待 SWAP_ANIMATION_COMPLETE...');
    eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE);

    // 关键验证：应该再次进入 MatchingState
    const finalState = machine.getCurrentStateType();
    console.log(`\n第二次交换后的状态: ${finalState}`);
    console.log(`期望: ${GameStateType.MATCHING}`);

    if (finalState === GameStateType.MATCHING) {
      console.log('✅ 第二次交换成功触发消除！');
    } else {
      console.log('❌ 第二次交换没有触发消除');
      console.log('这可能是因为：');
      console.log('  1. 交换后没有形成匹配');
      console.log('  2. findMatches 没有检测到匹配');
      console.log('  3. 状态机没有正确处理第二次交换');
    }

    expect(finalState).toBe(GameStateType.MATCHING);
  });

  it('调试：检查 FallingState 之后的状态转换', () => {
    machine.start();

    // 第一次消除流程
    board.clear();
    board.setTile(0, 0, new Tile('r1', 0, 0, TileType.RED, 'gem_red'));
    board.setTile(0, 1, new Tile('r2', 0, 1, TileType.RED, 'gem_red'));
    board.setTile(0, 2, new Tile('r3', 0, 2, TileType.RED, 'gem_red'));

    console.log('\n第一次交换...');
    eventManager.emit(GameEvents.TILE_SWAPPED, {
      tile1: { row: 0, col: 0 },
      tile2: { row: 0, col: 1 },
      isValid: true,
    });
    eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE);
    console.log(`状态: ${machine.getCurrentStateType()}`);

    eventManager.emit(GameEvents.ELIMINATE_ANIMATION_COMPLETE);
    console.log(`状态: ${machine.getCurrentStateType()}`);

    eventManager.emit(GameEvents.FALL_ANIMATION_COMPLETE);
    eventManager.emit(GameEvents.TILE_CREATION_ANIMATION_COMPLETE);
    eventManager.emit(GameEvents.GRAVITY_COMPLETE, { hasCascade: false });
    console.log(`状态: ${machine.getCurrentStateType()}`);

    // 验证在 IdleState
    expect(machine.getCurrentStateType()).toBe(GameStateType.IDLE);

    // 现在进行第二次交换
    console.log('\n第二次交换...');
    board.clear();
    board.setTile(3, 0, new Tile('g1', 3, 0, TileType.GREEN, 'gem_green'));
    board.setTile(3, 1, new Tile('g2', 3, 1, TileType.GREEN, 'gem_green'));
    board.setTile(3, 2, new Tile('g3', 3, 2, TileType.GREEN, 'gem_green'));

    console.log('设置棋盘:');
    logBoard(board);

    // 发出交换事件
    eventManager.emit(GameEvents.TILE_SWAPPED, {
      tile1: { row: 3, col: 0 },
      tile2: { row: 3, col: 1 },
      isValid: true,
    });

    // 检查 TILE_SWAPPED 是否被处理
    console.log(`TILE_SWAPPED 发出后状态: ${machine.getCurrentStateType()}`);

    eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE);
    console.log(`SWAP_ANIMATION_COMPLETE 后状态: ${machine.getCurrentStateType()}`);

    // 验证第二次交换能触发消除
    expect(machine.getCurrentStateType()).toBe(GameStateType.MATCHING);
    console.log('✅ 第二次交换成功！');
  });

  it('检查：FallingState 是否正确回到 IdleState', () => {
    machine.start();

    // 执行完整流程
    board.clear();
    board.setTile(0, 0, new Tile('r1', 0, 0, TileType.RED, 'gem_red'));
    board.setTile(0, 1, new Tile('r2', 0, 1, TileType.RED, 'gem_red'));
    board.setTile(0, 2, new Tile('r3', 0, 2, TileType.RED, 'gem_red'));

    const states: string[] = [];

    // 记录每个步骤的状态
    states.push(`start: ${machine.getCurrentStateType()}`);

    eventManager.emit(GameEvents.TILE_SWAPPED, {
      tile1: { row: 0, col: 0 },
      tile2: { row: 0, col: 1 },
      isValid: true,
    });
    states.push(`after_swap: ${machine.getCurrentStateType()}`);

    eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE);
    states.push(`after_swap_anim: ${machine.getCurrentStateType()}`);

    eventManager.emit(GameEvents.ELIMINATE_ANIMATION_COMPLETE);
    states.push(`after_eliminate: ${machine.getCurrentStateType()}`);

    eventManager.emit(GameEvents.FALL_ANIMATION_COMPLETE);
    eventManager.emit(GameEvents.TILE_CREATION_ANIMATION_COMPLETE);
    states.push(`after_fall: ${machine.getCurrentStateType()}`);

    eventManager.emit(GameEvents.GRAVITY_COMPLETE, { hasCascade: false });
    states.push(`after_gravity: ${machine.getCurrentStateType()}`);

    console.log('\n状态转换日志:');
    states.forEach((s) => console.log(`  ${s}`));

    // 验证最终回到 IdleState
    expect(machine.getCurrentStateType()).toBe(GameStateType.IDLE);
    console.log('✅ 正确回到 IdleState');
  });
});

function logBoard(board: Board): void {
  for (let row = 0; row < 4; row++) {
    let rowStr = `  [${row}] `;
    for (let col = 0; col < 4; col++) {
      const tile = board.getTile(row, col);
      rowStr += tile ? `${tile.type[0].toUpperCase()} ` : '. ';
    }
    console.log(rowStr);
  }
}
