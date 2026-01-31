import React from 'react';
import { useSaveStore } from '../stores/saveStore';

/**
 * LevelSelect 组件属性
 */
interface LevelSelectProps {
  /** 关卡选择回调 */
  onLevelSelect?: (levelId: number) => void;
  /** 最大显示关卡数（默认100） */
  maxLevel?: number;
  /** 每行显示的关卡数（默认10） */
  columns?: number;
  /** 自定义样式类名 */
  className?: string;
}

/**
 * 星级渲染组件
 */
const StarRating: React.FC<{ stars: number; maxStars?: number }> = ({ 
  stars, 
  maxStars = 3 
}) => {
  return (
    <div className="flex gap-0.5 justify-center">
      {Array.from({ length: maxStars }, (_, i) => (
        <span
          key={i}
          className={`text-xs ${
            i < stars ? 'text-yellow-400' : 'text-gray-400'
          }`}
        >
          ★
        </span>
      ))}
    </div>
  );
};

/**
 * 锁图标组件
 */
const LockIcon: React.FC = () => (
  <svg
    className="w-4 h-4 text-gray-500"
    fill="currentColor"
    viewBox="0 0 20 20"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      fillRule="evenodd"
      d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
      clipRule="evenodd"
    />
  </svg>
);

/**
 * 关卡按钮组件
 */
interface LevelButtonProps {
  levelId: number;
  isUnlocked: boolean;
  isCurrent: boolean;
  stars: number;
  onClick: () => void;
}

const LevelButton: React.FC<LevelButtonProps> = ({
  levelId,
  isUnlocked,
  isCurrent,
  stars,
  onClick,
}) => {
  // 根据星级确定背景色
  const getBgColor = () => {
    if (!isUnlocked) return 'bg-gray-700';
    if (isCurrent) return 'bg-blue-600 ring-2 ring-yellow-400';
    switch (stars) {
      case 3:
        return 'bg-green-600 hover:bg-green-500';
      case 2:
        return 'bg-blue-500 hover:bg-blue-400';
      case 1:
        return 'bg-yellow-500 hover:bg-yellow-400';
      default:
        return 'bg-red-500 hover:bg-red-400';
    }
  };

  return (
    <button
      onClick={onClick}
      disabled={!isUnlocked}
      className={`
        relative w-14 h-16 rounded-lg flex flex-col items-center justify-center
        transition-all duration-200 cursor-pointer
        ${getBgColor()}
        ${!isUnlocked ? 'cursor-not-allowed opacity-70' : 'hover:scale-105 hover:shadow-lg'}
        ${isCurrent ? 'shadow-lg scale-105' : ''}
      `}
    >
      {!isUnlocked ? (
        <LockIcon />
      ) : (
        <>
          <span className="text-white font-bold text-sm">{levelId}</span>
          <StarRating stars={stars} />
        </>
      )}
    </button>
  );
};

/**
 * 章节标题组件
 */
const ChapterHeader: React.FC<{ chapter: number; startLevel: number; endLevel: number }> = ({
  chapter,
  startLevel,
  endLevel,
}) => (
  <div className="col-span-full flex items-center gap-4 my-4">
    <div className="flex-1 h-px bg-gradient-to-r from-transparent via-gray-500 to-transparent" />
    <h3 className="text-gray-300 font-semibold text-sm whitespace-nowrap">
      第 {chapter} 章 ({startLevel}-{endLevel})
    </h3>
    <div className="flex-1 h-px bg-gradient-to-r from-transparent via-gray-500 to-transparent" />
  </div>
);

/**
 * LevelSelect 组件 - 关卡选择界面
 * 
 * 显示关卡网格，包含解锁状态、星级评价
 */
export const LevelSelect: React.FC<LevelSelectProps> = ({
  onLevelSelect,
  maxLevel = 100,
  columns = 10,
  className = '',
}) => {
  const {
    unlockedLevels,
    levelStars,
    currentLevel,
    totalStars,
  } = useSaveStore();

  // 处理关卡点击
  const handleLevelClick = (levelId: number) => {
    if (onLevelSelect) {
      onLevelSelect(levelId);
    }
  };

  // 生成关卡网格
  const generateLevelGrid = () => {
    const elements: React.ReactNode[] = [];
    const levelsPerChapter = 10;
    const totalChapters = Math.ceil(maxLevel / levelsPerChapter);

    for (let chapter = 1; chapter <= totalChapters; chapter++) {
      const startLevel = (chapter - 1) * levelsPerChapter + 1;
      const endLevel = Math.min(chapter * levelsPerChapter, maxLevel);

      // 添加章节标题
      elements.push(
        <ChapterHeader
          key={`chapter-${chapter}`}
          chapter={chapter}
          startLevel={startLevel}
          endLevel={endLevel}
        />
      );

      // 添加该章节的关卡按钮
      for (let levelId = startLevel; levelId <= endLevel; levelId++) {
        const isUnlocked = unlockedLevels.includes(levelId);
        const isCurrent = levelId === currentLevel;
        const stars = levelStars[levelId] || 0;

        elements.push(
          <LevelButton
            key={levelId}
            levelId={levelId}
            isUnlocked={isUnlocked}
            isCurrent={isCurrent}
            stars={stars}
            onClick={() => handleLevelClick(levelId)}
          />
        );
      }
    }

    return elements;
  };

  return (
    <div className={`bg-gray-900 rounded-xl p-6 ${className}`}>
      {/* 标题区域 */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-white">选择关卡</h2>
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <span className="text-yellow-400 text-lg">★</span>
            <span className="text-gray-300">
              总星数: <span className="text-white font-bold">{totalStars}</span>
            </span>
          </div>
          <div className="text-gray-300">
            当前: <span className="text-white font-bold">第 {currentLevel} 关</span>
          </div>
        </div>
      </div>

      {/* 图例 */}
      <div className="flex flex-wrap gap-4 mb-6 text-xs text-gray-400">
        <div className="flex items-center gap-1">
          <div className="w-4 h-4 bg-green-600 rounded" />
          <span>3星</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-4 h-4 bg-blue-500 rounded" />
          <span>2星</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-4 h-4 bg-yellow-500 rounded" />
          <span>1星</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-4 h-4 bg-red-500 rounded" />
          <span>0星</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-4 h-4 bg-blue-600 ring-1 ring-yellow-400 rounded" />
          <span>当前</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-4 h-4 bg-gray-700 rounded" />
          <span>锁定</span>
        </div>
      </div>

      {/* 关卡网格 */}
      <div
        className="grid gap-2 justify-center"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, auto))` }}
      >
        {generateLevelGrid()}
      </div>

      {/* 提示信息 */}
      <div className="mt-6 text-center text-sm text-gray-500">
        <p>点击已解锁的关卡开始游戏</p>
        <p className="mt-1">完成关卡获得星星可解锁更多关卡</p>
      </div>
    </div>
  );
};

export default LevelSelect;
