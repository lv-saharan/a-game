import React from 'react';
import { useSaveStore } from '../stores/saveStore';

/**
 * ScoreBoard 组件属性
 */
interface ScoreBoardProps {
  /** 当前分数（来自游戏实时数据） */
  currentScore?: number;
  /** 剩余步数 */
  remainingMoves?: number;
  /** 最大步数 */
  maxMoves?: number;
  /** 关卡目标分数 */
  targetScore?: number;
  /** 关卡目标类型 */
  goalType?: 'score' | 'collect' | 'clear';
  /** 收集目标（如果目标类型是 collect） */
  collectTarget?: { type: string; count: number; current: number };
  /** 自定义样式类名 */
  className?: string;
  /** 是否显示详细统计 */
  showDetails?: boolean;
}

/**
 * 进度条组件
 */
interface ProgressBarProps {
  current: number;
  max: number;
  color?: string;
  showPercentage?: boolean;
  label?: string;
}

const ProgressBar: React.FC<ProgressBarProps> = ({
  current,
  max,
  color = 'bg-blue-500',
  showPercentage = true,
  label,
}) => {
  const percentage = Math.min(100, Math.max(0, (current / max) * 100));

  return (
    <div className="w-full">
      {label && (
        <div className="flex justify-between text-xs text-gray-400 mb-1">
          <span>{label}</span>
          {showPercentage && <span>{Math.round(percentage)}%</span>}
        </div>
      )}
      <div className="w-full h-3 bg-gray-700 rounded-full overflow-hidden">
        <div
          className={`h-full ${color} transition-all duration-500 ease-out`}
          style={{ width: `${percentage}%` }}
        />
      </div>
      <div className="flex justify-between text-xs text-gray-500 mt-1">
        <span>{current.toLocaleString()}</span>
        <span>{max.toLocaleString()}</span>
      </div>
    </div>
  );
};

/**
 * 步数指示器组件
 */
const MovesIndicator: React.FC<{ remaining: number; max: number }> = ({
  remaining,
  max,
}) => {
  const percentage = (remaining / max) * 100;
  const getColor = () => {
    if (percentage > 50) return 'text-green-400';
    if (percentage > 25) return 'text-yellow-400';
    return 'text-red-400';
  };

  return (
    <div className="flex items-center gap-2">
      <div className="flex flex-col items-center">
        <span className={`text-3xl font-bold ${getColor()}`}>{remaining}</span>
        <span className="text-xs text-gray-500">剩余步数</span>
      </div>
      <div className="h-10 w-px bg-gray-700" />
      <div className="flex flex-col items-center">
        <span className="text-xl text-gray-400">{max}</span>
        <span className="text-xs text-gray-500">总步数</span>
      </div>
    </div>
  );
};

/**
 * 金币显示组件
 */
const CoinDisplay: React.FC<{ coins: number }> = ({ coins }) => (
  <div className="flex items-center gap-2 bg-yellow-500/20 px-3 py-1.5 rounded-full">
    <svg
      className="w-5 h-5 text-yellow-400"
      fill="currentColor"
      viewBox="0 0 20 20"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" />
    </svg>
    <span className="text-yellow-400 font-bold">{coins.toLocaleString()}</span>
  </div>
);

/**
 * 星级显示组件
 */
const StarsDisplay: React.FC<{ stars: number; maxStars?: number }> = ({
  stars,
  maxStars = 3,
}) => (
  <div className="flex items-center gap-1">
    {Array.from({ length: maxStars }, (_, i) => (
      <svg
        key={i}
        className={`w-6 h-6 ${i < stars ? 'text-yellow-400' : 'text-gray-600'}`}
        fill="currentColor"
        viewBox="0 0 20 20"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
      </svg>
    ))}
  </div>
);

/**
 * ScoreBoard 组件 - 游戏分数和进度面板
 * 
 * 显示当前分数、剩余步数、目标进度等信息
 */
