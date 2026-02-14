import React from 'react';

/**
 * HelpModal 组件属性
 */
interface HelpModalProps {
  /** 是否显示 */
  visible: boolean;
  /** 关闭回调 */
  onClose: () => void;
}

/**
 * 帮助项组件
 */
interface HelpItemProps {
  icon: string;
  title: string;
  description: string;
}

const HelpItem: React.FC<HelpItemProps> = ({ icon, title, description }) => (
  <div className="flex items-start gap-3 p-3 bg-gray-800/50 rounded-lg">
    <span className="text-2xl flex-shrink-0">{icon}</span>
    <div>
      <h4 className="text-white font-medium mb-1">{title}</h4>
      <p className="text-gray-400 text-sm">{description}</p>
    </div>
  </div>
);

/**
 * HelpModal 组件 - 游戏帮助弹窗
 *
 * 显示游戏玩法的详细说明
 */
export const HelpModal: React.FC<HelpModalProps> = ({ visible, onClose }) => {
  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-gray-900 rounded-2xl p-6 max-w-lg w-full mx-4 max-h-[80vh] overflow-y-auto shadow-2xl border border-gray-700"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 标题栏 */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <span>📖</span>
            <span>游戏帮助</span>
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors p-1"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* 基本操作 */}
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-blue-400 mb-3 flex items-center gap-2">
            <span>🎮</span> 基本操作
          </h3>
          <div className="space-y-2">
            <HelpItem
              icon="👆"
              title="选择棋子"
              description="点击一个棋子将其选中，选中的棋子会显示高亮效果"
            />
            <HelpItem
              icon="🔄"
              title="交换棋子"
              description="选中一个棋子后，点击相邻的棋子（上下左右）进行交换"
            />
            <HelpItem icon="❌" title="取消选择" description="再次点击已选中的棋子可以取消选择" />
          </div>
        </div>

        {/* 消除规则 */}
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-green-400 mb-3 flex items-center gap-2">
            <span>✨</span> 消除规则
          </h3>
          <div className="space-y-2">
            <HelpItem
              icon="3️⃣"
              title="三消匹配"
              description="将3个或更多相同颜色的棋子排成一行或一列即可消除"
            />
            <HelpItem
              icon="🔥"
              title="连锁反应"
              description="消除后棋子下落可能触发新的消除，形成连锁获得更高分数"
            />
            <HelpItem
              icon="⭐"
              title="得分规则"
              description="每个消除的棋子基础得10分，连击可获得额外倍数加成"
            />
          </div>
        </div>

        {/* 特殊棋子 */}
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-purple-400 mb-3 flex items-center gap-2">
            <span>💎</span> 特殊棋子
          </h3>
          <div className="space-y-2">
            <HelpItem
              icon="💥"
              title="炸弹（4消）"
              description="消除4个相同棋子生成炸弹，点击可消除周围一圈棋子"
            />
            <HelpItem
              icon="⚡"
              title="闪电（L/T形）"
              description="L形或T形消除生成闪电，可消除一整行或一整列"
            />
            <HelpItem
              icon="🌈"
              title="彩虹（5消）"
              description="消除5个相同棋子生成彩虹，可与任意颜色交换消除该颜色所有棋子"
            />
          </div>
        </div>

        {/* 障碍物 */}
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-orange-400 mb-3 flex items-center gap-2">
            <span>🧊</span> 障碍物
          </h3>
          <div className="space-y-2">
            <HelpItem icon="❄️" title="冰块" description="需要消除冰块下方的棋子1次才能破除" />
            <HelpItem icon="🪨" title="石头" description="需要消除相邻棋子2次才能破除" />
            <HelpItem
              icon="⛓️"
              title="锁链"
              description="被锁住的棋子无法移动，需要消除该棋子才能解锁"
            />
          </div>
        </div>

        {/* 关卡目标 */}
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-yellow-400 mb-3 flex items-center gap-2">
            <span>🎯</span> 关卡目标
          </h3>
          <div className="space-y-2">
            <HelpItem icon="📊" title="分数目标" description="在限定步数内达到目标分数即可通关" />
            <HelpItem icon="📦" title="收集目标" description="收集指定数量的特定颜色棋子" />
            <HelpItem icon="🧹" title="清除障碍" description="清除关卡中所有的障碍物" />
          </div>
        </div>

        {/* 星级评价 */}
        <div>
          <h3 className="text-lg font-semibold text-yellow-400 mb-3 flex items-center gap-2">
            <span>⭐</span> 星级评价
          </h3>
          <div className="bg-gray-800/50 rounded-lg p-4">
            <p className="text-gray-300 text-sm mb-3">根据完成关卡时剩余的步数百分比评定星级：</p>
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <span className="text-yellow-400">⭐⭐⭐</span>
                <span className="text-gray-400">剩余步数超过 50%</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-yellow-400">⭐⭐</span>
                <span className="text-gray-400">剩余步数超过 20%</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-yellow-400">⭐</span>
                <span className="text-gray-400">完成关卡</span>
              </div>
            </div>
          </div>
        </div>

        {/* 关闭按钮 */}
        <button
          onClick={onClose}
          className="w-full mt-6 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold transition-colors"
        >
          知道了
        </button>
      </div>
    </div>
  );
};

export default HelpModal;
