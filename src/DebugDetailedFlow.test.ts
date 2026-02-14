// DebugDetailedFlow.test.ts - 详细调试每次交换和状态转换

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

describe('详细调试交换和状态转换', () => {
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

  it('逐步追踪：第一次交换的完整流程', async () => {
    machine.start();

    console.log('\n========================================');
    console.log('步骤1: 设置棋盘');
    console.log('========================================');

    board.clear();
    board.setTile(0, 0, new Tile('r1', 0, 0, TileType.RED, 'gem_red'));
    board.setTile(0, 1, new Tile('r2', 0, 1, TileType.RED, 'gem_red'));
    board.setTile(0, 2, new Tile('r3', 0, 2, TileType.RED, 'gem_red'));

    console.log('初始状态:', machine.getCurrentStateType());
    console.log('预期: idle');
    expect(machine.getCurrentStateType()).toBe(GameStateType.IDLE);

    console.log('\n========================================');
    console.log('步骤2: 发出 TILE_SWAPPED');
    console.log('========================================');

    // 记录 TILE_SWAPPED 事件是否被处理
    let tileSwappedHandled = false;
    const originalHandler = () => {
      tileSwappedHandled = true;
    };
    eventManager.on(GameEvents.TILE_SWAPPED, originalHandler);

    eventManager.emit(GameEvents.TILE_SWAPPED, {
      tile1: { row: 0, col: 0 },
      tile2: { row: 0, col: 1 },
      isValid: true,
    });

    eventManager.off(GameEvents.TILE_SWAPPED, originalHandler);

    console.log('TILE_SWAPPED 被处理:', tileSwappedHandled);
    console.log('当前状态:', machine.getCurrentStateType());

    // 等待一帧让事件处理
    await new Promise((resolve) => setTimeout(resolve, 10));

    console.log('\n========================================');
    console.log('步骤3: 发出 SWAP_ANIMATION_COMPLETE');
    console.log('========================================');

    eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE);

    console.log('当前状态:', machine.getCurrentStateType());

    // 检查匹配
    const matches = engine.findMatches();
    console.log('匹配数:', matches.length);

    if (machine.getCurrentStateType() === GameStateType.MATCHING) {
      console.log('✅ 进入 MatchingState');

      console.log('\n========================================');
      console.log('步骤4: 完成消除');
      console.log('========================================');

      eventManager.emit(GameEvents.ELIMINATE_ANIMATION_COMPLETE);
      console.log('当前状态:', machine.getCurrentStateType());

      console.log('\n========================================');
      console.log('步骤5: 完成下落动画');
      console.log('========================================');

      eventManager.emit(GameEvents.FALL_ANIMATION_COMPLETE);
      eventManager.emit(GameEvents.TILE_CREATION_ANIMATION_COMPLETE);

      console.log('当前状态:', machine.getCurrentStateType());

      // 等待连锁检测
      await new Promise((resolve) => setTimeout(resolve, 10));

      console.log('\n========================================');
      console.log('步骤6: 等待流程完成');
      console.log('========================================');

      // 循环处理直到 IDLE
      let steps = 0;
      while (machine.getCurrentStateType() !== GameStateType.IDLE && steps < 20) {
        const state = machine.getCurrentStateType();
        console.log(`步骤 ${steps}: ${state}`);

        if (state === GameStateType.MATCHING) {
          eventManager.emit(GameEvents.ELIMINATE_ANIMATION_COMPLETE);
        } else if (state === GameStateType.FALLING) {
          eventManager.emit(GameEvents.FALL_ANIMATION_COMPLETE);
          eventManager.emit(GameEvents.TILE_CREATION_ANIMATION_COMPLETE);
        }

        await new Promise((resolve) => setTimeout(resolve, 5));
        steps++;
      }

      console.log('最终状态:', machine.getCurrentStateType());
      expect(machine.getCurrentStateType()).toBe(GameStateType.IDLE);
      console.log('✅ 第一次交换流程完成');
    } else {
      console.log('❌ 没有进入 MatchingState');
    }
  });

  it('关键测试：第二次交换时 TILE_SWAPPED 是否被处理', async () => {
    // 先完成第一次交换
    machine.start();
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

    // 等待第一次流程完成
    let steps = 0;
    while (machine.getCurrentStateType() !== GameStateType.IDLE && steps < 20) {
      const state = machine.getCurrentStateType();
      if (state === GameStateType.MATCHING) {
        eventManager.emit(GameEvents.ELIMINATE_ANIMATION_COMPLETE);
      } else if (state === GameStateType.FALLING) {
        eventManager.emit(GameEvents.FALL_ANIMATION_COMPLETE);
        eventManager.emit(GameEvents.TILE_CREATION_ANIMATION_COMPLETE);
      }
      await new Promise((resolve) => setTimeout(resolve, 5));
      steps++;
    }

    console.log('\n========================================');
    console.log('第一次交换完成');
    console.log(`状态: ${machine.getCurrentStateType()}`);
    console.log(`用了 ${steps} 步`);
    console.log('========================================');

    expect(machine.getCurrentStateType()).toBe(GameStateType.IDLE);

    // 现在进行第二次交换
    console.log('\n========================================');
    console.log('第二次交换（关键测试）');
    console.log('========================================');

    board.clear();
    board.setTile(2, 0, new Tile('b1', 2, 0, TileType.BLUE, 'gem_blue'));
    board.setTile(2, 1, new Tile('b2', 2, 1, TileType.BLUE, 'gem_blue'));
    board.setTile(2, 2, new Tile('b3', 2, 2, TileType.BLUE, 'gem_blue'));

    console.log('设置新棋盘（第2行蓝蓝蓝）');
    console.log('当前状态:', machine.getCurrentStateType());

    // 检查匹配
    const matches = engine.findMatches();
    console.log('第二次交换前的匹配数:', matches.length);

    // 关键：记录 TILE_SWAPPED 是否被处理
    let tileSwappedReceived = false;
    let tileSwappedState = '';

    const checkHandler = () => {
      tileSwappedReceived = true;
      tileSwappedState = machine.getCurrentStateType() || 'null';
    };

    eventManager.on(GameEvents.TILE_SWAPPED, checkHandler);

    console.log('\n发出 TILE_SWAPPED...');
    eventManager.emit(GameEvents.TILE_SWAPPED, {
      tile1: { row: 2, col: 0 },
      tile2: { row: 2, col: 1 },
      isValid: true,
    });

    eventManager.off(GameEvents.TILE_SWAPPED, checkHandler);

    console.log('TILE_SWAPPED 被接收:', tileSwappedReceived);
    console.log('接收时的状态:', tileSwappedState);
    console.log('发出后状态:', machine.getCurrentStateType());

    await new Promise((resolve) => setTimeout(resolve, 10));

    console.log('\n发出 SWAP_ANIMATION_COMPLETE...');
    eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE);

    await new Promise((resolve) => setTimeout(resolve, 10));

    console.log('最终状态:', machine.getCurrentStateType());

    // 验证第二次交换能触发消除
    const finalState = machine.getCurrentStateType();
    if (finalState === GameStateType.MATCHING) {
      console.log('✅ 第二次交换成功触发消除！');
    } else if (finalState === GameStateType.IDLE) {
      console.log('❌ 第二次交换没有触发消除');
      console.log('可能原因：');
      console.log('  1. TILE_SWAPPED 没有被处理（状态不是 IDLE）');
      console.log('  2. findMatches 没有找到匹配');
      console.log('  3. 事件监听器有问题');
    }

    expect(finalState).toBe(GameStateType.MATCHING);
  });
});
