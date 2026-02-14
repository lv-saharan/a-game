// NewArchitectureTest.test.ts - 验证新架构：动画完成后触发消除，禁用下落

import { describe, it, expect, beforeEach } from 'vitest';
import { Board } from './core/Board';
import { Match3Engine } from './core/Match3Engine';
import { EventManager } from './core/utils/EventManager';
import { GameStateMachine } from './core/states/GameStateMachine';
import { GameEvents } from './core/types/events';
import { GameStateType } from './core/states/IGameState';
import { Tile } from './core/Tile';
import { TileType } from './core/types/tile';

describe('新架构验证：动画完成后触发消除', () => {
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

    // 重置禁用下落标志
    GameStateMachine.disableFalling = false;
  });

  it('流程验证：TILE_SWAPPED -> SWAP_ANIMATION_COMPLETE -> 匹配检查 -> MatchingState', () => {
    machine.start();
    expect(machine.getCurrentStateType()).toBe(GameStateType.IDLE);

    // 设置棋盘匹配
    board.clear();
    board.setTile(0, 0, new Tile('t1', 0, 0, TileType.RED, 'gem_red'));
    board.setTile(0, 1, new Tile('t2', 0, 1, TileType.RED, 'gem_red'));
    board.setTile(0, 2, new Tile('t3', 0, 2, TileType.RED, 'gem_red'));

    // 1. 发出 TILE_SWAPPED 事件（执行交换）
    console.log('\n=== Step 1: TILE_SWAPPED ===');
    eventManager.emit(GameEvents.TILE_SWAPPED, {
      tile1: { row: 0, col: 0 },
      tile2: { row: 0, col: 1 },
      isValid: true,
    });

    // 此时应该还在 IDLE，等待动画完成
    expect(machine.getCurrentStateType()).toBe(GameStateType.IDLE);
    console.log('✓ 交换执行，等待动画完成，状态:', machine.getCurrentStateType());

    // 2. 发出 SWAP_ANIMATION_COMPLETE（交换动画完成）
    console.log('\n=== Step 2: SWAP_ANIMATION_COMPLETE ===');
    eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE);

    // 此时应该进入 MatchingState
    expect(machine.getCurrentStateType()).toBe(GameStateType.MATCHING);
    console.log('✓ 动画完成，进入 MatchingState:', machine.getCurrentStateType());

    // 验证棋子已被消除（MatchingState 立即执行消除）
    expect(board.getTile(0, 0)).toBeNull();
    expect(board.getTile(0, 1)).toBeNull();
    expect(board.getTile(0, 2)).toBeNull();
    console.log('✓ 棋子已被消除');

    // 3. 发出 ELIMINATE_ANIMATION_COMPLETE（消除动画完成）
    console.log('\n=== Step 3: ELIMINATE_ANIMATION_COMPLETE ===');
    eventManager.emit(GameEvents.ELIMINATE_ANIMATION_COMPLETE);

    // 此时应该进入 FallingState（或如果禁用下落则回到 IDLE）
    console.log('✓ 消除动画完成，状态:', machine.getCurrentStateType());
  });

  it('流程验证：禁用下落', () => {
    // 启用禁用下落
    GameStateMachine.disableFalling = true;

    machine.start();
    expect(machine.getCurrentStateType()).toBe(GameStateType.IDLE);

    // 设置棋盘匹配
    board.clear();
    board.setTile(0, 0, new Tile('t1', 0, 0, TileType.RED, 'gem_red'));
    board.setTile(0, 1, new Tile('t2', 0, 1, TileType.RED, 'gem_red'));
    board.setTile(0, 2, new Tile('t3', 0, 2, TileType.RED, 'gem_red'));

    // 执行交换
    eventManager.emit(GameEvents.TILE_SWAPPED, {
      tile1: { row: 0, col: 0 },
      tile2: { row: 0, col: 1 },
      isValid: true,
    });

    // 交换动画完成
    eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE);

    expect(machine.getCurrentStateType()).toBe(GameStateType.MATCHING);
    console.log('✓ 进入 MatchingState');

    // 消除动画完成
    eventManager.emit(GameEvents.ELIMINATE_ANIMATION_COMPLETE);

    // 由于禁用了下落，应该直接回到 IDLE
    expect(machine.getCurrentStateType()).toBe(GameStateType.IDLE);
    console.log('✓ 禁用下落，直接回到 IdleState');
  });

  it('流程验证：无匹配时交换回来后保持在 IdleState', () => {
    machine.start();
    expect(machine.getCurrentStateType()).toBe(GameStateType.IDLE);

    // 设置棋盘 - 无匹配
    board.clear();
    board.setTile(0, 0, new Tile('t1', 0, 0, TileType.RED, 'gem_red'));
    board.setTile(0, 1, new Tile('t2', 0, 1, TileType.BLUE, 'gem_blue'));
    board.setTile(0, 2, new Tile('t3', 0, 2, TileType.GREEN, 'gem_green'));

    const tile1 = board.getTile(0, 0);
    const tile2 = board.getTile(0, 1);

    // 执行交换
    eventManager.emit(GameEvents.TILE_SWAPPED, {
      tile1: { row: 0, col: 0 },
      tile2: { row: 0, col: 1 },
      isValid: true,
    });

    // 交换动画完成 - 此时应该发现无匹配，交换回来
    eventManager.emit(GameEvents.SWAP_ANIMATION_COMPLETE);

    // 应该保持在 IDLE（无匹配，交换回来）
    expect(machine.getCurrentStateType()).toBe(GameStateType.IDLE);
    console.log('✓ 无匹配，交换回来，保持在 IdleState');

    // 验证棋子位置恢复
    expect(board.getTile(0, 0)).toBe(tile1);
    expect(board.getTile(0, 1)).toBe(tile2);
  });
});
