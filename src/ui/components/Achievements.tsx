import React, { useState, useMemo } from 'react';
import { useSaveStore } from '../stores/saveStore';
import type { Achievement } from '../../data/types/save';

/**
 * Achievements 组件属性
 */
interface AchievementsProps {
  /** 自定义样式类名 */
  className?: string;
  /** 默认筛选类型 */
  defaultFilter?: 'all' | 'unlocked' | 'locked' | Achievement['category'];
}

/**
 * 成就类别配置
 */
const CATEGORY_CONFIG: Record<Achievement['category'], { label: string; color: string; icon: string }> = {
  milestone: { label: '里程碑', color: 'bg-purple-500', icon: '🏆' },
  combo: { label: '连击', color: 'bg-orange-500', icon: '⚡' },
  collection: { label: '收集', color: 'bg-green-500', icon: '💎' },
  speed: { label: '速度', color: 'bg-blue-500', icon: '⏱️' },
  perfect: { label: '完美', color: 'bg-yellow-500', icon: '⭐' },
};

/**
 * 进度条组件
 */
interface ProgressBarProps {
  current: number;
  target: number;
  unlocked: boolean;
}

const ProgressBar: React.FC<ProgressBarProps> = ({ current, target, unlocked }) => {
  const percentage = Math.min(100, (current / target) * 100);

  return (
    <div className="w-full">
      <div className="flex justify-between text-xs mb-1">
        <span className={unlocked ? 'text-green-400' : 'text-gray-400'}>
          {current.toLocaleString()} / {target.toLocaleString()}
        </span>
        <span className={unlocked ? 'text-green-400' : 'text-gray-500'}>
          {Math.round(percentage)}%
        </span>
      </div>
      <div className="w-full h-2 bg-gray-700 rounded-full overflow-hidden">
        <div
          className={`h-full transition-all duration-500 ${
            unlocked ? 'bg-green-500' : 'bg-blue-500'
          }`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};

/**
 * 成就卡片组件
 */
interface AchievementCardProps {
  achievement: Achievement;
}

const AchievementCard: React.FC<AchievementCardProps> = ({ achievement }) => {
  const category = CATEGORY_CONFIG[achievement.category];

  return (
    <div
      className={`
        relative p-4 rounded-lg transition-all duration-200
        ${achievement.unlocked ? 'bg-gray-800' : 'bg-gray-800/50'}
      `}
    >
      {/* 解锁标记 */}
      {achievement.unlocked && (
        <div className="absolute top-2 right-2">
          <span className="text-2xl">✨</span>
        </div>
      )}

      {/* 类别标签 */}
      <div className="flex items-center gap-2 mb-3">
        <span
          className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs text-white ${category.color}`}
        >
          <span>{category.icon}</span>
          <span>{category.label}</span>
        </span>
        {achievement.unlocked && achievement.unlockedAt && (
          <span className="text-xs text-gray-500">
            解锁于 {new Date(achievement.unlockedAt).toLocaleDateString()}
          </span>
        )}
      </div>

      {/* 成就信息 */}
      <h3
        className={`font-bold text-lg mb-1 ${
          achievement.unlocked ? 'text-white' : 'text-gray-400'
        }`}
      >
        {achievement.name}
      </h3>
      <p className="text-sm text-gray-400 mb-3">{achievement.description}</p>

      {/* 进度条 */}
      <ProgressBar
        current={achievement.progress}
        target={achievement.target}
        unlocked={achievement.unlocked}
      />

      {/* 奖励 */}
      {achievement.reward.coins > 0 && (
        <div className="mt-3 flex items-center gap-2">
          <span className="text-yellow-400 text-sm">
            💰 奖励: {achievement.reward.coins} 金币
          </span>
          {achievement.reward.item && (
            <span className="text-blue-400 text-sm">🎁 {achievement.reward.item}</span>
          )}
        </div>
      )}
    </div>
  );
};

/**
 * 筛选按钮组件
 */
interface FilterButtonProps {
  active: boolean;
  onClick: () => void;
  label: string;
  count?: number;
}

const FilterButton: React.FC<FilterButtonProps> = ({ active, onClick, label, count }) => (
  <button
    onClick={onClick}
    className={`
      px-4 py-2 rounded-lg font-medium text-sm transition-all duration-200
      ${active ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}
    `}
  >
    {label}
    {count !== undefined && (
      <span className={`ml-2 ${active ? 'text-blue-200' : 'text-gray-500'}`}>({count})</span>
    )}
  </button>
);

/**
 * 统计卡片组件
 */
interface StatCardProps {
  label: string;
  value: string | number;
  icon: string;
  color?: string;
}

const StatCard: React.FC<StatCardProps> = ({ label, value, icon, color = 'text-blue-400' }) => (
  <div className="bg-gray-800 rounded-lg p-4 text-center">
    <div className={`text-2xl mb-1 ${color}`}>{icon}</div>
    <div className="text-2xl font-bold text-white">{value}</div>
    <div className="text-sm text-gray-400">{label}</div>
  </div>
);

/**
 * 空状态组件
 */
const EmptyState: React.FC<{ message: string }> = ({ message }) => (
  <div className="text-center py-12">
    <div className="text-6xl mb-4">🎯</div>
    <p className="text-gray-400">{message}</p>
  </div>
);

/**
 * Achievements 组件 - 成就展示界面
 * 
 * 显示成就列表、解锁状态、进度等信息
 */
export const Achievements: React.FC<AchievementsProps> = ({
  className = '',
  defaultFilter = 'all',
}) => {
  const [filter, setFilter] = useState<'all' | 'unlocked' | 'locked' | Achievement['category']>(defaultFilter);
  const { achievements, totalStars, stats } = useSaveStore();

  // 计算统计数据
  const stats_data = useMemo(() => {
    const unlocked = achievements.filter((a) => a.unlocked).length;
    const total = achievements.length;
    const totalReward = achievements
      .filter((a) => a.unlocked)
      .reduce((sum, a) => sum + a.reward.coins, 0);

    return {
      unlocked,
      total,
      percentage: total > 0 ? Math.round((unlocked / total) * 100) : 0,
      totalReward,
    };
  }, [achievements]);

  // 筛选成就
  const filteredAchievements = useMemo(() => {
    switch (filter) {
      case 'unlocked':
        return achievements.filter((a) => a.unlocked);
      case 'locked':
        return achievements.filter((a) => !a.unlocked);
      case 'milestone':
      case 'combo':
      case 'collection':
      case 'speed':
      case 'perfect':
        return achievements.filter((a) => a.category === filter);
      default:
        return achievements;
    }
  }, [achievements, filter]);

  // 计算各类别数量
  const categoryCounts = useMemo(() => {
    return {
      all: achievements.length,
      unlocked: achievements.filter((a) => a.unlocked).length,
      locked: achievements.filter((a) => !a.unlocked).length,
      milestone: achievements.filter((a) => a.category === 'milestone').length,
      combo: achievements.filter((a) => a.category === 'combo').length,
      collection: achievements.filter((a) => a.category === 'collection').length,
      speed: achievements.filter((a) => a.category === 'speed').length,
      perfect: achievements.filter((a) => a.category === 'perfect').length,
    };
  }, [achievements]);

  // 按解锁状态和进度排序
  const sortedAchievements = useMemo(() => {
    return [...filteredAchievements].sort((a, b) => {
      // 未解锁的优先显示（更有动力完成）
      if (a.unlocked !== b.unlocked) {
        return a.unlocked ? 1 : -1;
      }
      // 然后按进度排序（接近完成的优先）
      const progressA = a.progress / a.target;
      const progressB = b.progress / b.target;
      return progressB - progressA;
    });
  }, [filteredAchievements]);

  return (
    <div className={`bg-gray-900 rounded-xl p-6 ${className}`}>
      {/* 标题 */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-white">成就</h2>
        <div className="flex items-center gap-2 text-sm">
          <span className="text-gray-400">总进度:</span>
          <div className="w-32 h-3 bg-gray-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-500"
              style={{ width: `${stats_data.percentage}%` }}
            />
          </div>
          <span className="text-white font-bold">{stats_data.percentage}%</span>
        </div>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="已解锁"
          value={`${stats_data.unlocked}/${stats_data.total}`}
          icon="🏆"
          color="text-yellow-400"
        />
        <StatCard
          label="累计奖励"
          value={stats_data.totalReward.toLocaleString()}
          icon="💰"
          color="text-yellow-400"
        />
        <StatCard
          label="总星数"
          value={totalStars}
          icon="⭐"
          color="text-yellow-400"
        />
        <StatCard
          label="最高连击"
          value={stats.maxCombo}
          icon="⚡"
          color="text-orange-400"
        />
      </div>

      {/* 筛选按钮 */}
      <div className="flex flex-wrap gap-2 mb-6">
        <FilterButton
          active={filter === 'all'}
          onClick={() => setFilter('all')}
          label="全部"
          count={categoryCounts.all}
        />
        <FilterButton
          active={filter === 'unlocked'}
          onClick={() => setFilter('unlocked')}
          label="已解锁"
          count={categoryCounts.unlocked}
        />
        <FilterButton
          active={filter === 'locked'}
          onClick={() => setFilter('locked')}
          label="未解锁"
          count={categoryCounts.locked}
        />
        <FilterButton
          active={filter === 'milestone'}
          onClick={() => setFilter('milestone')}
          label="里程碑"
          count={categoryCounts.milestone}
        />
        <FilterButton
          active={filter === 'combo'}
          onClick={() => setFilter('combo')}
          label="连击"
          count={categoryCounts.combo}
        />
        <FilterButton
          active={filter === 'collection'}
          onClick={() => setFilter('collection')}
          label="收集"
          count={categoryCounts.collection}
        />
      </div>

      {/* 成就列表 */}
      {sortedAchievements.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sortedAchievements.map((achievement) => (
            <AchievementCard key={achievement.id} achievement={achievement} />
          ))}
        </div>
      ) : (
        <EmptyState
          message={
            filter === 'locked'
              ? '太棒了！所有成就都已解锁！'
              : filter === 'unlocked'
              ? '还没有解锁任何成就，继续加油！'
              : '暂无成就数据'
          }
        />
      )}

      {/* 提示信息 */}
      <div className="mt-6 text-center text-sm text-gray-500">
        <p>完成成就可以获得金币奖励</p>
        <p className="mt-1">某些成就还会解锁特殊道具或主题</p>
      </div>
    </div>
  );
};

export default Achievements;
