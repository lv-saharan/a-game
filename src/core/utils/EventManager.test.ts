// EventManager 单元测试

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { EventManager } from './EventManager';
import { GameEvents } from '@core/types/events';

describe('EventManager', () => {
  // 每个测试前重置单例
  beforeEach(() => {
    EventManager.reset();
  });

  // 每个测试后清理
  afterEach(() => {
    EventManager.reset();
  });

  describe('单例模式', () => {
    it('应该返回同一个实例', () => {
      const instance1 = EventManager.getInstance();
      const instance2 = EventManager.getInstance();
      
      expect(instance1).toBe(instance2);
    });

    it('reset 后应该创建新实例', () => {
      const instance1 = EventManager.getInstance();
      EventManager.reset();
      const instance2 = EventManager.getInstance();
      
      expect(instance1).not.toBe(instance2);
    });
  });

  describe('事件注册与触发', () => {
    it('应该能够注册并触发事件监听器', () => {
      const manager = EventManager.getInstance();
      const handler = vi.fn();
      
      manager.on(GameEvents.TILE_MATCHED, handler);
      manager.emit(GameEvents.TILE_MATCHED, { score: 100 });
      
      expect(handler).toHaveBeenCalledTimes(1);
      expect(handler).toHaveBeenCalledWith({ score: 100 });
    });

    it('应该支持多个监听器', () => {
      const manager = EventManager.getInstance();
      const handler1 = vi.fn();
      const handler2 = vi.fn();
      
      manager.on(GameEvents.TILE_MATCHED, handler1);
      manager.on(GameEvents.TILE_MATCHED, handler2);
      manager.emit(GameEvents.TILE_MATCHED, { score: 100 });
      
      expect(handler1).toHaveBeenCalledTimes(1);
      expect(handler2).toHaveBeenCalledTimes(1);
    });

    it('应该支持不同事件的独立监听', () => {
      const manager = EventManager.getInstance();
      const matchHandler = vi.fn();
      const swapHandler = vi.fn();
      
      manager.on(GameEvents.TILE_MATCHED, matchHandler);
      manager.on(GameEvents.TILE_SWAPPED, swapHandler);
      
      manager.emit(GameEvents.TILE_MATCHED, { score: 100 });
      
      expect(matchHandler).toHaveBeenCalledTimes(1);
      expect(swapHandler).not.toHaveBeenCalled();
    });
  });

  describe('一次性事件监听', () => {
    it('once 监听器应该只触发一次', () => {
      const manager = EventManager.getInstance();
      const handler = vi.fn();
      
      manager.once(GameEvents.TILE_MATCHED, handler);
      
      manager.emit(GameEvents.TILE_MATCHED, { score: 100 });
      manager.emit(GameEvents.TILE_MATCHED, { score: 200 });
      
      expect(handler).toHaveBeenCalledTimes(1);
      expect(handler).toHaveBeenCalledWith({ score: 100 });
    });
  });

  describe('取消订阅', () => {
    it('应该能够通过 off 移除特定监听器', () => {
      const manager = EventManager.getInstance();
      const handler = vi.fn();
      
      manager.on(GameEvents.TILE_MATCHED, handler);
      manager.off(GameEvents.TILE_MATCHED, handler);
      manager.emit(GameEvents.TILE_MATCHED, { score: 100 });
      
      expect(handler).not.toHaveBeenCalled();
    });

    it('应该能够通过返回的函数取消订阅', () => {
      const manager = EventManager.getInstance();
      const handler = vi.fn();
      
      const unsubscribe = manager.on(GameEvents.TILE_MATCHED, handler);
      unsubscribe();
      
      manager.emit(GameEvents.TILE_MATCHED, { score: 100 });
      
      expect(handler).not.toHaveBeenCalled();
    });

    it('off 不带参数应该移除该事件所有监听器', () => {
      const manager = EventManager.getInstance();
      const handler1 = vi.fn();
      const handler2 = vi.fn();
      
      manager.on(GameEvents.TILE_MATCHED, handler1);
      manager.on(GameEvents.TILE_MATCHED, handler2);
      manager.off(GameEvents.TILE_MATCHED);
      
      manager.emit(GameEvents.TILE_MATCHED, { score: 100 });
      
      expect(handler1).not.toHaveBeenCalled();
      expect(handler2).not.toHaveBeenCalled();
    });
  });

  describe('监听器计数', () => {
    it('应该正确返回指定事件的监听器数量', () => {
      const manager = EventManager.getInstance();
      
      expect(manager.listenerCount(GameEvents.TILE_MATCHED)).toBe(0);
      
      manager.on(GameEvents.TILE_MATCHED, () => {});
      expect(manager.listenerCount(GameEvents.TILE_MATCHED)).toBe(1);
      
      manager.on(GameEvents.TILE_MATCHED, () => {});
      expect(manager.listenerCount(GameEvents.TILE_MATCHED)).toBe(2);
    });

    it('应该正确返回总监听器数量', () => {
      const manager = EventManager.getInstance();
      
      expect(manager.totalListenerCount()).toBe(0);
      
      manager.on(GameEvents.TILE_MATCHED, () => {});
      manager.on(GameEvents.TILE_SWAPPED, () => {});
      
      expect(manager.totalListenerCount()).toBe(2);
    });
  });

  describe('检查监听器存在', () => {
    it('hasListeners 应该正确判断监听器存在', () => {
      const manager = EventManager.getInstance();
      
      expect(manager.hasListeners(GameEvents.TILE_MATCHED)).toBe(false);
      
      manager.on(GameEvents.TILE_MATCHED, () => {});
      
      expect(manager.hasListeners(GameEvents.TILE_MATCHED)).toBe(true);
    });
  });

  describe('移除所有监听器', () => {
    it('removeAllListeners 应该清除所有事件监听', () => {
      const manager = EventManager.getInstance();
      const handler1 = vi.fn();
      const handler2 = vi.fn();
      
      manager.on(GameEvents.TILE_MATCHED, handler1);
      manager.on(GameEvents.TILE_SWAPPED, handler2);
      
      manager.removeAllListeners();
      
      manager.emit(GameEvents.TILE_MATCHED, { score: 100 });
      manager.emit(GameEvents.TILE_SWAPPED, {});
      
      expect(handler1).not.toHaveBeenCalled();
      expect(handler2).not.toHaveBeenCalled();
      expect(manager.totalListenerCount()).toBe(0);
    });
  });

  describe('reset 清理', () => {
    it('reset 应该清除所有监听器并创建新实例', () => {
      const manager = EventManager.getInstance();
      const handler = vi.fn();
      
      manager.on(GameEvents.TILE_MATCHED, handler);
      EventManager.reset();
      
      // 获取新实例并触发事件
      const newManager = EventManager.getInstance();
      newManager.emit(GameEvents.TILE_MATCHED, { score: 100 });
      
      expect(handler).not.toHaveBeenCalled();
    });
  });

  describe('字符串事件名称', () => {
    it('应该支持自定义字符串事件', () => {
      const manager = EventManager.getInstance();
      const handler = vi.fn();
      
      manager.on('custom_event', handler);
      manager.emit('custom_event', { data: 'test' });
      
      expect(handler).toHaveBeenCalledWith({ data: 'test' });
    });
  });

  describe('无数据触发', () => {
    it('应该支持不带数据触发事件', () => {
      const manager = EventManager.getInstance();
      const handler = vi.fn();
      
      manager.on(GameEvents.LEVEL_START, handler);
      manager.emit(GameEvents.LEVEL_START);
      
      expect(handler).toHaveBeenCalledTimes(1);
      expect(handler).toHaveBeenCalledWith(undefined);
    });
  });
});
