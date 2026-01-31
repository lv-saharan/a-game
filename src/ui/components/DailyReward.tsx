import React, { useState, useEffect, useCallback } from 'react';
import { useSaveStore } from '../stores/saveStore';
import { SaveSystem, DAILY_REWARDS, type DailyReward as DailyRewardConfig } from '../../data/SaveSystem';

/**
 * DailyReward 组件属性
 */
interface DailyRewardProps {
  /** 自定义样式类名 */
  className?: string;
  /** 关闭回调 */
  onClose?: () => void;
}

/**
 * 奖励项组件
 */
interface RewardItemProps {
  reward: DailyRewardConfig;
  isClaimed: boolean;
  isToday: boolean;
}

const RewardItem: React.FC<RewardItemProps> = ({ reward, isClaimed, isToday }) => {
  return (
    <div
      className={`
        relative flex flex-col items-center p-3 rounded-lg border-2 transition-all duration-300
        ${isClaimed 
          ? 'bg-green-900/30 border-green-600/50 opacity-70' 
          : isToday
            ? 'bg-yellow-900/30 border-yellow-500 shadow-lg shadow-yellow-500/20'
            : 'bg-gray-800/50 border-gray-700 opacity-50'
        }
      `}
    >
      {/* 天数标识 */}
      <div className={`
        text-xs font-bold mb-2 px-2 py-0.5 rounded-full
        ${isClaimed 
          ? 'bg-green-600 text-white' 
          : isToday
            ? 'bg-yellow-500 text-gray-900'
            : 'bg-gray-600 text-gray-300'
        }
      `}>
        第{reward.day}天
      </div>

      {/* 奖励图标 */}
      <div className="text-3xl mb-2">
        {reward.day === 7 ? '🎁' : reward.items ? '🎁' : '💰'}
      </div>

      {/* 金币奖励 */}
      <div className="text-yellow-400 font-bold text-sm">
        {reward.coins}金币
      </div>

      {/* 道具奖励 */}
      {reward.items && reward.items.length > 0 && (
        <div className="mt-1 text-xs text-gray-400">
          {reward.items.map(item => `${item.name}×${item.count}`).join(', ')}
        </div>
      )}

      {/* 状态标记 */}
      {isClaimed && (
        <div className="absolute top-1 right-1 text-green-400 text-lg">
          ✓
        </div>
      )}
      {isToday && !isClaimed && (
        <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-pulse" />
      )}
    </div>
  );
};

/**
 * DailyReward 每日签到组件
 * 显示签到按钮、连续天数、奖励预览
 */
