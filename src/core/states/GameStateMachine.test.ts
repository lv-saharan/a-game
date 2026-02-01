// GameStateMachine 单元测试

import { describe, it, expect, beforeEach, vi } from 'vitest';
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
    
    machine = new GameStateMachine({
      engine,
      board,
      eventManager
    });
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

    it('应该能手动切换状态', () => {
      machine.start();
      
      const matchingState = new MatchingState();
      machine.changeState(matchingState);
      
      expect(machine.getCurrentStateType()).toBe(GameStateType.MATCHING);
    });
  });

  describe('状态转换', () => {
    it('交换完成后应该从 IdleState 切换到 MatchingState', () => {
      machine.start();
      
      // 触发交换完成事件（需要 success: true）
      eventManager.emit(GameEvents.SWAP_COMPLETE, { success: true });
      
      expect(machine.getCurrentStateType()).toBe(GameStateType.MATCHING);
    });

    it('消除完成后应该从 MatchingState 切换到 FallingState', () => {
      machine.start();
      
      // 先切换到 MatchingState（需要 success: true）
      eventManager.emit(GameEvents.SWAP_COMPLETE, { success: true });
      expect(machine.getCurrentStateType()).toBe(GameStateType.MATCHING);
      
      // 触发消除完成事件
      eventManager.emit(GameEvents.ELIMINATE_COMPLETE, {});
      
      expect(machine.getCurrentStateType()).toBe(GameStateType.FALLING);
    });

    it('下落完成后应该触发状态转换', () => {
      machine.start();
      
      // 切换到 MatchingState（需要 success: true）
      eventManager.emit(GameEvents.SWAP_COMPLETE, { success: true });
      expect(machine.getCurrentStateType()).toBe(GameStateType.MATCHING);
      
      // 切换到 FallingState
      eventManager.emit(GameEvents.ELIMINATE_COMPLETE, {});
      expect(machine.getCurrentStateType()).toBe(GameStateType.FALLING);
      
      // 触发下落完成事件
      eventManager.emit(GameEvents.FALL_COMPLETE, {});
      
      // 验证状态发生了变化（可能回到 IdleState 或继续 MatchingState）
      const currentState = machine.getCurrentStateType();
      expect([GameStateType.IDLE, GameStateType.MATCHING]).toContain(currentState);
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
      machine.start();
      
      // 清除棋盘并创建匹配
      board.clear();
      board.setTile(0, 0, new Tile('t1', 0, 0, TileType.RED, 'gem_red'));
      board.setTile(0, 1, new Tile('t2', 0, 1, TileType.RED, 'gem_red'));
      board.setTile(0, 2, new Tile('t3', 0, 2, TileType.RED, 'gem_red'));
      
      // 切换到 MatchingState
      const matchingState = new MatchingState();
      machine.changeState(matchingState);
      
      // 检查匹配结果
      const matches = matchingState.getMatches();
      expect(matches.length).toBeGreaterThan(0);
    });

    it('MatchingState 应该报告完成状态', () => {
      machine.start();
      
      // 切换到 MatchingState（没有匹配的情况）
      const matchingState = new MatchingState();
      machine.changeState(matchingState);
      
      // 没有匹配时应该立即完成
      expect(matchingState.isComplete()).toBe(true);
    });
    
    it('MatchingState 应该能处理匹配', () => {
      // 创建新棋盘和引擎
      const testBoard = new Board(8, 8);
      const testEngine = new Match3Engine(testBoard);
      const testMachine = new GameStateMachine({
        engine: testEngine,
        board: testBoard,
        eventManager: EventManager.getInstance()
      });
      
      testMachine.start();
      
      // 创建横向3连
      testBoard.setTile(4, 0, new Tile('t1', 4, 0, TileType.RED, 'gem_red'));
      testBoard.setTile(4, 1, new Tile('t2', 4, 1, TileType.RED, 'gem_red'));
      testBoard.setTile(4, 2, new Tile('t3', 4, 2, TileType.RED, 'gem_red'));
      
      const matchingState = new MatchingState();
      testMachine.changeState(matchingState);
      
      // 验证有匹配
      expect(matchingState.getMatches().length).toBeGreaterThan(0);
      
      // 验证匹配类型正确
      const matches = matchingState.getMatches();
      expect(matches[0].matchType).toBe('normal');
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
        eventManager: EventManager.getInstance()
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
      expect(handler).toHaveBeenCalledWith(expect.objectContaining({
        currentState: GameStateType.IDLE
      }));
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
