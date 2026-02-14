import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { LevelSelect } from './components/LevelSelect';
import { ScoreBoard } from './components/ScoreBoard';
import { Settings } from './components/Settings';
import { Achievements } from './components/Achievements';
import { HelpModal } from './components/HelpModal';
import { useSaveStore, initSaveStoreEventListeners } from './stores/saveStore';
import { initSettingsStoreEventListeners } from './stores/settingsStore';
import { EventManager } from '../core/utils/EventManager';
import { GameManager } from '../core/GameManager';
import { GameEvents } from '../core/types/events';

/**
 * 游戏状态类型
 */
type GameScreen = 'menu' | 'levelSelect' | 'game' | 'settings' | 'achievements';

/**
 * 主应用组件
 *
 * 集成所有 React UI 组件，管理屏幕切换和全局状态
 */
const App: React.FC = () => {
  // 当前屏幕状态
  const [currentScreen, setCurrentScreen] = useState<GameScreen>('menu');

  // 游戏状态（游戏进行中时显示）
  const [currentScore, setCurrentScore] = useState(0);
  const [remainingMoves, setRemainingMoves] = useState(20);
  const [maxMoves] = useState(20);
  const [targetScore] = useState(1000);
  const [showHelp, setShowHelp] = useState(false);

  // 从 store 获取数据
  const { currentLevel, setCurrentLevel, syncFromSaveSystem, updateLoginDate } = useSaveStore();

  // 初始化
  useEffect(() => {
    // 从 SaveSystem 同步数据
    syncFromSaveSystem();

    // 更新登录日期
    updateLoginDate();

    // 初始化事件监听
    const cleanupSaveListeners = initSaveStoreEventListeners();
    const cleanupSettingsListeners = initSettingsStoreEventListeners();

    // 监听游戏事件
    const eventManager = EventManager.getInstance();

    const unsubscribeLevelComplete = eventManager.on(GameEvents.LEVEL_COMPLETE, () => {
      setCurrentScreen('levelSelect');
    });

    const unsubscribeLevelFailed = eventManager.on(GameEvents.LEVEL_FAILED, () => {
      setCurrentScreen('levelSelect');
    });

    const unsubscribeScoreUpdate = eventManager.on(
      GameEvents.SCORE_UPDATED,
      (data: { currentScore: number; addedScore: number; targetScore: number }) => {
        setCurrentScore(data.currentScore);
      }
    );

    const unsubscribeMovesUpdate = eventManager.on(
      GameEvents.MOVES_UPDATED,
      (data: { remainingMoves: number; maxMoves: number; consumed: number }) => {
        setRemainingMoves(data.remainingMoves);
      }
    );

    // 清理函数
    return () => {
      cleanupSaveListeners();
      cleanupSettingsListeners();
      unsubscribeLevelComplete();
      unsubscribeLevelFailed();
      unsubscribeScoreUpdate();
      unsubscribeMovesUpdate();
    };
  }, [syncFromSaveSystem, updateLoginDate]);

  /**
   * 处理关卡选择
   */
  const handleLevelSelect = async (levelId: number) => {
    setCurrentLevel(levelId);
    setCurrentScore(0);
    setRemainingMoves(maxMoves);
    setCurrentScreen('game');

    // 启动关卡（通过 GameManager）
    try {
      const gameManager = GameManager.getInstance();
      const success = await gameManager.startLevel(levelId);
      if (success) {
        console.log(`[UI] Level ${levelId} started successfully`);
      } else {
        console.error(`[UI] Failed to start level ${levelId}`);
      }
    } catch (error) {
      console.error('[UI] Error starting level:', error);
    }
  };

  /**
   * 渲染主菜单
   */
  const renderMenu = () => (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-900 p-6">
      <div className="text-center mb-12">
        <h1 className="text-5xl font-bold text-white mb-4">消消乐</h1>
        <p className="text-gray-400">Match-3 Puzzle Game</p>
      </div>

      <div className="flex flex-col gap-4 w-full max-w-md">
        <button
          onClick={() => setCurrentScreen('levelSelect')}
          className="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold text-xl transition-all duration-200 hover:scale-105"
        >
          🎮 开始游戏
        </button>

        <button
          onClick={() => setCurrentScreen('achievements')}
          className="w-full py-4 bg-purple-600 hover:bg-purple-500 text-white rounded-xl font-bold text-xl transition-all duration-200 hover:scale-105"
        >
          🏆 成就
        </button>

        <button
          onClick={() => setCurrentScreen('settings')}
          className="w-full py-4 bg-gray-700 hover:bg-gray-600 text-white rounded-xl font-bold text-xl transition-all duration-200 hover:scale-105"
        >
          ⚙️ 设置
        </button>
      </div>

      <div className="mt-12 text-gray-500 text-sm">
        <p>使用 React + Phaser + TypeScript 构建</p>
      </div>
    </div>
  );

  /**
   * 渲染关卡选择界面
   */
  const renderLevelSelect = () => (
    <div className="min-h-screen bg-gray-900 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => setCurrentScreen('menu')}
            className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 19l-7-7 7-7"
              />
            </svg>
            返回
          </button>
          <h2 className="text-2xl font-bold text-white">选择关卡</h2>
          <div className="w-20" /> {/* 占位，保持居中 */}
        </div>

        <LevelSelect onLevelSelect={handleLevelSelect} maxLevel={100} />
      </div>
    </div>
  );

  /**
   * 渲染游戏界面
   */
  const renderGame = () => (
    <>
      <div
        className="absolute top-0 left-0 h-full pointer-events-none"
        style={{
          backgroundColor: 'transparent',
          width: '40%', // 只占据左侧40%区域
          maxWidth: '500px',
          zIndex: 100,
        }}
      >
        {/* 顶部导航栏 */}
        <div className="p-4 flex items-center justify-between pointer-events-auto">
          <button
            onClick={() => {
              setCurrentScreen('levelSelect');
            }}
            className="flex items-center gap-2 text-white hover:text-gray-300 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 19l-7-7 7-7"
              />
            </svg>
            退出
          </button>
          <h2 className="text-2xl font-bold text-white drop-shadow-lg">第 {currentLevel} 关</h2>
          <button
            onClick={() => setShowHelp(true)}
            className="flex items-center gap-2 text-white hover:text-yellow-300 transition-colors"
            title="游戏帮助"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </button>
        </div>

        {/* 左侧分数面板 */}
        <div className="p-4 pointer-events-auto">
          <ScoreBoard
            currentScore={currentScore}
            remainingMoves={remainingMoves}
            maxMoves={maxMoves}
            targetScore={targetScore}
            goalType="score"
          />
        </div>

        {/* 右侧60%区域完全透明，让Phaser canvas接收所有事件 */}
      </div>

      {/* 帮助弹窗 */}
      <HelpModal visible={showHelp} onClose={() => setShowHelp(false)} />
    </>
  );

  /**
   * 渲染设置界面
   */
  const renderSettings = () => (
    <div className="min-h-screen bg-gray-900 p-6">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => setCurrentScreen('menu')}
            className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 19l-7-7 7-7"
              />
            </svg>
            返回
          </button>
          <h2 className="text-2xl font-bold text-white">设置</h2>
          <div className="w-20" />
        </div>

        <Settings onClose={() => setCurrentScreen('menu')} />
      </div>
    </div>
  );

  /**
   * 渲染成就界面
   */
  const renderAchievements = () => (
    <div className="min-h-screen bg-gray-900 p-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => setCurrentScreen('menu')}
            className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 19l-7-7 7-7"
              />
            </svg>
            返回
          </button>
          <h2 className="text-2xl font-bold text-white">成就</h2>
          <div className="w-20" />
        </div>

        <Achievements />
      </div>
    </div>
  );

  /**
   * 根据当前屏幕渲染对应内容
   */
  const renderScreen = () => {
    switch (currentScreen) {
      case 'menu':
        return renderMenu();
      case 'levelSelect':
        return renderLevelSelect();
      case 'game':
        return renderGame();
      case 'settings':
        return renderSettings();
      case 'achievements':
        return renderAchievements();
      default:
        return renderMenu();
    }
  };

  return <div className="font-sans">{renderScreen()}</div>;
};

/**
 * 初始化 React UI
 *
 * 此函数由 src/main.ts 调用，用于启动 React 应用
 */
export function initReactUI(): void {
  const uiContainer = document.getElementById('ui-root');

  if (!uiContainer) {
    console.error('[React UI] ui-root container not found');
    return;
  }

  try {
    const root = createRoot(uiContainer);
    root.render(<App />);
    console.log('[React UI] Application initialized successfully');
  } catch (error) {
    console.error('[React UI] Failed to initialize:', error);
  }
}

/**
 * 导出组件供外部使用
 */
export { App };
export { LevelSelect } from './components/LevelSelect';
export { ScoreBoard } from './components/ScoreBoard';
export { Settings } from './components/Settings';
export { Achievements } from './components/Achievements';

/**
 * 导出 stores 供外部使用
 */
export { useSaveStore, initSaveStoreEventListeners } from './stores/saveStore';
export {
  useSettingsStore,
  initSettingsStoreEventListeners,
  AVAILABLE_LANGUAGES,
  AVAILABLE_THEMES,
} from './stores/settingsStore';
