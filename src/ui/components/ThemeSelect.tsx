import React, { useState, useMemo } from 'react';
import { useSettingsStore, AVAILABLE_THEMES, type ThemeId } from '../stores/settingsStore';
import { useSaveStore } from '../stores/saveStore';
import { ThemeManager } from '../../data/ThemeManager';

/**
 * ThemeSelect 组件属性
 */
interface ThemeSelectProps {
  /** 自定义样式类名 */
  className?: string;
  /** 关闭回调 */
  onClose?: () => void;
}

/**
 * 主题卡片组件
 */
interface ThemeCardProps {
  themeId: ThemeId;
  isSelected: boolean;
  isUnlocked: boolean;
  unlockProgress: number;
  totalStars: number;
  onSelect: (themeId: ThemeId) => void;
}

const ThemeCard: React.FC<ThemeCardProps> = ({
  themeId,
  isSelected,
  isUnlocked,
  unlockProgress,
  totalStars,
  onSelect,
}) => {
  const themeManager = ThemeManager.getInstance();
  const theme = themeManager.getTheme(themeId);
  
  if (!theme) return null;

  const isDefault = themeId === 'classic';
  const isEventTheme = theme.unlockRequirement.type === 'event';

  return (
    <div
      onClick={() => isUnlocked && onSelect(themeId)}
      className={`
        relative p-4 rounded-xl border-2 transition-all duration-300 cursor-pointer
        ${isSelected 
          ? 'bg-blue-900/50 border-blue-500 shadow-lg shadow-blue-500/30' 
          : isUnlocked
            ? 'bg-gray-800/50 border-gray-700 hover:border-gray-500 hover:bg-gray-800'
            : 'bg-gray-900/30 border-gray-800 opacity-70 cursor-not-allowed'
        }
      `}
    >
      {/* 选中标记 */}
      {isSelected && (
        <div className="absolute top-2 right-2">
          <span className="text-2xl">✓</span>
        </div>
      )}

      {/* 锁定标记 */}
      {!isUnlocked && !isEventTheme && (
        <div className="absolute top-2 right-2">
          <span className="text-xl">🔒</span>
        </div>
      )}

      {/* 节日标记 */}
      {isEventTheme && (
        <div className="absolute top-2 right-2">
          <span className="text-xl">🎉</span>
        </div>
      )}

      {/* 主题预览色块 */}
      <div 
        className="w-full h-24 rounded-lg mb-3 flex items-center justify-center"
        style={{ backgroundColor: theme.backgroundColor }}
      >
        <div className="flex gap-1">
          {Object.entries(theme.gemColors).slice(0, 4).map(([color, hex]) => (
            <div
              key={color}
              className="w-8 h-8 rounded-full border-2 border-white/30"
              style={{ backgroundColor: hex }}
            />
          ))}
        </div>
      </div>

      {/* 主题信息 */}
      <div className="space-y-1">
        <h3 className="text-lg font-bold text-white">
          {theme.name}
          {isDefault && (
            <span className="ml-2 text-xs text-blue-400">(默认)</span>
          )}
        </h3>
        <p className="text-sm text-gray-400">{theme.description}</p>
      </div>

      {/* 解锁进度条（未解锁时显示） */}
      {!isUnlocked && !isEventTheme && (
        <div className="mt-3">
          <div className="flex justify-between text-xs text-gray-500 mb-1">
            <span>解锁进度</span>
            <span>{unlockProgress}%</span>
          </div>
          <div className="w-full h-2 bg-gray-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-500 transition-all duration-500"
              style={{ width: `${unlockProgress}%` }}
            />
          </div>
          <p className="text-xs text-gray-500 mt-1">
            需要 {theme.unlockRequirement.type === 'stars' ? theme.unlockRequirement.stars : '-'} 星，当前 {totalStars} 星
          </p>
        </div>
      )}

      {/* 节日主题提示 */}
      {isEventTheme && (
        <div className="mt-3 text-xs text-yellow-500">
          节日限定主题
        </div>
      )}
    </div>
  );
};

