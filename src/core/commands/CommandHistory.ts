// CommandHistory - 命令历史管理
// 管理命令栈，支持撤销和重做

import type { ICommand, CommandResult } from './ICommand';

/**
 * 命令历史配置
 */
export interface CommandHistoryConfig {
  maxSize: number;  // 最大历史记录数（默认50）
}

/**
 * CommandHistory 类
 * 管理命令的执行历史，支持撤销和重做
 */
export class CommandHistory {
  // 已执行命令栈（用于撤销）
  private undoStack: ICommand[] = [];

  // 已撤销命令栈（用于重做）
  private redoStack: ICommand[] = [];

  // 配置
  private config: CommandHistoryConfig;

  constructor(config: Partial<CommandHistoryConfig> = {}) {
    this.config = {
      maxSize: config.maxSize ?? 50
    };
  }

  /**
   * 执行命令并添加到历史
   */
  execute(command: ICommand): CommandResult {
    // 检查是否可以执行
    if (!command.canExecute()) {
      return {
        success: false,
        message: 'Command cannot be executed'
      };
    }

    // 执行命令
    const result = command.execute();

    if (result.success) {
      // 添加到撤销栈
      this.undoStack.push(command);

      // 清空重做栈（新的操作会覆盖重做历史）
      this.redoStack = [];

      // 检查栈大小限制
      this.trimStack(this.undoStack);
    }

    return result;
  }

  /**
   * 撤销上一个命令
   */
  undo(): CommandResult {
    if (this.undoStack.length === 0) {
      return {
        success: false,
        message: 'Nothing to undo'
      };
    }

    // 弹出最后一个命令
    const command = this.undoStack.pop()!;

    // 检查是否可以撤销
    if (!command.canUndo()) {
      // 如果不能撤销，放回栈中
      this.undoStack.push(command);
      return {
        success: false,
        message: 'Command cannot be undone'
      };
    }

    // 执行撤销
    const result = command.undo();

    if (result.success) {
      // 添加到重做栈
      this.redoStack.push(command);
    } else {
      // 撤销失败，放回撤销栈
      this.undoStack.push(command);
    }

    return result;
  }

  /**
   * 重做上一个撤销的命令
   */
  redo(): CommandResult {
    if (this.redoStack.length === 0) {
      return {
        success: false,
        message: 'Nothing to redo'
      };
    }

    // 弹出最后一个命令
    const command = this.redoStack.pop()!;

    // 检查是否可以执行
    if (!command.canExecute()) {
      // 如果不能执行，放回栈中
      this.redoStack.push(command);
      return {
        success: false,
        message: 'Command cannot be redone'
      };
    }

    // 重新执行
    const result = command.execute();

    if (result.success) {
      // 添加回撤销栈
      this.undoStack.push(command);
    } else {
      // 执行失败，放回重做栈
      this.redoStack.push(command);
    }

    return result;
  }

  /**
   * 检查是否可以撤销
   */
  canUndo(): boolean {
    if (this.undoStack.length === 0) {
      return false;
    }
    // 检查栈顶命令是否可以撤销
    const topCommand = this.undoStack[this.undoStack.length - 1];
    return topCommand.canUndo();
  }

  /**
   * 检查是否可以重做
   */
  canRedo(): boolean {
    if (this.redoStack.length === 0) {
      return false;
    }
    // 检查栈顶命令是否可以执行
    const topCommand = this.redoStack[this.redoStack.length - 1];
    return topCommand.canExecute();
  }

  /**
   * 获取撤销栈大小
   */
  getUndoStackSize(): number {
    return this.undoStack.length;
  }

  /**
   * 获取重做栈大小
   */
  getRedoStackSize(): number {
    return this.redoStack.length;
  }

  /**
   * 获取撤销栈中的所有命令描述
   */
  getUndoDescriptions(): string[] {
    return this.undoStack
      .slice()
      .reverse()
      .map(cmd => cmd.getDescription());
  }

  /**
   * 获取重做栈中的所有命令描述
   */
  getRedoDescriptions(): string[] {
    return this.redoStack
      .slice()
      .reverse()
      .map(cmd => cmd.getDescription());
  }

  /**
   * 清空所有历史
   */
  clear(): void {
    this.undoStack = [];
    this.redoStack = [];
  }

  /**
   * 清空重做栈
   */
  clearRedo(): void {
    this.redoStack = [];
  }

  /**
   * 修剪栈大小
   */
  private trimStack(stack: ICommand[]): void {
    if (stack.length > this.config.maxSize) {
      // 移除最旧的命令（栈底）
      stack.splice(0, stack.length - this.config.maxSize);
    }
  }

  /**
   * 获取最大历史记录数
   */
  getMaxSize(): number {
    return this.config.maxSize;
  }

  /**
   * 设置最大历史记录数
   */
  setMaxSize(size: number): void {
    this.config.maxSize = size;
    // 修剪现有栈
    this.trimStack(this.undoStack);
    this.trimStack(this.redoStack);
  }
}
