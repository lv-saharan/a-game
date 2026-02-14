// DiagnoseFullGameFlow.test.ts - 全面诊断游戏流程问题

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

describe('全面诊断游戏流程', () => {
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

    // 启用连锁反应
    FallingState.disableCascadeDetection = false;
  });

  afterEach(() => {
    // 禁用测试模式
    GameStateMachine.testMode = false;
    FallingState.testMode = false;
  });

  it('详细追踪：第一次交换 → 消除 → 下落 → 第二次交换', () => {
    machine.start();

    console.log('\n========================================');
    console.log('步骤1：第一次交换');
    console.log('========================================');

    // 设置棋盘 - 确保有明确的匹配
    board.clear();
    const red1 = new Tile('red1', 0, 0, TileType.RED, 'gem_red');
    const red2 = new Tile('red2', 0, 1, TileType.RED, 'gem_red');
    const red3 = new Tile('red3', 0, 2, TileType.RED, 'gem_red');
    board.setTile(0, 0, red1);
    board.setTile(0, 1, red2);
    board.setTile(0, 2, red3);

    console.log('棋盘状态（第0行红红红）:');
    printBoardState(board);

    // 手动检查是否有匹配
    const matchesBefore = engine.findMatches();
    console.log(`\n第一次交换前的匹配数: ${matchesBefore.length}`);

    // 执行交换（交换相邻的两个红块）
    console.log('\n执行交换 (0,0) ↔ (0,1)...');
    eventManager.emit(GameEvents.TILE_SWAPPED, {
      tile1: { row: 0, col: 0 },
      tile2: { row: 0, col: 1 },
      isValid: true,
    });

    console.log(`交换后立即检查状态: ${machine.getCurrentStateType()}`);
    console.log('交换后棋盘:');
    printBoardState(board);

    // 发出交换动画完成
    console.log('\n发出 SWAP_ANIMATION_COMPLETE...');
    eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE);

    const state1 = machine.getCurrentStateType();
    console.log(`状态: ${state1}`);

    // 检查匹配
    const matchesAfterSwap = engine.findMatches();
    console.log(`交换后的匹配数: ${matchesAfterSwap.length}`);

    if (state1 === GameStateType.MATCHING) {
      console.log('✅ 正确进入 MatchingState');
    } else {
      console.log('❌ 没有进入 MatchingState');
      console.log('可能原因：findMatches 没有找到匹配');
      return;
    }

    console.log('\n========================================');
    console.log('步骤2：消除');
    console.log('========================================');

    console.log('消除前棋盘:');
    printBoardState(board);

    // 完成消除动画
    console.log('发出 ELIMINATE_ANIMATION_COMPLETE...');
    eventManager.emit(GameEvents.ELIMINATE_ANIMATION_COMPLETE);

    const state2 = machine.getCurrentStateType();
    console.log(`状态: ${state2}`);

    if (state2 === GameStateType.FALLING) {
      console.log('✅ 进入 FallingState');
    } else if (state2 === GameStateType.MATCHING) {
      console.log('ℹ️ 还在 MatchingState（可能有连锁）');
    } else {
      console.log(`❌ 意外状态: ${state2}`);
    }

    console.log('\n========================================');
    console.log('步骤3：下落和填充');
    console.log('========================================');

    // 完成下落动画
    console.log('发出下落动画完成事件...');
    eventManager.emit(GameEvents.FALL_ANIMATION_COMPLETE);
    eventManager.emit(GameEvents.TILE_CREATION_ANIMATION_COMPLETE);

    const state3 = machine.getCurrentStateType();
    console.log(`状态: ${state3}`);

    // 可能需要多次处理连锁
    let chainCount = 0;
    while (machine.getCurrentStateType() !== GameStateType.IDLE && chainCount < 5) {
      const currentState = machine.getCurrentStateType();
      console.log(`\n处理状态: ${currentState}`);

      if (currentState === GameStateType.MATCHING) {
        console.log('连锁消除中...');
        eventManager.emit(GameEvents.ELIMINATE_ANIMATION_COMPLETE);
        chainCount++;
      } else if (currentState === GameStateType.FALLING) {
        console.log('下落中...');
        eventManager.emit(GameEvents.FALL_ANIMATION_COMPLETE);
        eventManager.emit(GameEvents.TILE_CREATION_ANIMATION_COMPLETE);
      } else {
        break;
      }
    }

    console.log('\n第一次流程完成后的棋盘:');
    printBoardState(board);

    const finalState1 = machine.getCurrentStateType();
    console.log(`\n第一次流程最终状态: ${finalState1}`);

    if (finalState1 !== GameStateType.IDLE) {
      console.log('❌ 没有回到 IdleState，无法进行第二次交换');
      return;
    }

    console.log('✅ 回到 IdleState');

    console.log('\n========================================');
    console.log('步骤4：第二次交换（关键测试）');
    console.log('========================================');

    // 设置新的匹配场景
    board.clear();
    const blue1 = new Tile('blue1', 2, 0, TileType.BLUE, 'gem_blue');
    const blue2 = new Tile('blue2', 2, 1, TileType.BLUE, 'gem_blue');
    const blue3 = new Tile('blue3', 2, 2, TileType.BLUE, 'gem_blue');
    board.setTile(2, 0, blue1);
    board.setTile(2, 1, blue2);
    board.setTile(2, 2, blue3);

    console.log('设置新棋盘（第2行蓝蓝蓝）:');
    printBoardState(board);

    // 检查是否有匹配
    const matchesBefore2 = engine.findMatches();
    console.log(`第二次交换前的匹配数: ${matchesBefore2.length}`);

    // 执行第二次交换
    console.log('\n执行第二次交换 (2,0) ↔ (2,1)...');
    eventManager.emit(GameEvents.TILE_SWAPPED, {
      tile1: { row: 2, col: 0 },
      tile2: { row: 2, col: 1 },
      isValid: true,
    });

    console.log(`交换后立即检查状态: ${machine.getCurrentStateType()}`);
    console.log('交换后棋盘:');
    printBoardState(board);

    // 检查第二次交换是否被处理
    console.log('\n发出 SWAP_ANIMATION_COMPLETE...');
    eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE);

    const state4 = machine.getCurrentStateType();
    console.log(`第二次交换后状态: ${state4}`);

    // 检查匹配
    const matchesAfterSwap2 = engine.findMatches();
    console.log(`第二次交换后的匹配数: ${matchesAfterSwap2.length}`);

    if (matchesAfterSwap2.length === 0) {
      console.log('❌ 第二次交换后没有找到匹配！');
      console.log('可能原因：');
      console.log('  1. 棋盘设置不正确');
      console.log('  2. findMatches 没有正确工作');
      console.log('  3. 交换后棋子位置不正确');
    } else {
      console.log(`✅ 找到 ${matchesAfterSwap2.length} 个匹配`);
    }

    if (state4 === GameStateType.MATCHING) {
      console.log('✅ 第二次交换成功触发消除！');
    } else if (state4 === GameStateType.IDLE) {
      console.log('❌ 第二次交换没有触发 MatchingState，保持在 IdleState');
      console.log('可能原因：没有检测到匹配，交换被回滚');
    } else {
      console.log(`❌ 意外状态: ${state4}`);
    }

    expect(state4).toBe(GameStateType.MATCHING);
  });

  it('检查：TILE_SWAPPED 事件是否被正确处理', () => {
    machine.start();

    // 第一次流程
    board.clear();
    board.setTile(0, 0, new Tile('r1', 0, 0, TileType.RED, 'gem_red'));
    board.setTile(0, 1, new Tile('r2', 0, 1, TileType.RED, 'gem_red'));
    board.setTile(0, 2, new Tile('r3', 0, 2, TileType.RED, 'gem_red'));

    console.log('\n第一次交换:');
    eventManager.emit(GameEvents.TILE_SWAPPED, {
      tile1: { row: 0, col: 0 },
      tile2: { row: 0, col: 1 },
      isValid: true,
    });
    eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE);
    eventManager.emit(GameEvents.ELIMINATE_ANIMATION_COMPLETE);
    eventManager.emit(GameEvents.FALL_ANIMATION_COMPLETE);
    eventManager.emit(GameEvents.TILE_CREATION_ANIMATION_COMPLETE);
    eventManager.emit(GameEvents.GRAVITY_COMPLETE, { hasCascade: false });

    console.log(`第一次流程后状态: ${machine.getCurrentStateType()}`);
    expect(machine.getCurrentStateType()).toBe(GameStateType.IDLE);

    // 检查事件监听器是否仍然有效
    console.log('\n第二次交换:');
    board.clear();
    board.setTile(1, 0, new Tile('b1', 1, 0, TileType.BLUE, 'gem_blue'));
    board.setTile(1, 1, new Tile('b2', 1, 1, TileType.BLUE, 'gem_blue'));
    board.setTile(1, 2, new Tile('b3', 1, 2, TileType.BLUE, 'gem_blue'));

    // 记录 TILE_SWAPPED 事件是否被处理
    let tileSwappedReceived = false;
    const handler = () => {
      tileSwappedReceived = true;
    };
    eventManager.on(GameEvents.TILE_SWAPPED, handler);

    eventManager.emit(GameEvents.TILE_SWAPPED, {
      tile1: { row: 1, col: 0 },
      tile2: { row: 1, col: 1 },
      isValid: true,
    });

    eventManager.off(GameEvents.TILE_SWAPPED, handler);

    console.log(`TILE_SWAPPED 事件被接收: ${tileSwappedReceived}`);

    if (!tileSwappedReceived) {
      console.log('❌ TILE_SWAPPED 事件没有被处理！');
      console.log('可能原因：GameStateMachine 的事件监听器被移除了');
    }

    eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE);
    console.log(`第二次交换后状态: ${machine.getCurrentStateType()}`);
  });
});

function printBoardState(board: Board): void {
  for (let row = 0; row < 4; row++) {
    let line = `  [${row}] `;
    for (let col = 0; col < 4; col++) {
      const tile = board.getTile(row, col);
      if (tile) {
        line += `${tile.type[0].toUpperCase()} `;
      } else {
        line += '. ';
      }
    }
    console.log(line);
  }
}
