// 命令接口定义
// 使用命令模式实现撤销/重做功能

import type { Board } from '../Board';

/**
 * 命令执行结果
 */
export interface CommandResult {
  success: boolean;
  message?: string;
}

/**
 * 命令接口
 * 所有命令必须实现此接口
 */
export interface ICommand {
  /**
   * 命令名称（用于调试和日志）
   */
  readonly name: string;

  /**
   * 执行命令
   * @returns 执行结果
   */
  execute(): CommandResult;

  /**
   * 撤销命令
   * @returns 撤销结果
   */
  undo(): CommandResult;

  /**
   * 获取命令描述（用于UI显示）
   */
  getDescription(): string;

  /**
   * 检查是否可以执行
   */
  canExecute(): boolean;

  /**
   * 检查是否可以撤销
   */
  canUndo(): boolean;
}

/**
 * 基础命令类
 * 提供通用的命令逻辑
 */
export abstract class BaseCommand implements ICommand {
  abstract readonly name: string;

  protected board: Board;
  protected executed: boolean = false;

  constructor(board: Board) {
    this.board = board;
  }

  abstract execute(): CommandResult;
  abstract undo(): CommandResult;
  abstract getDescription(): string;

  canExecute(): boolean {
    return !this.executed;
  }

  canUndo(): boolean {
    return this.executed;
  }

  /**
   * 标记为已执行
   */
  protected markExecuted(): void {
    this.executed = true;
  }

  /**
   * 标记为未执行
   */
  protected markUndone(): void {
    this.executed = false;
  }
}
