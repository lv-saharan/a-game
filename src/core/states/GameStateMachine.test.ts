// GameStateMachine 单元测试

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { GameStateMachine } from './GameStateMachine';
import { IdleState } from './IdleState';
import { MatchingState } from './MatchingState';
import { FallingState } from './FallingState';
import { GameStateType } from './IGameState';
import { Board } from '../Board';
import { Match3Engine } from '../Match3Engine';
import { EventManager } from '../utils/EventManager';
import { Tile } from '../Tile';
import { TileType } from '../types/tile';
import { GameEvents } from '../types/events';

describe('GameStateMachine', () => {
  let machine: GameStateMachine;
  let board: Board;
  let engine: Match3Engine;
  let eventManager: EventManager;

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
  });

  afterEach(() => {
    // 禁用测试模式
    GameStateMachine.testMode = false;
    FallingState.testMode = false;
  });

  describe('基本操作', () => {
    it('应该正确启动并进入 IdleState', () => {
      machine.start();

      expect(machine.isActive()).toBe(true);
      expect(machine.getCurrentStateType()).toBe(GameStateType.IDLE);
    });

    it('应该正确停止', () => {
      machine.start();
      machine.stop();

      expect(machine.isActive()).toBe(false);
      expect(machine.getCurrentState()).toBeNull();
    });

    it('应该能手动切换状态并完成处理流程', () => {
      machine.start();

      // 设置棋盘匹配，确保MatchingState能找到匹配
      board.clear();
      board.setTile(0, 0, new Tile('t1', 0, 0, TileType.RED, 'gem_red'));
      board.setTile(0, 1, new Tile('t2', 0, 1, TileType.RED, 'gem_red'));
      board.setTile(0, 2, new Tile('t3', 0, 2, TileType.RED, 'gem_red'));

      // 手动切换到 MatchingState - 由于是同步处理，会完成整个流程
      const matchingState = new MatchingState();
      machine.changeState(matchingState);

      // 同步处理完成后，最终状态应该是 IDLE（因为 FallingState 会填充新棋子）
      expect(machine.getCurrentStateType()).toBe(GameStateType.IDLE);

      // 验证棋盘已被处理（原匹配位置现在有不同的棋子）
      expect(board.getTile(0, 0)).not.toBeNull();
    });
  });

  describe('状态转换', () => {
    it('交换验证通过后应该处理匹配并最终回到 IdleState', () => {
      machine.start();

      // 设置棋盘匹配
      board.clear();
      board.setTile(0, 0, new Tile('t1', 0, 0, TileType.RED, 'gem_red'));
      board.setTile(0, 1, new Tile('t2', 0, 1, TileType.RED, 'gem_red'));
      board.setTile(0, 2, new Tile('t3', 0, 2, TileType.RED, 'gem_red'));

      // 验证初始状态
      expect(machine.getCurrentStateType()).toBe(GameStateType.IDLE);

      // 触发交换验证通过事件 - 由于是同步处理，会完成整个消除流程
      eventManager.emit(GameEvents.SWAP_VALIDATED, { success: true });

      // 同步处理完成后，状态应该回到 IDLE（因为 FallingState 会填充新棋子并检查连锁）
      expect(machine.getCurrentStateType()).toBe(GameStateType.IDLE);

      // 验证棋盘已被重新填充（原匹配棋子被消除并替换）
      expect(board.getTile(0, 0)).not.toBeNull();
      expect(board.getTile(0, 1)).not.toBeNull();
      expect(board.getTile(0, 2)).not.toBeNull();
    });

    it('状态机应该能完整处理消除-下落流程', () => {
      machine.start();

      // 设置棋盘匹配
      board.clear();
      board.setTile(0, 0, new Tile('t1', 0, 0, TileType.RED, 'gem_red'));
      board.setTile(0, 1, new Tile('t2', 0, 1, TileType.RED, 'gem_red'));
      board.setTile(0, 2, new Tile('t3', 0, 2, TileType.RED, 'gem_red'));

      // 监听状态变化事件
      const stateChanges: GameStateType[] = [];
      eventManager.on(GameEvents.STATE_CHANGED, (data: { currentState: GameStateType }) => {
        stateChanges.push(data.currentState);
      });

      // 触发交换验证通过事件
      eventManager.emit(GameEvents.SWAP_VALIDATED, { success: true });

      // 验证经历了多个状态变化（IDLE -> MATCHING -> FALLING -> ... -> IDLE）
      expect(stateChanges.length).toBeGreaterThan(0);
      expect(stateChanges[0]).toBe(GameStateType.IDLE);

      // 最终状态应该是 IDLE
      expect(machine.getCurrentStateType()).toBe(GameStateType.IDLE);
    });

    it('无匹配的交换应该保持在 IdleState', () => {
      machine.start();

      // 设置棋盘 - 无匹配
      board.clear();
      board.setTile(0, 0, new Tile('t1', 0, 0, TileType.RED, 'gem_red'));
      board.setTile(0, 1, new Tile('t2', 0, 1, TileType.BLUE, 'gem_blue'));
      board.setTile(0, 2, new Tile('t3', 0, 2, TileType.GREEN, 'gem_green'));

      // 触发交换验证通过事件（无匹配的情况）
      eventManager.emit(GameEvents.SWAP_VALIDATED, { success: true });

      // 由于没有匹配，应该保持在 IDLE（MatchingState 会立即完成并回到 IDLE）
      expect(machine.getCurrentStateType()).toBe(GameStateType.IDLE);
    });
  });

  describe('IdleState 功能', () => {
    it('IdleState 应该启用输入', () => {
      machine.start();

      const context = machine.getContext();
      expect(context.isInputEnabled).toBe(true);
    });

    it('IdleState 应该能处理棋子选择', () => {
      machine.start();

      const idleState = machine.getCurrentState() as IdleState;
      const tile = new Tile('t1', 0, 0, TileType.RED, 'gem_red');

      idleState.selectTile(machine.getContext(), tile);

      expect(idleState.getSelectedTile()).toBe(tile);
    });

    it('IdleState 应该能清除选中状态', () => {
      machine.start();

      const idleState = machine.getCurrentState() as IdleState;
      const tile = new Tile('t1', 0, 0, TileType.RED, 'gem_red');

      idleState.selectTile(machine.getContext(), tile);
      idleState.clearSelection(machine.getContext());

      expect(idleState.getSelectedTile()).toBeNull();
    });
  });

  describe('MatchingState 功能', () => {
    it('MatchingState 应该能获取匹配结果', () => {
      // 创建独立的棋盘和引擎用于测试
      const testBoard = new Board(8, 8);
      const testEngine = new Match3Engine(testBoard);

      // 清除棋盘并创建匹配
      testBoard.clear();
      testBoard.setTile(0, 0, new Tile('t1', 0, 0, TileType.RED, 'gem_red'));
      testBoard.setTile(0, 1, new Tile('t2', 0, 1, TileType.RED, 'gem_red'));
      testBoard.setTile(0, 2, new Tile('t3', 0, 2, TileType.RED, 'gem_red'));

      // 创建 MatchingState 并手动进入（不通过状态机，避免自动状态转换）
      const matchingState = new MatchingState();
      const mockContext = {
        engine: testEngine,
        board: testBoard,
        eventManager: EventManager.getInstance(),
        isInputEnabled: false,
        setInputEnabled: (_enabled: boolean) => {},
        specialEnabled: true,
      };

      // 手动调用 enter 来触发匹配检测
      matchingState.enter(mockContext);

      // 检查匹配结果
      const matches = matchingState.getMatches();
      expect(matches.length).toBeGreaterThan(0);
      expect(matches[0].matchedTiles.length).toBe(3);

      // 清理
      matchingState.exit(mockContext);
    });

    it('MatchingState 应该报告完成状态（无匹配时）', () => {
      // 创建独立的棋盘（无匹配）
      const testBoard = new Board(8, 8);
      const testEngine = new Match3Engine(testBoard);

      // 清除棋盘 - 无匹配
      testBoard.clear();
      testBoard.setTile(0, 0, new Tile('t1', 0, 0, TileType.RED, 'gem_red'));
      testBoard.setTile(0, 1, new Tile('t2', 0, 1, TileType.BLUE, 'gem_blue'));

      // 创建 MatchingState
      const matchingState = new MatchingState();
      const mockContext = {
        engine: testEngine,
        board: testBoard,
        eventManager: EventManager.getInstance(),
        isInputEnabled: false,
        setInputEnabled: (_enabled: boolean) => {},
        specialEnabled: true,
      };

      // 手动调用 enter
      matchingState.enter(mockContext);

      // 没有匹配时应该立即完成
      expect(matchingState.isComplete()).toBe(true);
      expect(matchingState.getMatches().length).toBe(0);

      // 清理
      matchingState.exit(mockContext);
    });

    it('MatchingState 应该能正确处理匹配并触发消除', () => {
      // 创建独立的棋盘和引擎
      const testBoard = new Board(8, 8);
      const testEngine = new Match3Engine(testBoard);
      const testEventManager = EventManager.getInstance();

      // 创建横向3连
      testBoard.clear();
      testBoard.setTile(4, 0, new Tile('t1', 4, 0, TileType.RED, 'gem_red'));
      testBoard.setTile(4, 1, new Tile('t2', 4, 1, TileType.RED, 'gem_red'));
      testBoard.setTile(4, 2, new Tile('t3', 4, 2, TileType.RED, 'gem_red'));

      // 监听 TILE_MATCHED 事件（MatchingState 发出的事件）
      let tileMatchedCalled = false;
      const handler = () => {
        tileMatchedCalled = true;
      };
      testEventManager.on(GameEvents.TILE_MATCHED, handler);

      // 创建 MatchingState
      const matchingState = new MatchingState();
      const mockContext = {
        engine: testEngine,
        board: testBoard,
        eventManager: testEventManager,
        isInputEnabled: false,
        setInputEnabled: (_enabled: boolean) => {},
        specialEnabled: true,
      };

      // 手动调用 enter
      matchingState.enter(mockContext);

      // 验证有匹配
      expect(matchingState.getMatches().length).toBeGreaterThan(0);

      // 验证匹配类型正确
      const matches = matchingState.getMatches();
      expect(matches[0].matchType).toBe('normal');

      // 验证发出了 TILE_MATCHED 事件（MatchingState 的职责）
      expect(tileMatchedCalled).toBe(true);

      // 验证棋子已被消除（位置为空）
      expect(testBoard.getTile(4, 0)).toBeNull();
      expect(testBoard.getTile(4, 1)).toBeNull();
      expect(testBoard.getTile(4, 2)).toBeNull();

      // 注意：在新架构下，ELIMINATION_COMPLETE 由 GameStateMachine 在接收到
      // ELIMINATE_ANIMATION_COMPLETE 后发出，不是 MatchingState 的直接职责

      // 清理
      matchingState.exit(mockContext);
      testEventManager.off(GameEvents.TILE_MATCHED, handler);
    });
  });

  describe('FallingState 功能', () => {
    it('FallingState 应该能获取下落信息', () => {
      machine.start();

      // 切换到 FallingState
      const fallingState = new FallingState();
      machine.changeState(fallingState);

      const fallingInfo = fallingState.getFallingInfo();
      expect(Array.isArray(fallingInfo)).toBe(true);
    });

    it('FallingState 应该能获取新棋子信息', () => {
      machine.start();

      // 切换到 FallingState
      const fallingState = new FallingState();
      machine.changeState(fallingState);

      const newTiles = fallingState.getNewTiles();
      expect(Array.isArray(newTiles)).toBe(true);
    });

    it('FallingState 应该能获取下落信息', () => {
      // 创建新棋盘和引擎
      const testBoard = new Board(8, 8);
      const testEngine = new Match3Engine(testBoard);
      const testMachine = new GameStateMachine({
        engine: testEngine,
        board: testBoard,
        eventManager: EventManager.getInstance(),
      });

      testMachine.start();

      // 在棋盘上放一些棋子
      testBoard.setTile(0, 0, new Tile('t1', 0, 0, TileType.RED, 'gem_red'));
      testBoard.setTile(1, 0, new Tile('t2', 1, 0, TileType.BLUE, 'gem_blue'));

      const fallingState = new FallingState();
      testMachine.changeState(fallingState);

      // 应该能获取下落信息
      const fallingInfo = fallingState.getFallingInfo();
      expect(Array.isArray(fallingInfo)).toBe(true);

      // 应该能获取新棋子信息
      const newTiles = fallingState.getNewTiles();
      expect(Array.isArray(newTiles)).toBe(true);
    });
  });

  describe('事件系统', () => {
    it('状态切换应该发送 STATE_CHANGED 事件', () => {
      const handler = vi.fn();
      eventManager.on(GameEvents.STATE_CHANGED, handler);

      machine.start();

      expect(handler).toHaveBeenCalled();
      expect(handler).toHaveBeenCalledWith(
        expect.objectContaining({
          currentState: GameStateType.IDLE,
        })
      );
    });

    it('IdleState 选择棋子应该发送 TILE_SELECTED 事件', () => {
      machine.start();

      const handler = vi.fn();
      eventManager.on(GameEvents.TILE_SELECTED, handler);

      const idleState = machine.getCurrentState() as IdleState;
      const tile = new Tile('t1', 0, 0, TileType.RED, 'gem_red');

      idleState.selectTile(machine.getContext(), tile);

      expect(handler).toHaveBeenCalled();
    });
  });

  describe('边界情况', () => {
    it('未启动时不应该更新状态', () => {
      const state = machine.getCurrentState();
      expect(state).toBeNull();

      // 不应该抛出错误
      expect(() => machine.update(16)).not.toThrow();
    });

    it('停止后应该清理状态', () => {
      machine.start();
      machine.stop();

      expect(machine.getCurrentState()).toBeNull();
      expect(machine.getCurrentStateType()).toBeNull();
    });
  });
});
