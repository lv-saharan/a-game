# 游戏逻辑修复总结

## 修复的问题

### 1. **重力下落算法错误** ✅ [CRITICAL]
**问题**: 原算法边遍历边移动棋子，导致多棋子下落时位置计算错误
**标准算法** (参考 industry best practice):
1. 对每列分段处理（障碍物分隔）
2. 每段内：先收集所有非空棋子（从下往上）
3. 清空该段
4. 从段底部开始重新放置棋子
5. 顶部空位保持为空，等待填充新棋子

**修复**:
```typescript
// 新算法实现
for (每列) {
  // 1. 找到障碍物，将列分成多个段
  const segments = findSegmentsByObstacles();
  
  for (每段) {
    // 2. 收集该段内所有非空棋子
    const tiles = collectTilesFromSegment();
    
    // 3. 清空该段
    clearSegment();
    
    // 4. 从底部重新放置
    placeTilesFromBottom(tiles);
  }
}
```

### 2. **消融动画时序问题** ✅
**问题**: MatchingState 自己计时发出 ELIMINATE_COMPLETE，而不是等待 GameScene 动画完成
**修复**: 
- 移除 MatchingState 的 ANIMATION_DURATION 和 update() 中的计时逻辑
- 让 GameScene 的 animateElimination() 在动画完成后发出 ELIMINATE_COMPLETE
- 添加 markComplete() 方法供 GameScene 调用

### 3. **坠落动画时序问题** ✅
**问题**: FallingState 自己计时发出 FALL_COMPLETE，而不是等待 GameScene 动画完成
**修复**:
- 移除 FallingState 的 ANIMATION_DURATION 和 update() 中的计时逻辑
- 让 GameScene 的 animateFalling() 在动画完成后发出 FALL_COMPLETE
- 添加 markComplete() 方法供 GameScene 调用

### 4. **事件重复发出问题** ✅
**问题**: MatchingState 和 GameScene 都发出 ELIMINATE_COMPLETE，FallingState 和 GameScene 都发出 FALL_COMPLETE
**修复**:
- 统一由 GameScene 在动画完成后发出完成事件
- 状态机只监听事件，不主动发出

### 5. **无效交换后输入被禁用** ✅
**问题**: 无效交换后发出 SWAP_COMPLETE，状态机无条件切换到 MatchingState 导致输入被禁用
**修复**:
- 修改 SWAP_COMPLETE 事件监听，检查 success 字段
- 只在 success: true 时切换到 MatchingState
- success: false 时保持在 IdleState

### 6. **事件数据结构不匹配** ✅
**问题**: 不同组件发出的事件数据结构不一致
**修复**:
- 统一 TILE_MATCHED 事件格式: `{ matchedTiles: Array<{row, col}> }`
- 统一 TILE_FALLING 事件格式: `{ fallingTiles: Array<{tileId, from, to}> }`
- 统一 TILE_CREATED 事件格式: `{ tiles: Array<{position, tile}> }`

## 正确的游戏流程

```
1. 玩家点击两个相邻棋子
   ↓
2. GameScene 发出 TILE_SWAPPED
   ↓
3. GameStateMachine 处理交换
   - 在棋盘上交换棋子
   - 检查匹配
   - 如果有匹配: 发出 SWAP_COMPLETE (success: true)，切换到 MatchingState
   - 如果无匹配: 交换回来，发出 SWAP_COMPLETE (success: false)，保持在 IdleState
   ↓
4. MatchingState 进入
   - 查找匹配
   - 发出 TILE_MATCHED 事件
   - 等待 GameScene 动画
   ↓
5. GameScene 播放消融动画
   - animateElimination() 播放缩小淡出动画
   - 动画完成后发出 ELIMINATE_COMPLETE
   ↓
6. GameStateMachine 接收到 ELIMINATE_COMPLETE
   - 切换到 FallingState
   ↓
7. FallingState 进入
   - 调用 engine.applyGravityAndFill()
   - 发出 TILE_FALLING 事件（包含坠落信息）
   - 发出 TILE_CREATED 事件（包含新棋子信息）
   - 等待 GameScene 动画
   ↓
8. GameScene 播放坠落动画
   - animateFalling() 播放棋子下落动画
   - createNewTiles() 创建新棋子并播放入场动画
   - 动画完成后发出 FALL_COMPLETE
   ↓
9. GameStateMachine 接收到 FALL_COMPLETE
   - 检查是否还有新匹配
   - 如果有: 切换到 MatchingState（连锁反应）
   - 如果没有: 切换到 IdleState，游戏继续
```

## 关键原则

1. **动画事件由 GameScene 发出**: 只有实际播放动画的组件才知道动画何时完成
2. **状态机只负责状态转换**: 不主动发出动画完成事件，只监听并切换状态
3. **事件数据结构统一**: 确保发出和监听的事件数据结构一致
4. **无效交换不切换状态**: 保持在 IdleState，让玩家可以继续操作