export const DailyReward: React.FC<DailyRewardProps> = ({ 
  className = '',
  onClose 
}) => {
  const saveStore = useSaveStore();
  const [isCheckingIn, setIsCheckingIn] = useState(false);
  const [checkInResult, setCheckInResult] = useState<{
    success: boolean;
    message: string;
    reward?: DailyRewardConfig;
  } | null>(null);
  const [todayReward, setTodayReward] = useState<DailyRewardConfig | null>(null);
  const [canCheckIn, setCanCheckIn] = useState(false);

  const saveSystem = SaveSystem.getInstance();

  // 刷新签到状态
  const refreshStatus = useCallback(() => {
    const data = saveSystem.loadOrDefault();
    const reward = saveSystem.getTodayRewardPreview(data);
    const canCheck = saveSystem.canCheckInToday(data);
    
    setTodayReward(reward);
    setCanCheckIn(canCheck);
  }, [saveSystem]);

  // 初始加载
  useEffect(() => {
    refreshStatus();
  }, [refreshStatus]);

  // 执行签到
  const handleCheckIn = async () => {
    if (isCheckingIn || !canCheckIn) return;

    setIsCheckingIn(true);
    
    try {
      const data = saveSystem.loadOrDefault();
      const result = saveSystem.checkIn(data);
      
      setCheckInResult({
        success: result.success,
        message: result.message,
        reward: result.reward
      });

      if (result.success) {
        // 同步到 store
        saveStore.syncFromSaveSystem();
        // 刷新状态
        refreshStatus();
      }
    } catch (error) {
      setCheckInResult({
        success: false,
        message: '签到失败，请重试'
      });
    } finally {
      setIsCheckingIn(false);
    }
  };

  // 判断是否已领取某天的奖励
  const isRewardClaimed = (day: number): boolean => {
    const consecutiveDays = saveStore.daily.consecutiveDays;
    const totalClaimed = saveStore.daily.totalClaimed;
    
    // 简单逻辑：如果总领取次数 >= 天数，且连续天数 >= 当前天数
    // 实际应该根据 claimedRewards 数组中的具体日期判断
    if (consecutiveDays >= day) {
      // 检查今天是否已经签到
      const today = new Date().toISOString().split('T')[0];
      const todayRewardId = `daily_${today}`;
      
      if (day === (todayReward?.day || 0) && saveStore.daily.claimedRewards.includes(todayRewardId)) {
        return true;
      }
      
      // 对于之前的日期，根据连续天数和总领取数估算
      return totalClaimed >= day && consecutiveDays > day;
    }
    
    return false;
  };

  return (
    <div className={`bg-gray-900 rounded-xl p-6 max-w-md mx-auto ${className}`}>
      {/* 标题 */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-white">每日签到</h2>
        {onClose && (
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            ✕
          </button>
        )}
      </div>

      {/* 连续天数显示 */}
      <div className="bg-gradient-to-r from-yellow-600/20 to-orange-600/20 rounded-lg p-4 mb-6 border border-yellow-500/30">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-yellow-400 text-sm mb-1">连续签到天数</div>
            <div className="text-3xl font-bold text-white">
              {saveStore.daily.consecutiveDays}
              <span className="text-lg text-gray-400 ml-1">天</span>
            </div>
          </div>
          <div className="text-5xl">
            🔥
          </div>
        </div>
        <div className="mt-2 text-xs text-gray-400">
          累计签到 {saveStore.daily.totalClaimed} 次
        </div>
      </div>

      {/* 今日奖励预览 */}
      {todayReward && (
        <div className="mb-6">
          <div className="text-sm text-gray-400 mb-2">今日奖励</div>
          <div className="bg-gradient-to-r from-purple-600/20 to-blue-600/20 rounded-lg p-4 border border-purple-500/30">
            <div className="flex items-center">
              <div className="text-4xl mr-4">
                {todayReward.day === 7 ? '🎁' : todayReward.items ? '🎁' : '💰'}
              </div>
              <div className="flex-1">
                <div className="text-white font-bold">
                  {todayReward.description}
                </div>
                {todayReward.items && todayReward.items.length > 0 && (
                  <div className="text-sm text-gray-400 mt-1">
                    额外道具: {todayReward.items.map(item => `${item.name}×${item.count}`).join(', ')}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 7天奖励列表 */}
      <div className="mb-6">
        <div className="text-sm text-gray-400 mb-3">7天奖励循环</div>
        <div className="grid grid-cols-4 gap-2">
          {DAILY_REWARDS.map((reward) => {
            const isToday = todayReward?.day === reward.day;
            const claimed = isRewardClaimed(reward.day);
            
            return (
              <RewardItem
                key={reward.day}
                reward={reward}
                isClaimed={claimed}
                isToday={isToday}
              />
            );
          })}
        </div>
      </div>

      {/* 签到按钮 */}
      <button
        onClick={handleCheckIn}
        disabled={!canCheckIn || isCheckingIn}
        className={`
          w-full py-3 px-6 rounded-lg font-bold text-lg transition-all duration-300
          ${canCheckIn
            ? 'bg-gradient-to-r from-yellow-500 to-orange-500 text-gray-900 hover:from-yellow-400 hover:to-orange-400 shadow-lg shadow-yellow-500/30 hover:shadow-yellow-500/50'
            : 'bg-gray-700 text-gray-500 cursor-not-allowed'
          }
          ${isCheckingIn ? 'opacity-70 cursor-wait' : ''}
        `}
      >
        {isCheckingIn 
          ? '签到中...' 
          : canCheckIn 
            ? '立即签到' 
            : '今日已签到'
        }
      </button>

      {/* 签到结果提示 */}
      {checkInResult && (
        <div className={`
          mt-4 p-3 rounded-lg text-center
          ${checkInResult.success 
            ? 'bg-green-900/50 border border-green-600 text-green-400' 
            : 'bg-red-900/50 border border-red-600 text-red-400'
          }
        `}>
          {checkInResult.message}
          {checkInResult.success && checkInResult.reward && (
            <div className="mt-2 text-sm">
              获得: {checkInResult.reward.coins}金币
              {checkInResult.reward.items && checkInResult.reward.items.length > 0 && (
                <span className="ml-2">
                  + {checkInResult.reward.items.map(item => `${item.name}×${item.count}`).join(', ')}
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* 说明文字 */}
      <div className="mt-4 text-xs text-gray-500 text-center">
        连续签到可获得更多奖励，断签后将重新计算天数
      </div>
    </div>
  );
};

export default DailyReward;
