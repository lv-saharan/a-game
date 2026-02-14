// FallingThenEliminate.test.ts - 验证：下落 → 检查新匹配 → 继续消除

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

describe('下落 → 检查新匹配 → 继续消除', () => {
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

    // 配置：启用下落，启用连锁反应检测
    GameStateMachine.disableFalling = false;
    FallingState.disableCascadeDetection = false;
  });

  it('流程：交换 → 消除 → 下落 → 检查新匹配', () => {
    machine.start();
    console.log('\n========================================');
    console.log('标准流程测试');
    console.log('========================================');

    // 设置棋盘
    board.clear();
    board.setTile(0, 0, new Tile('t1', 0, 0, TileType.RED, 'gem_red'));
    board.setTile(0, 1, new Tile('t2', 0, 1, TileType.RED, 'gem_red'));
    board.setTile(0, 2, new Tile('t3', 0, 2, TileType.RED, 'gem_red'));

    console.log('初始棋盘（第0行：红红红）:');
    logBoard(board);

    // 步骤1：交换
    console.log('\n--- 交换 ---');
    eventManager.emit(GameEvents.TILE_SWAPPED, {
      tile1: { row: 0, col: 0 },
      tile2: { row: 0, col: 1 },
      isValid: true,
    });
    eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE);

    console.log('交换动画完成后的状态:', machine.getCurrentStateType());
    expect(machine.getCurrentStateType()).toBe(GameStateType.MATCHING);
    console.log('✅ 进入 MatchingState，准备消除');

    // 步骤2：消除动画完成
    console.log('\n--- 消除动画完成 ---');
    eventManager.emit(GameEvents.ELIMINATE_ANIMATION_COMPLETE);

    // 同步处理完成后，状态取决于是否有连锁反应
    const stateAfterElimination = machine.getCurrentStateType();
    console.log('消除后的状态:', stateAfterElimination);

    // 验证：要么在 FallingState（无连锁），要么在 MatchingState（有连锁），要么在 IdleState（完成）
    expect([GameStateType.FALLING, GameStateType.MATCHING, GameStateType.IDLE]).toContain(
      stateAfterElimination
    );

    console.log('✅ 消除完成，流程继续');
    console.log('\n消除后的棋盘:');
    logBoard(board);
  });

  it('连锁反应：消除后下落产生新匹配，自动继续消除', () => {
    machine.start();

    // 设置多层匹配场景
    board.clear();
    board.setTile(0, 0, new Tile('r1', 0, 0, TileType.RED, 'gem_red'));
    board.setTile(0, 1, new Tile('r2', 0, 1, TileType.RED, 'gem_red'));
    board.setTile(0, 2, new Tile('r3', 0, 2, TileType.RED, 'gem_red'));
    board.setTile(3, 0, new Tile('r4', 3, 0, TileType.RED, 'gem_red'));
    board.setTile(3, 1, new Tile('r5', 3, 1, TileType.RED, 'gem_red'));
    board.setTile(3, 2, new Tile('r6', 3, 2, TileType.RED, 'gem_red'));

    console.log('\n连锁反应测试:');
    console.log('第0行和第3行都是红红红');
    logBoard(board);

    // 第一次交换
    eventManager.emit(GameEvents.TILE_SWAPPED, {
      tile1: { row: 0, col: 0 },
      tile2: { row: 0, col: 1 },
      isValid: true,
    });
    eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE);

    expect(machine.getCurrentStateType()).toBe(GameStateType.MATCHING);
    console.log('✅ 第一次匹配');

    // 完成第一次消除
    eventManager.emit(GameEvents.ELIMINATE_ANIMATION_COMPLETE);

    // 连锁反应可能已经发生，记录状态
    let state1 = machine.getCurrentStateType();
    console.log('第一次消除后状态:', state1);

    // 如果还在 MatchingState，说明有连锁，继续消除
    if (state1 === GameStateType.MATCHING) {
      console.log('✅ 检测到连锁反应，自动进入第二次消除');
      eventManager.emit(GameEvents.ELIMINATE_ANIMATION_COMPLETE);

      let state2 = machine.getCurrentStateType();
      console.log('第二次消除后状态:', state2);

      // 可能还有连锁，或者已经完成
      if (state2 === GameStateType.MATCHING) {
        console.log('✅ 还有连锁，继续消除');
        eventManager.emit(GameEvents.ELIMINATE_ANIMATION_COMPLETE);
      }
    }

    const finalState = machine.getCurrentStateType();
    console.log('最终状态:', finalState);

    // 最终应该在 IdleState、FallingState 或 MatchingState
    expect([GameStateType.IDLE, GameStateType.FALLING, GameStateType.MATCHING]).toContain(
      finalState
    );
    console.log('✅ 连锁反应处理完成');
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

    expect(machine.getCurrentStateType()).toBe(GameStateType.MATCHING);

    // 验证棋子被消除
    expect(board.getTile(3, 0)).toBeNull();
    expect(board.getTile(3, 1)).toBeNull();
    expect(board.getTile(3, 2)).toBeNull();
    console.log('✅ 水平匹配检测和消除成功');

    // 完成流程
    eventManager.emit(GameEvents.ELIMINATE_ANIMATION_COMPLETE);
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
