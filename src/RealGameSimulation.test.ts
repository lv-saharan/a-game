// RealGameSimulation.test.ts - 模拟真实游戏流程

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

describe('真实游戏流程模拟', () => {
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

    // 启用连锁反应
    FallingState.disableCascadeDetection = false;
  });

  function processUntilIdle() {
    // 自动处理所有状态直到 Idle
    let steps = 0;
    const maxSteps = 20;

    while (machine.getCurrentStateType() !== GameStateType.IDLE && steps < maxSteps) {
      const state = machine.getCurrentStateType();

      if (state === GameStateType.MATCHING) {
        eventManager.emit(GameEvents.ELIMINATE_ANIMATION_COMPLETE);
      } else if (state === GameStateType.FALLING) {
        eventManager.emit(GameEvents.FALL_ANIMATION_COMPLETE);
        eventManager.emit(GameEvents.TILE_CREATION_ANIMATION_COMPLETE);
      }

      steps++;
    }

    return steps;
  }

  it('完整游戏流程：多次交换', () => {
    machine.start();

    console.log('\n========== 第1次交换 ==========');
    board.clear();
    board.setTile(0, 0, new Tile('r1', 0, 0, TileType.RED, 'gem_red'));
    board.setTile(0, 1, new Tile('r2', 0, 1, TileType.RED, 'gem_red'));
    board.setTile(0, 2, new Tile('r3', 0, 2, TileType.RED, 'gem_red'));

    console.log('棋盘:');
    logBoard(board);

    eventManager.emit(GameEvents.TILE_SWAPPED, {
      tile1: { row: 0, col: 0 },
      tile2: { row: 0, col: 1 },
      isValid: true,
    });
    eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE);

    const steps1 = processUntilIdle();
    console.log(`处理了 ${steps1} 步`);
    console.log(`最终状态: ${machine.getCurrentStateType()}`);
    console.log('棋盘:');
    logBoard(board);

    expect(machine.getCurrentStateType()).toBe(GameStateType.IDLE);
    console.log('✅ 第1次交换完成');

    console.log('\n========== 第2次交换 ==========');
    board.clear();
    board.setTile(2, 0, new Tile('b1', 2, 0, TileType.BLUE, 'gem_blue'));
    board.setTile(2, 1, new Tile('b2', 2, 1, TileType.BLUE, 'gem_blue'));
    board.setTile(2, 2, new Tile('b3', 2, 2, TileType.BLUE, 'gem_blue'));

    console.log('棋盘:');
    logBoard(board);

    // 关键：在第二次交换前检查状态
    console.log(`交换前状态: ${machine.getCurrentStateType()}`);

    eventManager.emit(GameEvents.TILE_SWAPPED, {
      tile1: { row: 2, col: 0 },
      tile2: { row: 2, col: 1 },
      isValid: true,
    });

    console.log(`发出 TILE_SWAPPED 后状态: ${machine.getCurrentStateType()}`);

    eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE);

    console.log(`发出 SWAP_ANIMATION_COMPLETE 后状态: ${machine.getCurrentStateType()}`);

    const steps2 = processUntilIdle();
    console.log(`处理了 ${steps2} 步`);
    console.log(`最终状态: ${machine.getCurrentStateType()}`);
    console.log('棋盘:');
    logBoard(board);

    expect(machine.getCurrentStateType()).toBe(GameStateType.IDLE);
    console.log('✅ 第2次交换完成');

    console.log('\n========== 第3次交换 ==========');
    board.clear();
    board.setTile(4, 0, new Tile('g1', 4, 0, TileType.GREEN, 'gem_green'));
    board.setTile(4, 1, new Tile('g2', 4, 1, TileType.GREEN, 'gem_green'));
    board.setTile(4, 2, new Tile('g3', 4, 2, TileType.GREEN, 'gem_green'));

    console.log('棋盘:');
    logBoard(board);

    eventManager.emit(GameEvents.TILE_SWAPPED, {
      tile1: { row: 4, col: 0 },
      tile2: { row: 4, col: 1 },
      isValid: true,
    });
    eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE);

    const steps3 = processUntilIdle();
    console.log(`处理了 ${steps3} 步`);
    console.log(`最终状态: ${machine.getCurrentStateType()}`);

    expect(machine.getCurrentStateType()).toBe(GameStateType.IDLE);
    console.log('✅ 第3次交换完成');

    console.log('\n✅ 所有交换都成功完成！');
  });

  it('关键测试：第二次交换是否触发消除', () => {
    machine.start();

    // 第一次交换
    console.log('\n第一次交换...');
    board.clear();
    board.setTile(0, 0, new Tile('r1', 0, 0, TileType.RED, 'gem_red'));
    board.setTile(0, 1, new Tile('r2', 0, 1, TileType.RED, 'gem_red'));
    board.setTile(0, 2, new Tile('r3', 0, 2, TileType.RED, 'gem_red'));

    eventManager.emit(GameEvents.TILE_SWAPPED, {
      tile1: { row: 0, col: 0 },
      tile2: { row: 0, col: 1 },
      isValid: true,
    });
    eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE);
    processUntilIdle();

    console.log(`第一次交换后状态: ${machine.getCurrentStateType()}`);
    expect(machine.getCurrentStateType()).toBe(GameStateType.IDLE);

    // 第二次交换 - 关键测试
    console.log('\n第二次交换（关键测试）...');
    board.clear();
    board.setTile(2, 0, new Tile('b1', 2, 0, TileType.BLUE, 'gem_blue'));
    board.setTile(2, 1, new Tile('b2', 2, 1, TileType.BLUE, 'gem_blue'));
    board.setTile(2, 2, new Tile('b3', 2, 2, TileType.BLUE, 'gem_blue'));

    // 检查匹配
    const matches = engine.findMatches();
    console.log(`第二次交换前的匹配数: ${matches.length}`);

    eventManager.emit(GameEvents.TILE_SWAPPED, {
      tile1: { row: 2, col: 0 },
      tile2: { row: 2, col: 1 },
      isValid: true,
    });
    eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE);

    const stateAfterSwap = machine.getCurrentStateType();
    console.log(`第二次交换后状态: ${stateAfterSwap}`);

    if (stateAfterSwap === GameStateType.MATCHING) {
      console.log('✅ 第二次交换成功触发消除！');
      processUntilIdle();
    } else if (stateAfterSwap === GameStateType.IDLE) {
      console.log('❌ 第二次交换没有触发消除');
      console.log('可能原因:');
      console.log('  - 没有检测到匹配');
      console.log('  - 状态机没有正确处理 TILE_SWAPPED');
    }

    expect(stateAfterSwap).toBe(GameStateType.MATCHING);
  });
});

function logBoard(board: Board): void {
  for (let row = 0; row < 4; row++) {
    let line = `  [${row}] `;
    for (let col = 0; col < 4; col++) {
      const tile = board.getTile(row, col);
      line += tile ? `${tile.type[0].toUpperCase()} ` : '. ';
    }
    console.log(line);
  }
}