/**
 * ThemeSelect 主题选择组件
 * 显示可用主题列表，支持切换和查看解锁条件
 */
export const ThemeSelect: React.FC<ThemeSelectProps> = ({ 
  className = '',
  onClose 
}) => {
  const { theme: currentTheme, setTheme } = useSettingsStore();
  const { totalStars } = useSaveStore();
  const [selectedTheme, setSelectedTheme] = useState<ThemeId>(currentTheme);
  
  const themeManager = ThemeManager.getInstance();

  // 尝试解锁主题
  const newlyUnlocked = useMemo(() => {
    return themeManager.tryUnlockThemes(totalStars);
  }, [totalStars, themeManager]);

  // 显示解锁提示
  const [showUnlockNotification, setShowUnlockNotification] = useState(false);
  
  React.useEffect(() => {
    if (newlyUnlocked.length > 0) {
      setShowUnlockNotification(true);
      const timer = setTimeout(() => setShowUnlockNotification(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [newlyUnlocked]);

  // 处理主题选择
  const handleSelectTheme = (themeId: ThemeId) => {
    if (themeManager.isThemeUnlocked(themeId)) {
      setSelectedTheme(themeId);
      // 类型断言：确保 themeId 符合 ThemeId 类型
      const validThemeId = themeId as typeof currentTheme;
      setTheme(validThemeId);
    }
  };

  // 获取主题解锁进度
  const getUnlockProgress = (themeId: ThemeId): number => {
    return themeManager.getUnlockProgress(themeId, totalStars);
  };

  return (
    <div className={`bg-gray-900 rounded-xl p-6 max-w-4xl mx-auto ${className}`}>
      {/* 标题 */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-white">主题选择</h2>
          <p className="text-gray-400 text-sm mt-1">
            当前主题: {themeManager.getCurrentTheme().name}
          </p>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            ✕
          </button>
        )}
      </div>

      {/* 解锁提示 */}
      {showUnlockNotification && newlyUnlocked.length > 0 && (
        <div className="mb-6 p-4 bg-green-900/50 border border-green-600 rounded-lg">
          <div className="flex items-center gap-2 text-green-400">
            <span className="text-2xl">🎉</span>
            <span className="font-bold">
              解锁新主题: {newlyUnlocked.map(id => themeManager.getTheme(id)?.name).join(', ')}
            </span>
          </div>
        </div>
      )}

      {/* 总星数显示 */}
      <div className="mb-6 p-4 bg-gradient-to-r from-yellow-900/20 to-orange-900/20 rounded-lg border border-yellow-500/30">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-yellow-400 text-sm">当前总星数</div>
            <div className="text-3xl font-bold text-white">
              {totalStars}
              <span className="text-lg text-gray-400 ml-1">⭐</span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-gray-400 text-sm">已解锁主题</div>
            <div className="text-xl font-bold text-white">
              {themeManager.getUnlockedThemes().length} / {AVAILABLE_THEMES.length}
            </div>
          </div>
        </div>
      </div>

      {/* 主题网格 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {AVAILABLE_THEMES.map((theme) => (
          <ThemeCard
            key={theme.id}
            themeId={theme.id as ThemeId}
            isSelected={selectedTheme === theme.id}
            isUnlocked={themeManager.isThemeUnlocked(theme.id)}
            unlockProgress={getUnlockProgress(theme.id as ThemeId)}
            totalStars={totalStars}
            onSelect={handleSelectTheme}
          />
        ))}
      </div>

      {/* 说明文字 */}
      <div className="mt-6 text-sm text-gray-500">
        <p>💡 提示：通过完成关卡获得星星来解锁更多主题</p>
        <p className="mt-1">🎉 节日主题将在特定时间段自动解锁</p>
      </div>
    </div>
  );
};

export default ThemeSelect;