export const ScoreBoard: React.FC<ScoreBoardProps> = ({
  currentScore = 0,
  remainingMoves = 20,
  maxMoves = 20,
  targetScore = 1000,
  goalType = 'score',
  collectTarget,
  className = '',
  showDetails = true,
}) => {
  const { coins, totalStars, currentLevel } = useSaveStore();

  // 计算预估星级（基于剩余步数百分比）
  const calculateEstimatedStars = (): number => {
    const remainingPercentage = (remainingMoves / maxMoves) * 100;
    if (remainingPercentage > 50) return 3;
    if (remainingPercentage > 20) return 2;
    return 1;
  };

  // 获取目标类型描述
  const getGoalDescription = () => {
    switch (goalType) {
      case 'score':
        return `达到 ${targetScore.toLocaleString()} 分`;
      case 'collect':
        return collectTarget
          ? `收集 ${collectTarget.type} x${collectTarget.count}`
          : '收集指定元素';
      case 'clear':
        return '清除所有障碍物';
      default:
        return '完成关卡目标';
    }
  };

  return (
    <div className={`bg-gray-900 rounded-xl p-4 ${className}`}>
      {/* 顶部信息栏 */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-4">
          <div className="bg-gray-800 px-4 py-2 rounded-lg">
            <span className="text-gray-400 text-xs">关卡</span>
            <div className="text-xl font-bold text-white">{currentLevel}</div>
          </div>
          <CoinDisplay coins={coins} />
        </div>
        <StarsDisplay stars={calculateEstimatedStars()} />
      </div>

      {/* 分数显示 */}
      <div className="bg-gray-800 rounded-lg p-4 mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-gray-400 text-sm">当前分数</span>
          <span className="text-3xl font-bold text-white">
            {currentScore.toLocaleString()}
          </span>
        </div>
        
        {/* 目标进度条 */}
        {goalType === 'score' && (
          <ProgressBar
            current={currentScore}
            max={targetScore}
            color="bg-gradient-to-r from-blue-500 to-purple-500"
            label="目标进度"
          />
        )}

        {/* 收集目标显示 */}
        {goalType === 'collect' && collectTarget && (
          <div className="mt-3">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-gray-400">收集进度</span>
              <span className="text-white">
                {collectTarget.current} / {collectTarget.count}
              </span>
            </div>
            <ProgressBar
              current={collectTarget.current}
              max={collectTarget.count}
              color="bg-green-500"
            />
          </div>
        )}
      </div>

      {/* 步数显示 */}
      <div className="bg-gray-800 rounded-lg p-4 mb-4">
        <MovesIndicator remaining={remainingMoves} max={maxMoves} />
        
        {/* 步数警告 */}
        {remainingMoves <= 5 && remainingMoves > 0 && (
          <div className="mt-3 text-center text-yellow-400 text-sm animate-pulse">
            ⚠️ 步数不足，请谨慎操作！
          </div>
        )}
        {remainingMoves === 0 && (
          <div className="mt-3 text-center text-red-400 text-sm font-bold">
            ❌ 步数已用完
          </div>
        )}
      </div>

      {/* 详细统计 */}
      {showDetails && (
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-gray-800 rounded-lg p-3 text-center">
            <div className="text-gray-400 text-xs mb-1">目标</div>
            <div className="text-sm text-white">{getGoalDescription()}</div>
          </div>
          <div className="bg-gray-800 rounded-lg p-3 text-center">
            <div className="text-gray-400 text-xs mb-1">总星数</div>
            <div className="text-lg font-bold text-yellow-400">{totalStars} ★</div>
          </div>
        </div>
      )}

      {/* 连击提示（如果有） */}
      {currentScore > 0 && currentScore % 1000 === 0 && (
        <div className="mt-4 text-center">
          <span className="inline-block bg-gradient-to-r from-yellow-400 to-orange-500 text-gray-900 px-4 py-2 rounded-full font-bold animate-bounce">
            🎉 里程碑！{currentScore.toLocaleString()} 分！
          </span>
        </div>
      )}
    </div>
  );
};

export default ScoreBoard;
