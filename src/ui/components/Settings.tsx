import React, { useState } from 'react';
import {
  useSettingsStore,
  AVAILABLE_LANGUAGES,
  AVAILABLE_THEMES,
  type LanguageCode,
  type ThemeId,
} from '../stores/settingsStore';
import { useSaveStore } from '../stores/saveStore';

/**
 * Settings 组件属性
 */
interface SettingsProps {
  /** 关闭设置面板回调 */
  onClose?: () => void;
  /** 自定义样式类名 */
  className?: string;
  /** 默认展开的标签页 */
  defaultTab?: 'audio' | 'display' | 'game';
}

/**
 * 开关按钮组件
 */
interface ToggleProps {
  checked: boolean;
  onChange: () => void;
  label: string;
  description?: string;
}

const Toggle: React.FC<ToggleProps> = ({ checked, onChange, label, description }) => (
  <div className="flex items-center justify-between py-3">
    <div className="flex-1">
      <div className="text-white font-medium">{label}</div>
      {description && <div className="text-gray-400 text-sm mt-0.5">{description}</div>}
    </div>
    <button
      onClick={onChange}
      className={`relative w-12 h-6 rounded-full transition-colors duration-200 ${
        checked ? 'bg-blue-500' : 'bg-gray-600'
      }`}
    >
      <span
        className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform duration-200 ${
          checked ? 'translate-x-7' : 'translate-x-1'
        }`}
      />
    </button>
  </div>
);

/**
 * 音量滑块组件
 */
interface VolumeSliderProps {
  value: number;
  onChange: (value: number) => void;
  label: string;
  icon?: React.ReactNode;
}

const VolumeSlider: React.FC<VolumeSliderProps> = ({ value, onChange, label, icon }) => (
  <div className="py-3">
    <div className="flex items-center gap-2 mb-2">
      {icon && <span className="text-gray-400">{icon}</span>}
      <span className="text-white font-medium">{label}</span>
      <span className="text-blue-400 font-bold ml-auto">{value}%</span>
    </div>
    <input
      type="range"
      min="0"
      max="100"
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
    />
  </div>
);

/**
 * 选项卡片组件
 */
interface OptionCardProps {
  selected: boolean;
  onClick: () => void;
  label: string;
  description?: string;
  disabled?: boolean;
  lockReason?: string;
}

const OptionCard: React.FC<OptionCardProps> = ({
  selected,
  onClick,
  label,
  description,
  disabled,
  lockReason,
}) => (
  <button
    onClick={onClick}
    disabled={disabled}
    className={`
      relative w-full p-3 rounded-lg text-left transition-all duration-200
      ${selected ? 'bg-blue-600 ring-2 ring-blue-400' : 'bg-gray-800 hover:bg-gray-700'}
      ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
    `}
  >
    <div className="font-medium text-white">{label}</div>
    {description && <div className="text-sm text-gray-400 mt-1">{description}</div>}
    {disabled && lockReason && (
      <div className="absolute top-2 right-2">
        <svg className="w-4 h-4 text-gray-500" fill="currentColor" viewBox="0 0 20 20">
          <path
            fillRule="evenodd"
            d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
            clipRule="evenodd"
          />
        </svg>
      </div>
    )}
    {selected && (
      <div className="absolute top-2 right-2">
        <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
          <path
            fillRule="evenodd"
            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
            clipRule="evenodd"
          />
        </svg>
      </div>
    )}
  </button>
);

/**
 * 标签页按钮组件
 */
interface TabButtonProps {
  active: boolean;
  onClick: () => void;
  label: string;
  icon?: React.ReactNode;
}

const TabButton: React.FC<TabButtonProps> = ({ active, onClick, label, icon }) => (
  <button
    onClick={onClick}
    className={`
      flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all duration-200
      ${active ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}
    `}
  >
    {icon && <span>{icon}</span>}
    <span>{label}</span>
  </button>
);

/**
 * Settings 组件 - 游戏设置面板
 * 
 * 包含音频、显示、游戏等设置选项
 */
export const Settings: React.FC<SettingsProps> = ({
  onClose,
  className = '',
  defaultTab = 'audio',
}) => {
  const [activeTab, setActiveTab] = useState<'audio' | 'display' | 'game'>(defaultTab);
  
  const {
    soundEnabled,
    musicEnabled,
    effectsEnabled,
    vibrationEnabled,
    language,
    theme,
    showHints,
    masterVolume,
    bgmVolume,
    sfxVolume,
    toggleSound,
    toggleMusic,
    toggleEffects,
    toggleVibration,
    toggleHints,
    setLanguage,
    setTheme,
    setMasterVolume,
    setBgmVolume,
    setSfxVolume,
    isThemeUnlocked,
    resetSettings,
  } = useSettingsStore();

  const { totalStars } = useSaveStore();

  // 处理重置设置
  const handleReset = () => {
    if (confirm('确定要重置所有设置为默认值吗？')) {
      resetSettings();
    }
  };

  // 音量图标
  const VolumeIcon = ({ volume }: { volume: number }) => (
    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
      {volume === 0 ? (
        <path
          fillRule="evenodd"
          d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 11H2.757c-.828 0-1.5-.672-1.5-1.5v-3c0-.828.672-1.5 1.5-1.5h1.829l3.707-5.707a1 1 0 011.09-.217zM14 8a1 1 0 011 1v2a1 1 0 01-1 1h-1a1 1 0 01-1-1V9a1 1 0 011-1h1zm4-2a1 1 0 011 1v6a1 1 0 01-1 1h-1a1 1 0 01-1-1V7a1 1 0 011-1h1z"
          clipRule="evenodd"
        />
      ) : volume < 50 ? (
        <path d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 11H2.757c-.828 0-1.5-.672-1.5-1.5v-3c0-.828.672-1.5 1.5-1.5h1.829l3.707-5.707a1 1 0 011.09-.217zM14 8a1 1 0 011 1v2a1 1 0 01-1 1h-1a1 1 0 01-1-1V9a1 1 0 011-1h1z" />
      ) : (
        <path
          fillRule="evenodd"
          d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 11H2.757c-.828 0-1.5-.672-1.5-1.5v-3c0-.828.672-1.5 1.5-1.5h1.829l3.707-5.707a1 1 0 011.09-.217zM14 8a1 1 0 011 1v2a1 1 0 01-1 1h-1a1 1 0 01-1-1V9a1 1 0 011-1h1zm4-2a1 1 0 011 1v6a1 1 0 01-1 1h-1a1 1 0 01-1-1V7a1 1 0 011-1h1z"
          clipRule="evenodd"
        />
      )}
    </svg>
  );

  return (
    <div className={`bg-gray-900 rounded-xl p-6 max-w-2xl mx-auto ${className}`}>
      {/* 标题栏 */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-white">设置</h2>
        {onClose && (
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* 标签页导航 */}
      <div className="flex gap-2 mb-6">
        <TabButton
          active={activeTab === 'audio'}
          onClick={() => setActiveTab('audio')}
          label="音频"
          icon={<VolumeIcon volume={masterVolume} />}
        />
        <TabButton
          active={activeTab === 'display'}
          onClick={() => setActiveTab('display')}
          label="显示"
          icon={
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          }
        />
        <TabButton
          active={activeTab === 'game'}
          onClick={() => setActiveTab('game')}
          label="游戏"
          icon={
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        />
      </div>

      {/* 音频设置 */}
      {activeTab === 'audio' && (
        <div className="space-y-4">
          <div className="bg-gray-800 rounded-lg p-4">
            <h3 className="text-lg font-semibold text-white mb-4">音量控制</h3>
            <VolumeSlider
              value={masterVolume}
              onChange={setMasterVolume}
              label="主音量"
              icon={<VolumeIcon volume={masterVolume} />}
            />
            <VolumeSlider
              value={bgmVolume}
              onChange={setBgmVolume}
              label="背景音乐"
              icon={
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M18 3a1 1 0 00-1.196-.98l-10 2A1 1 0 006 5v9.114A4.369 4.369 0 005 14c-1.657 0-3 .895-3 2s1.343 2 3 2 3-.895 3-2V7.82l8-1.6v5.894A4.369 4.369 0 0015 12c-1.657 0-3 .895-3 2s1.343 2 3 2 3-.895 3-2V3z" />
                </svg>
              }
            />
            <VolumeSlider
              value={sfxVolume}
              onChange={setSfxVolume}
              label="音效"
              icon={
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 11H2.757c-.828 0-1.5-.672-1.5-1.5v-3c0-.828.672-1.5 1.5-1.5h1.829l3.707-5.707a1 1 0 011.09-.217z" clipRule="evenodd" />
                </svg>
              }
            />
          </div>

          <div className="bg-gray-800 rounded-lg p-4">
            <h3 className="text-lg font-semibold text-white mb-2">开关控制</h3>
            <Toggle
              checked={soundEnabled}
              onChange={toggleSound}
              label="音效"
              description="消除、交换等操作音效"
            />
            <Toggle
              checked={musicEnabled}
              onChange={toggleMusic}
              label="背景音乐"
              description="游戏背景音乐"
            />
            <Toggle
              checked={vibrationEnabled}
              onChange={toggleVibration}
              label="震动反馈"
              description="消除时的震动反馈（仅移动端）"
            />
          </div>
        </div>
      )}

      {/* 显示设置 */}
      {activeTab === 'display' && (
        <div className="space-y-4">
          <div className="bg-gray-800 rounded-lg p-4">
            <h3 className="text-lg font-semibold text-white mb-4">语言</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {AVAILABLE_LANGUAGES.map((lang) => (
                <OptionCard
                  key={lang.code}
                  selected={language === lang.code}
                  onClick={() => setLanguage(lang.code as LanguageCode)}
                  label={lang.name}
                />
              ))}
            </div>
          </div>

          <div className="bg-gray-800 rounded-lg p-4">
            <h3 className="text-lg font-semibold text-white mb-2">特效</h3>
            <Toggle
              checked={effectsEnabled}
              onChange={toggleEffects}
              label="视觉效果"
              description="消除特效、粒子效果等"
            />
            <Toggle
              checked={showHints}
              onChange={toggleHints}
              label="显示提示"
              description="高亮显示可消除的棋子"
            />
          </div>
        </div>
      )}

      {/* 游戏设置 */}
      {activeTab === 'game' && (
        <div className="space-y-4">
          <div className="bg-gray-800 rounded-lg p-4">
            <h3 className="text-lg font-semibold text-white mb-4">主题</h3>
            <div className="text-sm text-gray-400 mb-3">
              累计获得 <span className="text-yellow-400 font-bold">{totalStars}</span> 颗星星
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {AVAILABLE_THEMES.map((themeOption) => {
                const unlocked = isThemeUnlocked(themeOption.id, totalStars);
                return (
                  <OptionCard
                    key={themeOption.id}
                    selected={theme === themeOption.id}
                    onClick={() => setTheme(themeOption.id as ThemeId)}
                    label={themeOption.name}
                    description={
                      themeOption.unlockRequirement > 0
                        ? `需要 ${themeOption.unlockRequirement} 星星`
                        : themeOption.unlockRequirement === -1
                        ? '特殊主题'
                        : '默认主题'
                    }
                    disabled={!unlocked}
                    lockReason={!unlocked ? '未解锁' : undefined}
                  />
                );
              })}
            </div>
          </div>

          <div className="bg-gray-800 rounded-lg p-4">
            <h3 className="text-lg font-semibold text-white mb-4">重置</h3>
            <button
              onClick={handleReset}
              className="w-full py-3 bg-red-600 hover:bg-red-500 text-white rounded-lg font-medium transition-colors"
            >
              重置所有设置
            </button>
            <p className="text-sm text-gray-500 mt-2">
              这将把所有设置恢复为默认值
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default Settings;
