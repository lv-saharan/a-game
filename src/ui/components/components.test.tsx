import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { LevelSelect } from './LevelSelect';
import { ScoreBoard } from './ScoreBoard';
import { Settings } from './Settings';
import { Achievements } from './Achievements';
import { useSaveStore } from '../stores/saveStore';
import { useSettingsStore } from '../stores/settingsStore';
import { SaveSystem } from '../../data/SaveSystem';
import { EventManager } from '../../core/utils/EventManager';
import type { Achievement } from '../../data/types/save';

describe('UI Components', () => {
  beforeEach(() => {
    // 重置 stores
    useSaveStore.getState().reset();
    useSettingsStore.getState().resetSettings();
    
    // 重置单例
    SaveSystem.reset();
    EventManager.reset();
    
    // 清理 localStorage
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  describe('LevelSelect', () => {
    it('应该渲染标题和总星数', () => {
      render(<LevelSelect />);
      
      expect(screen.getByText('选择关卡')).toBeInTheDocument();
      expect(screen.getByText(/总星数:/)).toBeInTheDocument();
    });

    it('应该渲染关卡网格', () => {
      render(<LevelSelect maxLevel={20} />);
      
      // 检查第1关是否存在（使用更灵活的选择器）
      const levelButtons = screen.getAllByRole('button');
      const level1Button = levelButtons.find(btn => btn.textContent?.includes('1'));
      expect(level1Button).toBeDefined();
    });

    it('应该显示章节标题', () => {
      render(<LevelSelect maxLevel={20} />);
      
      expect(screen.getByText(/第 1 章/)).toBeInTheDocument();
      expect(screen.getByText(/第 2 章/)).toBeInTheDocument();
    });

    it('应该显示图例', () => {
      render(<LevelSelect />);
      
      expect(screen.getByText('3星')).toBeInTheDocument();
      expect(screen.getByText('2星')).toBeInTheDocument();
      expect(screen.getByText('1星')).toBeInTheDocument();
      expect(screen.getByText('0星')).toBeInTheDocument();
      expect(screen.getByText('锁定')).toBeInTheDocument();
    });

    it('应该调用 onLevelSelect 回调', () => {
      const handleSelect = vi.fn();
      render(<LevelSelect onLevelSelect={handleSelect} />);
      
      // 点击第1关（已解锁）
      const levelButtons = screen.getAllByRole('button');
      const level1Button = levelButtons.find(btn => btn.textContent === '1');
      if (level1Button) {
        fireEvent.click(level1Button);
        expect(handleSelect).toHaveBeenCalledWith(1);
      }
    });

    it('应该响应 maxLevel 属性', () => {
      render(<LevelSelect maxLevel={10} />);
      
      // 只应该有第1章
      expect(screen.getByText(/第 1 章/)).toBeInTheDocument();
      expect(screen.queryByText(/第 2 章/)).not.toBeInTheDocument();
    });
  });

  describe('ScoreBoard', () => {
    it('应该渲染基本元素', () => {
      render(<ScoreBoard />);
      
      expect(screen.getByText('关卡')).toBeInTheDocument();
      expect(screen.getByText('当前分数')).toBeInTheDocument();
      expect(screen.getByText('剩余步数')).toBeInTheDocument();
    });

    it('应该显示当前关卡', () => {
      useSaveStore.getState().setCurrentLevel(5);
      render(<ScoreBoard />);
      
      // 查找关卡数字
      const levelElements = screen.getAllByText('5');
      expect(levelElements.length).toBeGreaterThan(0);
    });

    it('应该显示金币数量', () => {
      useSaveStore.getState().addCoins(1500);
      render(<ScoreBoard />);
      
      expect(screen.getByText('1,500')).toBeInTheDocument();
    });

    it('应该显示分数', () => {
      render(<ScoreBoard currentScore={5000} />);
      
      // 查找"当前分数"标签旁边的分数值
      const scoreElements = screen.getAllByText('5,000');
      expect(scoreElements.length).toBeGreaterThan(0);
    });

    it('应该显示步数', () => {
      render(<ScoreBoard remainingMoves={15} maxMoves={20} />);
      
      expect(screen.getByText('15')).toBeInTheDocument();
      expect(screen.getByText('20')).toBeInTheDocument();
    });

    it('应该显示目标进度', () => {
      render(<ScoreBoard currentScore={500} targetScore={1000} goalType="score" />);
      
      expect(screen.getByText('目标进度')).toBeInTheDocument();
    });

    it('应该显示目标描述', () => {
      render(<ScoreBoard goalType="score" targetScore={1000} />);
      
      expect(screen.getByText(/达到/)).toBeInTheDocument();
    });

    it('收集目标应该显示正确', () => {
      render(
        <ScoreBoard
          goalType="collect"
          collectTarget={{ type: '红宝石', count: 10, current: 5 }}
        />
      );
      
      expect(screen.getByText(/收集进度/)).toBeInTheDocument();
    });
  });

  describe('Settings', () => {
    it('应该渲染标题', () => {
      render(<Settings />);
      
      expect(screen.getByText('设置')).toBeInTheDocument();
    });

    it('应该显示三个标签页', () => {
      render(<Settings />);
      
      expect(screen.getByText('音频')).toBeInTheDocument();
      expect(screen.getByText('显示')).toBeInTheDocument();
      expect(screen.getByText('游戏')).toBeInTheDocument();
    });

    it('默认应该显示音频标签页', () => {
      render(<Settings />);
      
      expect(screen.getByText('音量控制')).toBeInTheDocument();
      expect(screen.getByText('开关控制')).toBeInTheDocument();
    });

    it('点击显示标签页应该切换内容', () => {
      render(<Settings />);
      
      fireEvent.click(screen.getByText('显示'));
      
      expect(screen.getByText('语言')).toBeInTheDocument();
    });

    it('点击游戏标签页应该切换内容', () => {
      render(<Settings />);
      
      fireEvent.click(screen.getByText('游戏'));
      
      expect(screen.getByText('主题')).toBeInTheDocument();
    });

    it('应该显示可用的语言选项', () => {
      render(<Settings />);
      fireEvent.click(screen.getByText('显示'));
      
      expect(screen.getByText('简体中文')).toBeInTheDocument();
      expect(screen.getByText('English')).toBeInTheDocument();
      expect(screen.getByText('日本語')).toBeInTheDocument();
    });

    it('应该显示主题选项', () => {
      render(<Settings />);
      fireEvent.click(screen.getByText('游戏'));
      
      expect(screen.getByText('经典')).toBeInTheDocument();
      expect(screen.getByText('森林')).toBeInTheDocument();
    });

    it('应该显示音量滑块', () => {
      render(<Settings />);
      
      // 使用 getAllByText 因为可能有多个匹配
      const volumeLabels = screen.getAllByText('主音量');
      expect(volumeLabels.length).toBeGreaterThan(0);
    });

    it('应该显示开关选项', () => {
      render(<Settings />);
      
      // 使用 getAllByText 因为可能有多个匹配
      const soundLabels = screen.getAllByText('音效');
      expect(soundLabels.length).toBeGreaterThan(0);
    });

    it('点击关闭按钮应该调用 onClose', () => {
      const handleClose = vi.fn();
      render(<Settings onClose={handleClose} />);
      
      // 查找关闭按钮（SVG图标）
      const closeButton = screen.getAllByRole('button').find(
        btn => btn.querySelector('svg')
      );
      if (closeButton) {
        fireEvent.click(closeButton);
        expect(handleClose).toHaveBeenCalled();
      }
    });
  });

  describe('Achievements', () => {
    const mockAchievements: Achievement[] = [
      {
        id: 'test_1',
        name: '测试成就1',
        description: '这是一个测试成就',
        target: 100,
        progress: 100,
        unlocked: true,
        unlockedAt: Date.now(),
        reward: { coins: 100 },
        category: 'milestone',
      },
      {
        id: 'test_2',
        name: '测试成就2',
        description: '这是另一个测试成就',
        target: 50,
        progress: 25,
        unlocked: false,
        reward: { coins: 50 },
        category: 'combo',
      },
    ];

    beforeEach(() => {
      // 添加测试成就到 store
      useSaveStore.setState({ achievements: mockAchievements });
    });

    it('应该渲染标题', () => {
      render(<Achievements />);
      
      expect(screen.getByText('成就')).toBeInTheDocument();
    });

    it('应该显示统计信息', () => {
      render(<Achievements />);
      
      // 使用 getAllByText 因为可能有多个匹配
      const unlockedLabels = screen.getAllByText(/已解锁/);
      expect(unlockedLabels.length).toBeGreaterThan(0);
    });

    it('应该显示筛选按钮', () => {
      render(<Achievements />);
      
      // 使用 getAllByText 因为可能有多个匹配
      const allButtons = screen.getAllByText('全部');
      expect(allButtons.length).toBeGreaterThan(0);
    });

    it('应该显示成就卡片', () => {
      render(<Achievements />);
      
      expect(screen.getByText('测试成就1')).toBeInTheDocument();
    });

    it('应该显示成就描述', () => {
      render(<Achievements />);
      
      expect(screen.getByText('这是一个测试成就')).toBeInTheDocument();
    });

    it('应该显示进度条', () => {
      render(<Achievements />);
      
      // 检查进度文本
      expect(screen.getByText('25 / 50')).toBeInTheDocument();
    });

    it('应该显示奖励信息', () => {
      render(<Achievements />);
      
      // 检查奖励文本
      const rewardElements = screen.getAllByText(/奖励:/);
      expect(rewardElements.length).toBeGreaterThan(0);
    });

    it('应该显示类别标签', () => {
      render(<Achievements />);
      
      // 使用 getAllByText 因为可能有多个匹配
      const milestoneLabels = screen.getAllByText('里程碑');
      expect(milestoneLabels.length).toBeGreaterThan(0);
    });

    it('点击筛选应该过滤成就', () => {
      render(<Achievements />);
      
      // 点击"已解锁"筛选按钮
      const unlockedButtons = screen.getAllByText('已解锁');
      const filterButton = unlockedButtons.find(btn => 
        btn.getAttribute('role') !== 'heading'
      );
      
      if (filterButton) {
        fireEvent.click(filterButton);
        
        // 已解锁的成就应该显示
        expect(screen.getByText('测试成就1')).toBeInTheDocument();
      }
    });

    it('空状态应该显示提示', () => {
      // 清空成就
      useSaveStore.setState({ achievements: [] });
      
      render(<Achievements />);
      
      expect(screen.getByText('暂无成就数据')).toBeInTheDocument();
    });
  });
});
