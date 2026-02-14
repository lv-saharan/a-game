// DiagnoseEmptySpaces.test.ts - 诊断下落后空白位置问题
// 详细追踪每一步的数据状态

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { Board } from './core/Board';
import { Match3Engine } from './core/Match3Engine';
import { TileFactory } from './core/factories/TileFactory';
import { TileType, ObstacleType } from './core/types/tile';

describe('诊断：下落后空白位置问题', () => {
  let board: Board;
  let engine: Match3Engine;

  beforeEach(() => {
    TileFactory.reset();
    board = new Board(8, 8);
    engine = new Match3Engine(board);
  });

  afterEach(() => {
    TileFactory.reset();
  });

  // 辅助函数：打印棋盘
  function printBoard(title: string): void {
    console.log(`\n=== ${title} ===`);
    const size = board.getSize();
    for (let row = 0; row < size.rows; row++) {
      let rowStr = '';
      for (let col = 0; col < size.cols; col++) {
        const tile = board.getTile(row, col);
        if (tile?.isObstacle) {
          rowStr += '# '; // 障碍物
        } else {
          rowStr += tile ? tile.type[0].toUpperCase() + ' ' : '. ';
        }
      }
      console.log(`[${row}] ${rowStr}`);
    }
    console.log(`空位数量: ${board.getEmptyCount()}`);
  }

  // 辅助函数：创建指定类型的棋子
  function createTile(row: number, col: number, type: TileType): void {
    const factory = TileFactory.getInstance();
    board.setTile(row, col, factory.create(row, col, type));
  }

  // 辅助函数：统计棋盘空位（详细）
  function countEmptyTilesDetailed(): {
    emptyPositions: Array<{ row: number; col: number }>;
    emptyCount: number;
  } {
    const emptyPositions: Array<{ row: number; col: number }> = [];
    const size = board.getSize();
    for (let row = 0; row < size.rows; row++) {
      for (let col = 0; col < size.cols; col++) {
        const tile = board.getTile(row, col);
        if (!tile) {
          emptyPositions.push({ row, col });
        }
      }
    }
    return { emptyPositions, emptyCount: emptyPositions.length };
  }

  it('场景1：简单消除后下落填充（无障碍物）', () => {
    // 设置：Row 0-2 有 3 个红色棋子，其他位置有其他棋子
    createTile(0, 0, TileType.RED);
    createTile(0, 1, TileType.RED);
    createTile(0, 2, TileType.RED);
    createTile(1, 0, TileType.BLUE);
    createTile(1, 1, TileType.BLUE);
    createTile(1, 2, TileType.BLUE);
    createTile(2, 0, TileType.GREEN);
    createTile(2, 1, TileType.GREEN);
    createTile(2, 2, TileType.GREEN);

    // 填充剩余位置
    board.fillEmptySpaces();

    printBoard('初始棋盘');

    // 手动消除前3列第0行的棋子（模拟消除）
    board.removeTile(0, 0);
    board.removeTile(0, 1);
    board.removeTile(0, 2);

    printBoard('消除 Row 0 前3列后');

    // 执行重力
    const fallingTiles = board.applyGravity();
    console.log(`${fallingTiles.length} 个棋子下落`);

    printBoard('重力下落后');

    // 检查空位
    let { emptyCount, emptyPositions } = countEmptyTilesDetailed();
    console.log(`重力后空位: ${emptyCount}`, emptyPositions);

    // 执行填充
    const newTiles = board.fillTopEmptySpaces();
    console.log(`填充了 ${newTiles.length} 个新棋子`);

    printBoard('fillTopEmptySpaces 后');

    // 最终检查
    ({ emptyCount, emptyPositions } = countEmptyTilesDetailed());
    console.log(`最终空位: ${emptyCount}`, emptyPositions);

    // 关键断言：不应该有空位
    expect(emptyCount).toBe(0);
    expect(board.isFull()).toBe(true);
  });

  it('场景2：整列消除后填充', () => {
    // 设置：整列都是红色
    for (let row = 0; row < 8; row++) {
      createTile(row, 0, TileType.RED);
      createTile(row, 1, TileType.RED);
      createTile(row, 2, TileType.RED);
    }

    // 其他列填充随机
    for (let row = 0; row < 8; row++) {
      for (let col = 3; col < 8; col++) {
        if (!board.getTile(row, col)) {
          createTile(row, col, TileType.BLUE);
        }
      }
    }

    printBoard('初始棋盘（整列红色）');

    // 消除第一列的所有红色（模拟整列消除）
    for (let row = 0; row < 8; row++) {
      board.removeTile(row, 0);
    }

    printBoard('整列消除后');

    // 重力
    const fallingTiles = board.applyGravity();
    console.log(`${fallingTiles.length} 个棋子下落`);

    printBoard('重力后');

    // 第一次填充
    let newTiles = board.fillTopEmptySpaces();
    console.log(`第一次填充: ${newTiles.length} 个棋子`);

    printBoard('第一次填充后');

    // 检查是否还有空位
    let { emptyCount, emptyPositions } = countEmptyTilesDetailed();
    console.log(`空位: ${emptyCount}`, emptyPositions);

    // 如果还有空位，继续填充
    let attempts = 0;
    while (emptyCount > 0 && attempts < 10) {
      newTiles = board.fillTopEmptySpaces();
      console.log(`第 ${attempts + 2} 次填充: ${newTiles.length} 个棋子`);
      ({ emptyCount, emptyPositions } = countEmptyTilesDetailed());
      attempts++;
    }

    printBoard('最终状态');

    expect(board.getEmptyCount()).toBe(0);
  });

  it('场景3：模拟完整游戏流程（消除-下落-填充）', () => {
    // 使用 fillWithoutMatches 初始化
    board.fillWithoutMatches();

    printBoard('初始无匹配棋盘');

    // 验证初始无匹配
    let matches = engine.findMatches();
    expect(matches.length).toBe(0);

    // 手动创建一个匹配：交换两个棋子
    const tile1 = board.getTile(0, 0);

    if (tile1) {
      // 设置 Row 0 的前三个为相同类型
      const targetType = tile1.type;
      createTile(0, 0, targetType);
      createTile(0, 1, targetType);
      createTile(0, 2, targetType);

      printBoard('创建匹配后');

      // 检测匹配
      matches = engine.findMatches();
      console.log(`检测到 ${matches.length} 个匹配`);

      if (matches.length > 0) {
        // 使用 matchedTiles 属性
        for (const match of matches) {
          for (const tile of match.matchedTiles) {
            const pos = tile.getPosition();
            board.removeTile(pos.row, pos.col);
          }
        }

        printBoard('消除后');

        // 重力
        board.applyGravity();
        printBoard('重力后');

        // 填充
        board.fillTopEmptySpaces();
        printBoard('填充后');

        // 最终检查
        const { emptyCount, emptyPositions } = countEmptyTilesDetailed();
        console.log(`最终空位: ${emptyCount}`, emptyPositions);
        expect(emptyCount).toBe(0);
      }
    }
  });

  it('场景4：诊断 fillTopEmptySpaces 的具体行为', () => {
    // 清空并设置测试场景
    board.clear();

    // 消除场景：
    // Row 0-2: Y Y Y ...
    // Row 3: G G G ... (将被消除)
    // Row 4: B B B ...
    // Row 5: R R R ... (将被消除)
    // Row 6-7: P P P ...

    for (let col = 0; col < 3; col++) {
      createTile(0, col, TileType.YELLOW);
      createTile(1, col, TileType.YELLOW);
      createTile(2, col, TileType.YELLOW);
      createTile(3, col, TileType.GREEN);
      createTile(4, col, TileType.BLUE);
      createTile(5, col, TileType.RED);
      createTile(6, col, TileType.PURPLE);
      createTile(7, col, TileType.ORANGE);
    }

    printBoard('消除前');

    // 模拟消除 Row 3 和 Row 5
    for (let col = 0; col < 3; col++) {
      board.removeTile(3, col);
      board.removeTile(5, col);
    }

    printBoard('消除 Row 3 和 Row 5 后');

    // 重力
    const fallingTiles = board.applyGravity();
    console.log(`下落的棋子: ${fallingTiles.length}`);
    for (const ft of fallingTiles) {
      console.log(`  从 (${ft.fromRow},${ft.tile.col}) 到 (${ft.toRow},${ft.tile.col})`);
    }

    printBoard('重力后');

    // 填充
    const newTiles = board.fillTopEmptySpaces();
    console.log(`填充的棋子: ${newTiles.length}`);

    printBoard('填充后');

    const { emptyCount, emptyPositions } = countEmptyTilesDetailed();
    console.log(`空位: ${emptyCount}`, emptyPositions);

    expect(emptyCount).toBe(0);
  });

  it('场景5：有障碍物时的下落和填充', () => {
    // 设置障碍物在 Row 4
    board.addObstacle(4, 0, ObstacleType.ICE, 1);
    board.addObstacle(4, 1, ObstacleType.ICE, 1);

    // 障碍物上方和下方都有棋子
    for (let col = 0; col < 2; col++) {
      createTile(0, col, TileType.RED);
      createTile(1, col, TileType.BLUE);
      createTile(2, col, TileType.GREEN);
      createTile(3, col, TileType.YELLOW);
      // Row 4 是障碍物
      createTile(5, col, TileType.PURPLE);
      createTile(6, col, TileType.ORANGE);
      createTile(7, col, TileType.RED);
    }

    printBoard('有障碍物的初始状态');

    // 消除 Row 1-2
    for (let col = 0; col < 2; col++) {
      board.removeTile(1, col);
      board.removeTile(2, col);
    }

    printBoard('消除障碍物上方的棋子后');

    // 重力
    const fallingTiles = board.applyGravity();
    console.log(`下落的棋子: ${fallingTiles.length}`);

    printBoard('重力后');

    // 填充
    const newTiles = board.fillTopEmptySpaces();
    console.log(`填充的棋子: ${newTiles.length}`);

    printBoard('填充后');

    // 检查空位 - 注意：障碍物位置不算空位
    const { emptyCount, emptyPositions } = countEmptyTilesDetailed();
    console.log(`空位数量: ${emptyCount}`, emptyPositions);

    // 验证所有非障碍物位置都有棋子
    for (const pos of emptyPositions) {
      const obstacle = board.getObstacle(pos.row, pos.col);
      if (!obstacle) {
        console.error(`空位在 (${pos.row}, ${pos.col})，但不是障碍物！`);
      }
    }

    // 非障碍物位置不应该有空位
    expect(emptyCount).toBe(0);
  });

  it('场景6：关键测试 - 验证 fillTopEmptySpaces 是否填充所有空位', () => {
    // 设置一个可能导致 fillTopEmptySpaces 失败的场景
    // 关键问题：fillTopEmptySpaces 只填充顶部连续的空位

    // 场景：中间有空位
    board.clear();

    // 设置：
    // Row 0: R R R (有棋子)
    // Row 1: . . . (空)
    // Row 2: . . . (空)
    // Row 3: B B B (有棋子)
    // Row 4-7: G G G (有棋子)

    for (let col = 0; col < 3; col++) {
      createTile(0, col, TileType.RED);
      // Row 1-2 空
      createTile(3, col, TileType.BLUE);
      createTile(4, col, TileType.GREEN);
      createTile(5, col, TileType.GREEN);
      createTile(6, col, TileType.GREEN);
      createTile(7, col, TileType.GREEN);
    }

    printBoard('中间有空位（Row 1-2）');

    // 调用 fillTopEmptySpaces
    const newTiles = board.fillTopEmptySpaces();
    console.log(`fillTopEmptySpaces 填充了 ${newTiles.length} 个棋子`);

    printBoard('fillTopEmptySpaces 后');

    const { emptyCount, emptyPositions } = countEmptyTilesDetailed();
    console.log(`空位: ${emptyCount}`, emptyPositions);

    // 这个测试会暴露问题：fillTopEmptySpaces 只填充顶部连续空位
    // Row 1-2 不会被填充因为 Row 0 有棋子！

    // 如果 emptyCount > 0，说明 fillTopEmptySpaces 有问题
    if (emptyCount > 0) {
      console.log('⚠️ fillTopEmptySpaces 没有填充所有空位！');
      console.log('这是一个 BUG：fillTopEmptySpaces 只填充段顶部连续的空位');
      console.log('如果空位不在段顶部，则不会被填充');
    }

    // 预期：这个测试当前会失败，因为 fillTopEmptySpaces 只填充顶部
    // 修复后应该通过
    expect(emptyCount).toBe(0);
  });

  it('场景7：验证重力后 fillTopEmptySpaces 是否能正确填充', () => {
    // 这是一个更现实的场景：重力后调用 fillTopEmptySpaces

    board.clear();

    // 设置完整棋盘
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        createTile(row, col, TileType.YELLOW);
      }
    }

    printBoard('完整棋盘');

    // 消除 Row 0-2 的前3列
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        board.removeTile(row, col);
      }
    }

    printBoard('消除 Row 0-2 前3列后');

    // 重力 - 棋子应该下落
    const fallingTiles = board.applyGravity();
    console.log(`下落的棋子: ${fallingTiles.length}`);

    printBoard('重力后');

    // 填充
    const newTiles = board.fillTopEmptySpaces();
    console.log(`填充的棋子: ${newTiles.length}`);

    printBoard('fillTopEmptySpaces 后');

    const { emptyCount, emptyPositions } = countEmptyTilesDetailed();
    console.log(`空位: ${emptyCount}`, emptyPositions);

    expect(emptyCount).toBe(0);
  });
});
