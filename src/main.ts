// 消消乐游戏主入口
// 负责初始化 React UI 和 Phaser Game

import { createRoot } from 'react-dom/client';
import Phaser from 'phaser';

// 初始化 React UI
const uiContainer = document.getElementById('ui-root');
if (uiContainer) {
  const root = createRoot(uiContainer);
  // TODO: 渲染 React 应用
  void root;
  console.log('React UI container ready');
}

// 初始化 Phaser Game
const gameContainer = document.getElementById('phaser-root');
if (gameContainer) {
  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: gameContainer,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d2d',
    scene: [], // TODO: 添加场景
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH
    }
  };
  
  new Phaser.Game(config);
  console.log('Phaser Game initialized');
}

console.log('Match3 Game initialized successfully!');
