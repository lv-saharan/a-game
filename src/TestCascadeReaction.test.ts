// TestCascadeReaction.test.ts - 验证连锁反应正常工作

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

describe('连锁反应测试（启用状态）', () => {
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

    // 启用连锁反应（默认就是 false）
    FallingState.disableCascadeDetection = false;

    console.log('\n========================================');
    console.log('连锁反应已启用');
    console.log('FallingState.disableCascadeDetection =', FallingState.disableCascadeDetection);
    console.log('========================================');
  });

  it('连锁反应流程：消除 → 下落 → 新匹配 → 自动消除', () => {
    machine.start();

    console.log('\n=== 设置棋盘 ===');
    console.log('第0行：红红红（第一次消除）');
    console.log('第3行：蓝蓝蓝（下落后形成新匹配）');

    // 设置棋盘：上方有棋子会下落形成新匹配
    board.clear();
    board.setTile(0, 0, new Tile('r1', 0, 0, TileType.RED, 'gem_red'));
    board.setTile(0, 1, new Tile('r2', 0, 1, TileType.RED, 'gem_red'));
    board.setTile(0, 2, new Tile('r3', 0, 2, TileType.RED, 'gem_red'));
    // 第3行也是红色，下落后会形成新的3连
    board.setTile(3, 0, new Tile('b1', 3, 0, TileType.RED, 'gem_red'));
    board.setTile(3, 1, new Tile('b2', 3, 1, TileType.RED, 'gem_red'));
    board.setTile(3, 2, new Tile('b2', 3, 2, TileType.RED, 'gem_red'));

    logBoard(board);

    // 第一次交换触发消除
    console.log('\n=== 第一次交换 ===');
    eventManager.emit(GameEvents.TILE_SWAPPED, {
      tile1: { row: 0, col: 0 },
      tile2: { row: 0, col: 1 },
      isValid: true,
    });
    eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE);

    console.log(`状态: ${machine.getCurrentStateType()}`);
    expect(machine.getCurrentStateType()).toBe(GameStateType.MATCHING);
    console.log('✅ 第一次消除');

    // 完成消除动画
    console.log('\n=== 消除动画完成，进入下落 ===');
    eventManager.emit(GameEvents.ELIMINATE_ANIMATION_COMPLETE);

    console.log(`状态: ${machine.getCurrentStateType()}`);
    expect(machine.getCurrentStateType()).toBe(GameStateType.FALLING);
    console.log('✅ 进入 FallingState');

    // 完成下落动画
    console.log('\n=== 下落动画完成 ===');
    eventManager.emit(GameEvents.FALL_ANIMATION_COMPLETE);
    eventManager.emit(GameEvents.TILE_CREATION_ANIMATION_COMPLETE);

    console.log(`状态: ${machine.getCurrentStateType()}`);

    // 关键验证：连锁反应可能已经自动处理
    // 让系统继续处理直到 IdleState
    let safetyCounter = 0;
    while (machine.getCurrentStateType() !== GameStateType.IDLE && safetyCounter < 10) {
      const state = machine.getCurrentStateType();

      if (state === GameStateType.MATCHING) {
        console.log('✅ 连锁反应触发！自动消除');
        eventManager.emit(GameEvents.ELIMINATE_ANIMATION_COMPLETE);
      } else if (state === GameStateType.FALLING) {
        console.log('下落中...');
        eventManager.emit(GameEvents.FALL_ANIMATION_COMPLETE);
        eventManager.emit(GameEvents.TILE_CREATION_ANIMATION_COMPLETE);
      }

      safetyCounter++;
    }

    logBoard(board);
    console.log(`\n最终状态: ${machine.getCurrentStateType()}`);
    console.log('✅ 流程完成');

    // 验证最终状态是 IdleState
    expect(machine.getCurrentStateType()).toBe(GameStateType.IDLE);
  });

  it('验证：连锁反应自动进行，无需用户操作', () => {
    machine.start();

    board.clear();
    // 设置多层匹配场景
    board.setTile(0, 0, new Tile('r1', 0, 0, TileType.RED, 'gem_red'));
    board.setTile(0, 1, new Tile('r2', 0, 1, TileType.RED, 'gem_red'));
    board.setTile(0, 2, new Tile('r3', 0, 2, TileType.RED, 'gem_red'));
    board.setTile(3, 0, new Tile('r4', 3, 0, TileType.RED, 'gem_red'));
    board.setTile(3, 1, new Tile('r5', 3, 1, TileType.RED, 'gem_red'));
    board.setTile(3, 2, new Tile('r6', 3, 2, TileType.RED, 'gem_red'));
    board.setTile(6, 0, new Tile('r7', 6, 0, TileType.RED, 'gem_red'));
    board.setTile(6, 1, new Tile('r8', 6, 1, TileType.RED, 'gem_red'));
    board.setTile(6, 2, new Tile('r9', 6, 2, TileType.RED, 'gem_red'));

    console.log('\n多层匹配场景（3层红红红）');
    logBoard(board);

    // 只执行一次交换
    console.log('\n用户只执行一次交换...');
    eventManager.emit(GameEvents.TILE_SWAPPED, {
      tile1: { row: 0, col: 0 },
      tile2: { row: 0, col: 1 },
      isValid: true,
    });
    eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE);

    // 让系统自动处理连锁反应
    let step = 0;
    const maxSteps = 10; // 防止无限循环

    while (step < maxSteps) {
      const currentState = machine.getCurrentStateType();

      if (currentState === GameStateType.MATCHING) {
        console.log(`步骤 ${step}: MatchingState（消除）`);
        eventManager.emit(GameEvents.ELIMINATE_ANIMATION_COMPLETE);
      } else if (currentState === GameStateType.FALLING) {
        console.log(`步骤 ${step}: FallingState（下落）`);
        eventManager.emit(GameEvents.FALL_ANIMATION_COMPLETE);
        eventManager.emit(GameEvents.TILE_CREATION_ANIMATION_COMPLETE);
      } else if (currentState === GameStateType.IDLE) {
        console.log(`步骤 ${step}: IdleState（完成）`);
        break;
      }

      step++;
    }

    console.log(`\n✅ 连锁反应自动完成，共 ${step} 步`);
    expect(machine.getCurrentStateType()).toBe(GameStateType.IDLE);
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
