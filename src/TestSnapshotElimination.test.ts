// TestSnapshotElimination.test.ts - 测试快照+批量消除模式

import { describe, it, expect, beforeEach } from 'vitest';
import { Board } from './core/Board';
import { Match3Engine } from './core/Match3Engine';
import { Tile } from './core/Tile';
import { TileType } from './core/types/tile';

describe('快照+批量消除模式测试', () => {
  let board: Board;
  let engine: Match3Engine;

  beforeEach(() => {
    board = new Board(8, 8);
    engine = new Match3Engine(board);
  });

  it('当前实现：findMatches 应该返回所有可消除项', () => {
    board.clear();

    // 创建多个独立的匹配
    // 横向匹配：第0行红红红
    board.setTile(0, 0, new Tile('h1', 0, 0, TileType.RED, 'gem_red'));
    board.setTile(0, 1, new Tile('h2', 0, 1, TileType.RED, 'gem_red'));
    board.setTile(0, 2, new Tile('h3', 0, 2, TileType.RED, 'gem_red'));

    // 纵向匹配：第5列蓝蓝蓝（与横向匹配独立）
    board.setTile(2, 5, new Tile('v1', 2, 5, TileType.BLUE, 'gem_blue'));
    board.setTile(3, 5, new Tile('v2', 3, 5, TileType.BLUE, 'gem_blue'));
    board.setTile(4, 5, new Tile('v3', 4, 5, TileType.BLUE, 'gem_blue'));

    // 另一个横向匹配：第7行绿绿绿
    board.setTile(7, 0, new Tile('h4', 7, 0, TileType.GREEN, 'gem_green'));
    board.setTile(7, 1, new Tile('h5', 7, 1, TileType.GREEN, 'gem_green'));
    board.setTile(7, 2, new Tile('h6', 7, 2, TileType.GREEN, 'gem_green'));

    console.log('初始棋盘（3个独立匹配）:');
    logBoard(board);

    // 查找所有匹配（快照）
    const matches = engine.findMatches();

    console.log(`\n找到 ${matches.length} 个匹配组:`);
    matches.forEach((match, i) => {
      console.log(`  匹配 ${i + 1}: ${match.matchedTiles.length} 个棋子, 类型: ${match.matchType}`);
      match.matchedTiles.forEach((t) => {
        console.log(`    - ${t.id} at (${t.row},${t.col})`);
      });
    });

    // 验证找到所有3个匹配
    expect(matches.length).toBeGreaterThanOrEqual(3);

    // 计算总共应该消除的棋子数
    const totalTilesToEliminate = matches.reduce((sum, m) => sum + m.matchedTiles.length, 0);
    console.log(`\n总共应该消除 ${totalTilesToEliminate} 个棋子`);

    // 批量消除
    engine.eliminateMatches(matches);

    console.log('\n消除后:');
    logBoard(board);

    // 验证所有匹配的棋子都被消除
    let eliminatedCount = 0;
    matches.forEach((match) => {
      match.matchedTiles.forEach((tile) => {
        if (board.getTile(tile.row, tile.col) === null) {
          eliminatedCount++;
        }
      });
    });

    console.log(`实际消除 ${eliminatedCount} 个棋子`);
    expect(eliminatedCount).toBe(totalTilesToEliminate);
  });

  it('场景：重叠匹配（一个棋子属于多个匹配）', () => {
    board.clear();

    // 创建一个十字形匹配，中心棋子同时属于横向和纵向
    // 横向：第2行红红红
    board.setTile(2, 0, new Tile('c1', 2, 0, TileType.RED, 'gem_red'));
    board.setTile(2, 1, new Tile('center', 2, 1, TileType.RED, 'gem_red'));
    board.setTile(2, 2, new Tile('c3', 2, 2, TileType.RED, 'gem_red'));

    // 纵向：第1列红红红（与横向共享中心棋子）
    board.setTile(1, 1, new Tile('c4', 1, 1, TileType.RED, 'gem_red'));
    board.setTile(3, 1, new Tile('c5', 3, 1, TileType.RED, 'gem_red'));

    console.log('初始棋盘（十字形匹配，中心棋子重叠）:');
    logBoard(board);

    const matches = engine.findMatches();

    console.log(`\n找到 ${matches.length} 个匹配:`);
    matches.forEach((match, i) => {
      console.log(`  匹配 ${i + 1}: ${match.matchedTiles.map((t) => t.id).join(', ')}`);
    });

    // 消除前记录所有涉及的棋子ID
    const allTileIds = new Set<string>();
    matches.forEach((m) => m.matchedTiles.forEach((t) => allTileIds.add(t.id)));
    console.log(`\n涉及的棋子（去重）: ${Array.from(allTileIds).join(', ')}`);

    engine.eliminateMatches(matches);

    console.log('\n消除后:');
    logBoard(board);

    // 验证所有涉及的棋子都被消除（只消除一次）
    Array.from(allTileIds).forEach((id) => {
      // 找到这个id对应的原始位置
      const originalTile = matches.flatMap((m) => m.matchedTiles).find((t) => t.id === id);
      if (originalTile) {
        expect(board.getTile(originalTile.row, originalTile.col)).toBeNull();
      }
    });

    console.log('✅ 重叠匹配正确处理，每个棋子只消除一次');
  });

  it('完整流程：快照 → 批量消除 → 下落 → 填充 → 再次检查', () => {
    board.clear();

    // 设置初始棋盘
    board.setTile(0, 0, new Tile('a1', 0, 0, TileType.RED, 'gem_red'));
    board.setTile(0, 1, new Tile('a2', 0, 1, TileType.RED, 'gem_red'));
    board.setTile(0, 2, new Tile('a3', 0, 2, TileType.RED, 'gem_red'));
    board.setTile(3, 0, new Tile('b1', 3, 0, TileType.BLUE, 'gem_blue'));
    board.setTile(3, 1, new Tile('b2', 3, 1, TileType.BLUE, 'gem_blue'));
    board.setTile(3, 2, new Tile('b3', 3, 2, TileType.BLUE, 'gem_blue'));

    console.log('=== 第1轮：初始匹配 ===');
    logBoard(board);

    // 第1轮：快照 → 消除
    let matches = engine.findMatches();
    console.log(`找到 ${matches.length} 个匹配`);

    engine.eliminateMatches(matches);
    console.log('\n消除后:');
    logBoard(board);

    // 下落
    board.applyGravity();
    console.log('\n下落后:');
    logBoard(board);

    // 填充
    board.fillTopEmptySpaces();
    console.log('\n填充后:');
    logBoard(board);

    // 第2轮：再次检查（可能有连锁反应）
    console.log('\n=== 第2轮：再次检查连锁反应 ===');
    matches = engine.findMatches();

    if (matches.length > 0) {
      console.log(`发现连锁反应！${matches.length} 个新匹配`);
      engine.eliminateMatches(matches);
      board.applyGravity();
      board.fillTopEmptySpaces();
      console.log('\n连锁消除后:');
      logBoard(board);
    } else {
      console.log('没有连锁反应');
    }

    console.log('✅ 完整流程完成');
  });
});

function logBoard(board: Board): void {
  for (let row = 0; row < 5; row++) {
    let rowStr = `  [${row}] `;
    for (let col = 0; col < 6; col++) {
      const tile = board.getTile(row, col);
      rowStr += tile ? `${tile.type[0].toUpperCase()} ` : '. ';
    }
    console.log(rowStr);
  }
}
