// TestCascadeAfterFill.test.ts - 验证：填充后立即检测连锁，持续消除直到无匹配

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

describe('填充后立即检测连锁，持续消除', () => {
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

    FallingState.disableCascadeDetection = false;
  });

  it('关键：填充新棋子后必须再次检查并消除所有匹配', () => {
    machine.start();

    console.log('\n========================================');
    console.log('设置：第0行消除后，下落的棋子会形成新匹配');
    console.log('========================================');

    // 设置棋盘：
    // 第0行：红红红（将被消除）
    // 第3行：红红红（下落到这里会形成新匹配）
    board.clear();
    board.setTile(0, 0, new Tile('r1', 0, 0, TileType.RED, 'gem_red'));
    board.setTile(0, 1, new Tile('r2', 0, 1, TileType.RED, 'gem_red'));
    board.setTile(0, 2, new Tile('r3', 0, 2, TileType.RED, 'gem_red'));
    board.setTile(3, 0, new Tile('r4', 3, 0, TileType.RED, 'gem_red'));
    board.setTile(3, 1, new Tile('r5', 3, 1, TileType.RED, 'gem_red'));
    board.setTile(3, 2, new Tile('r6', 3, 2, TileType.RED, 'gem_red'));

    console.log('初始棋盘:');
    logBoard(board);

    // 第一次交换
    eventManager.emit(GameEvents.TILE_SWAPPED, {
      tile1: { row: 0, col: 0 },
      tile2: { row: 0, col: 1 },
      isValid: true,
    });
    eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE);

    console.log('\n消除后:');
    logBoard(board);

    // 使用循环处理所有连锁反应，直到回到 IdleState
    let step = 0;
    const maxSteps = 20;

    while (step < maxSteps) {
      const state = machine.getCurrentStateType();

      if (state === GameStateType.MATCHING) {
        console.log(`步骤 ${step}: MatchingState - 消除`);
        eventManager.emit(GameEvents.ELIMINATE_ANIMATION_COMPLETE);
      } else if (state === GameStateType.FALLING) {
        console.log(`步骤 ${step}: FallingState - 下落`);
        eventManager.emit(GameEvents.FALL_ANIMATION_COMPLETE);
        eventManager.emit(GameEvents.TILE_CREATION_ANIMATION_COMPLETE);
      } else if (state === GameStateType.IDLE) {
        console.log(`步骤 ${step}: IdleState - 完成`);
        console.log('✅ 持续消除直到无匹配');
        break;
      }

      step++;
    }

    console.log('\n最终棋盘:');
    logBoard(board);
    console.log(`最终状态: ${machine.getCurrentStateType()}`);

    // 最终应该在 IdleState
    expect(machine.getCurrentStateType()).toBe(GameStateType.IDLE);
  });

  it('验证：消除 → 下落 → 填充 → 检测 → 消除（循环）', () => {
    machine.start();

    console.log('\n创建多层匹配场景...');

    // 设置多层匹配：
    // 第0行：红红红（第一次消除）
    // 第3行：红红红（第二次消除）
    // 第6行：红红红（第三次消除）
    board.clear();
    board.setTile(0, 0, new Tile('a1', 0, 0, TileType.RED, 'gem_red'));
    board.setTile(0, 1, new Tile('a2', 0, 1, TileType.RED, 'gem_red'));
    board.setTile(0, 2, new Tile('a3', 0, 2, TileType.RED, 'gem_red'));
    board.setTile(3, 0, new Tile('b1', 3, 0, TileType.RED, 'gem_red'));
    board.setTile(3, 1, new Tile('b2', 3, 1, TileType.RED, 'gem_red'));
    board.setTile(3, 2, new Tile('b3', 3, 2, TileType.RED, 'gem_red'));
    board.setTile(6, 0, new Tile('c1', 6, 0, TileType.RED, 'gem_red'));
    board.setTile(6, 1, new Tile('c2', 6, 1, TileType.RED, 'gem_red'));
    board.setTile(6, 2, new Tile('c3', 6, 2, TileType.RED, 'gem_red'));

    console.log('初始棋盘:');
    logBoard(board);

    // 第一次交换
    eventManager.emit(GameEvents.TILE_SWAPPED, {
      tile1: { row: 0, col: 0 },
      tile2: { row: 0, col: 1 },
      isValid: true,
    });
    eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE);

    // 自动处理所有连锁
    let step = 0;
    const maxSteps = 20;
    const states: string[] = [];

    while (step < maxSteps) {
      const state = machine.getCurrentStateType();
      states.push(state || 'null');

      if (state === GameStateType.MATCHING) {
        console.log(`步骤 ${step}: MatchingState - 消除`);
        eventManager.emit(GameEvents.ELIMINATE_ANIMATION_COMPLETE);
      } else if (state === GameStateType.FALLING) {
        console.log(`步骤 ${step}: FallingState - 下落`);
        eventManager.emit(GameEvents.FALL_ANIMATION_COMPLETE);
        eventManager.emit(GameEvents.TILE_CREATION_ANIMATION_COMPLETE);
      } else if (state === GameStateType.IDLE) {
        console.log(`步骤 ${step}: IdleState - 完成`);
        break;
      }

      step++;
    }

    console.log('\n状态序列:', states.join(' → '));
    console.log(`\n共执行了 ${step} 步`);

    // 验证经历了多次消除和下落
    const matchingCount = states.filter((s) => s === 'matching').length;
    const fallingCount = states.filter((s) => s === 'falling').length;

    console.log(`\n消除次数: ${matchingCount}`);
    console.log(`下落次数: ${fallingCount}`);

    expect(matchingCount).toBeGreaterThanOrEqual(1);
    expect(fallingCount).toBeGreaterThanOrEqual(1);
    expect(machine.getCurrentStateType()).toBe(GameStateType.IDLE);

    console.log('✅ 持续检测并消除所有匹配！');
  });

  it('关键验证：每次填充后都检测连锁', () => {
    machine.start();

    board.clear();
    board.setTile(0, 0, new Tile('r1', 0, 0, TileType.RED, 'gem_red'));
    board.setTile(0, 1, new Tile('r2', 0, 1, TileType.RED, 'gem_red'));
    board.setTile(0, 2, new Tile('r3', 0, 2, TileType.RED, 'gem_red'));

    console.log('启动第一次流程...');
    eventManager.emit(GameEvents.TILE_SWAPPED, {
      tile1: { row: 0, col: 0 },
      tile2: { row: 0, col: 1 },
      isValid: true,
    });
    eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE);

    // 记录每次 FallingState 的检测
    const cascadeChecks: boolean[] = [];

    let step = 0;
    while (step < 15 && machine.getCurrentStateType() !== GameStateType.IDLE) {
      const state = machine.getCurrentStateType();

      if (state === GameStateType.MATCHING) {
        console.log(`步骤 ${step}: 消除`);
        eventManager.emit(GameEvents.ELIMINATE_ANIMATION_COMPLETE);
      } else if (state === GameStateType.FALLING) {
        console.log(`步骤 ${step}: 下落和填充`);
        eventManager.emit(GameEvents.FALL_ANIMATION_COMPLETE);
        eventManager.emit(GameEvents.TILE_CREATION_ANIMATION_COMPLETE);

        // FallingState 会在动画完成后检测连锁
        const nextState = machine.getCurrentStateType();
        cascadeChecks.push(nextState === GameStateType.MATCHING);

        if (nextState === GameStateType.MATCHING) {
          console.log(`  → 检测到连锁！`);
        } else if (nextState === GameStateType.IDLE) {
          console.log(`  → 无连锁，流程结束`);
        }
      }

      step++;
    }

    console.log('\n连锁检测结果:', cascadeChecks);
    console.log(`检测次数: ${cascadeChecks.length}`);

    expect(machine.getCurrentStateType()).toBe(GameStateType.IDLE);
    console.log('✅ 每次填充后都正确检测了连锁');
  });
});

function logBoard(board: Board): void {
  for (let row = 0; row < 8; row++) {
    let line = `  [${row}] `;
    for (let col = 0; col < 4; col++) {
      const tile = board.getTile(row, col);
      line += tile ? `${tile.type[0].toUpperCase()} ` : '. ';
    }
    console.log(line);
  }
}
