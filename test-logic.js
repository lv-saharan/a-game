import { Board } from '../src/core/Board';
import { TileFactory } from '../src/core/factories/TileFactory';
import { TileType } from '../src/core/types/tile';

// 创建一个简单的测试来验证游戏逻辑
const board = new Board(8, 8, new TileFactory());
board.fill();

// 模拟消除一些瓦片
console.log('=== 初始棋盘 ===');
console.log(board.toString());

// 移除一些瓦片来模拟匹配
board.removeTile(7, 0);
board.removeTile(7, 1);
board.removeTile(7, 2);

console.log('=== 消除后 ===');
console.log(board.toString());

// 应用重力
const falling = board.applyGravity();
console.log(`下落了 ${falling.length} 个瓦片`);

// 填充顶部空位
const newTiles = board.fillTopEmptySpaces();
console.log(`填充了 ${newTiles.length} 个新瓦片`);

console.log('=== 重力和填充后 ===');
console.log(board.toString());