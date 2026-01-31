// 事件管理器 - 单例模式实现
// 负责游戏内所有模块间的事件通信

import { EventEmitter } from 'eventemitter3';
import type { GameEvents } from '@core/types/events';

/**
 * 事件处理器类型
 */
type EventHandler<T = unknown> = (data: T) => void;

/**
 * 事件管理器类
 * 使用单例模式确保全局唯一的事件总线
 */
export class EventManager {
  private static instance: EventManager | null = null;
  private eventBus: EventEmitter;

  /**
   * 私有构造函数，防止外部实例化
   */
  private constructor() {
    this.eventBus = new EventEmitter();
  }

  /**
   * 获取 EventManager 单例实例
   * @returns EventManager 实例
   */
  public static getInstance(): EventManager {
    if (!EventManager.instance) {
      EventManager.instance = new EventManager();
    }
    return EventManager.instance;
  }

  /**
   * 重置单例（主要用于测试）
   */
  public static reset(): void {
    if (EventManager.instance) {
      EventManager.instance.eventBus.removeAllListeners();
      EventManager.instance = null;
    }
  }

  /**
   * 注册事件监听器
   * @param event - 事件名称（GameEvents 枚举值）
   * @param handler - 事件处理函数
   * @returns 取消订阅函数
   */
  public on<T>(event: GameEvents | string, handler: EventHandler<T>): () => void {
    this.eventBus.on(event, handler);
    
    // 返回取消订阅函数
    return () => {
      this.off(event, handler);
    };
  }

  /**
   * 注册一次性事件监听器（触发后自动移除）
   * @param event - 事件名称
   * @param handler - 事件处理函数
   */
  public once<T>(event: GameEvents | string, handler: EventHandler<T>): void {
    this.eventBus.once(event, handler);
  }

  /**
   * 移除事件监听器
   * @param event - 事件名称
   * @param handler - 要移除的处理函数（可选，不提供则移除该事件所有监听器）
   */
  public off<T>(event: GameEvents | string, handler?: EventHandler<T>): void {
    if (handler) {
      this.eventBus.off(event, handler);
    } else {
      this.eventBus.removeAllListeners(event);
    }
  }

  /**
   * 触发事件
   * @param event - 事件名称
   * @param data - 事件数据（可选）
   */
  public emit<T>(event: GameEvents | string, data?: T): void {
    this.eventBus.emit(event, data);
  }

  /**
   * 获取指定事件的监听器数量
   * @param event - 事件名称
   * @returns 监听器数量
   */
  public listenerCount(event: GameEvents | string): number {
    return this.eventBus.listenerCount(event);
  }

  /**
   * 获取所有已注册事件的监听器总数
   * @returns 总监听器数量
   */
  public totalListenerCount(): number {
    // 获取所有事件名称
    const eventNames = this.eventBus.eventNames();
    let total = 0;
    
    for (const event of eventNames) {
      total += this.eventBus.listenerCount(event);
    }
    
    return total;
  }

  /**
   * 移除所有事件的监听器
   */
  public removeAllListeners(): void {
    this.eventBus.removeAllListeners();
  }

  /**
   * 检查是否有监听器注册在指定事件上
   * @param event - 事件名称
   * @returns 是否有监听器
   */
  public hasListeners(event: GameEvents | string): boolean {
    return this.eventBus.listenerCount(event) > 0;
  }
}

/**
 * 便捷函数：获取 EventManager 实例
 */
export const getEventManager = (): EventManager => EventManager.getInstance();
