// 消消乐游戏主入口
// 负责初始化 React UI 和 Phaser Game

import './index.css'; // 导入Tailwind CSS
import { initReactUI } from './ui/main';
import Phaser from 'phaser';
import { GameScene } from './scenes/GameScene';

// 初始化 React UI
initReactUI();

// 初始化 Phaser Game
const gameContainer = document.getElementById('phaser-root');
if (gameContainer) {
  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: gameContainer,
    width: 520,
    height: 520,
    backgroundColor: '#2d2d2d',
    scene: [GameScene],
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH
    }
  };

  new Phaser.Game(config);
  console.log('[Phaser] Game initialized with GameScene');
}

console.log('Match3 Game initialized successfully!');
