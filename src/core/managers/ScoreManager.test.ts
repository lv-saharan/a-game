// ScoreManager 单元测试

import { describe, it, expect, beforeEach } from 'vitest';
import { ScoreManager } from './ScoreManager';
import { EventManager } from '../utils/EventManager';
import { GameEvents } from '../types/events';
import type { Difficulty } from '../types/tile';

describe('ScoreManager', () => {
  let scoreManager: ScoreManager;
  let eventManager: EventManager;

  beforeEach(() => {
    EventManager.reset();
    ScoreManager.reset();
    scoreManager = ScoreManager.getInstance();
    eventManager = EventManager.getInstance();
  });

  describe('单例模式', () => {
    it('应该返回同一个实例', () => {
      const instance1 = ScoreManager.getInstance();
      const instance2 = ScoreManager.getInstance();
      
      expect(instance1).toBe(instance2);
    });

    it('reset 后应该创建新实例', () => {
      const instance1 = ScoreManager.getInstance();
      ScoreManager.reset();
      const instance2 = ScoreManager.getInstance();
      
      expect(instance1).not.toBe(instance2);
    });
  });

  describe('分数管理', () => {
    it('初始分数应该为 0', () => {
      expect(scoreManager.getScore()).toBe(0);
    });

    it('应该能添加分数', () => {
      scoreManager.addScore(100);
      expect(scoreManager.getScore()).toBe(100);
    });

    it('应该能累加分数', () => {
      scoreManager.addScore(100);
      scoreManager.addScore(50);
      expect(scoreManager.getScore()).toBe(150);
    });

    it('应该能重置分数', () => {
      scoreManager.addScore(100);
      scoreManager.resetScore();
      expect(scoreManager.getScore()).toBe(0);
    });

    it('应该能设置和获取目标分数', () => {
      scoreManager.setTargetScore(1000);
      expect(scoreManager.getTargetScore()).toBe(1000);
    });

    it('应该正确计算进度百分比', () => {
      scoreManager.setTargetScore(1000);
      scoreManager.addScore(500);
      expect(scoreManager.getProgressPercentage()).toBe(50);
    });

    it('进度百分比不应超过 100', () => {
      scoreManager.setTargetScore(100);
      scoreManager.addScore(200);
      expect(scoreManager.getProgressPercentage()).toBe(100);
    });

    it('应该能检查是否达到目标', () => {
      scoreManager.setTargetScore(100);
      scoreManager.addScore(50);
      expect(scoreManager.isTargetReached()).toBe(false);
      
      scoreManager.addScore(50);
      expect(scoreManager.isTargetReached()).toBe(true);
    });
  });

  describe('连击系统', () => {
    it('初始连击数应该为 0', () => {
      expect(scoreManager.getCombo()).toBe(0);
    });

    it('应该能增加连击', () => {
      scoreManager.incrementCombo();
      expect(scoreManager.getCombo()).toBe(1);
    });

    it('应该能累加连击', () => {
      scoreManager.incrementCombo();
      scoreManager.incrementCombo();
      scoreManager.incrementCombo();
      expect(scoreManager.getCombo()).toBe(3);
    });

    it('应该能重置连击', () => {
      scoreManager.incrementCombo();
      scoreManager.incrementCombo();
      scoreManager.resetCombo();
      expect(scoreManager.getCombo()).toBe(0);
    });

    it('应该记录最大连击', () => {
      scoreManager.incrementCombo();
      scoreManager.incrementCombo();
      scoreManager.incrementCombo();
      scoreManager.resetCombo();
      expect(scoreManager.getMaxCombo()).toBe(3);
    });
  });

  describe('星级计算', () => {
    it('入门难度：剩余 >30% 应该 3 星', () => {
      const stars = scoreManager.calculateStars(35, 100, 'EASY' as Difficulty);
      expect(stars).toBe(3);
    });

    it('入门难度：剩余 >15% 应该 2 星', () => {
      const stars = scoreManager.calculateStars(20, 100, 'EASY' as Difficulty);
      expect(stars).toBe(2);
    });

    it('入门难度：剩余 <15% 应该 1 星', () => {
      const stars = scoreManager.calculateStars(10, 100, 'EASY' as Difficulty);
      expect(stars).toBe(1);
    });

    it('标准难度：剩余 >50% 应该 3 星', () => {
      const stars = scoreManager.calculateStars(60, 100, 'NORMAL' as Difficulty);
      expect(stars).toBe(3);
    });

    it('标准难度：剩余 >20% 应该 2 星', () => {
      const stars = scoreManager.calculateStars(30, 100, 'NORMAL' as Difficulty);
      expect(stars).toBe(2);
    });

    it('困难难度：剩余 >40% 应该 3 星', () => {
      const stars = scoreManager.calculateStars(50, 100, 'HARD' as Difficulty);
      expect(stars).toBe(3);
    });

    it('困难难度：剩余 >25% 应该 2 星', () => {
      const stars = scoreManager.calculateStars(30, 100, 'HARD' as Difficulty);
      expect(stars).toBe(2);
    });
  });

  describe('事件系统', () => {
    it('添加分数应该触发 SCORE_UPDATED 事件', () => {
      let eventFired = false;
      eventManager.on(GameEvents.SCORE_UPDATED, () => {
        eventFired = true;
      });
      
      scoreManager.addScore(100);
      expect(eventFired).toBe(true);
    });

    it('开始连击应该触发 COMBO_STARTED 事件', () => {
      let eventFired = false;
      eventManager.on(GameEvents.COMBO_STARTED, () => {
        eventFired = true;
      });
      
      scoreManager.incrementCombo();
      expect(eventFired).toBe(true);
    });

    it('继续连击应该触发 COMBO_UPDATED 事件', () => {
      let eventFired = false;
      eventManager.on(GameEvents.COMBO_UPDATED, () => {
        eventFired = true;
      });
      
      scoreManager.incrementCombo();
      scoreManager.incrementCombo();
      expect(eventFired).toBe(true);
    });

    it('结束连击应该触发 COMBO_ENDED 事件', () => {
      let eventFired = false;
      eventManager.on(GameEvents.COMBO_ENDED, () => {
        eventFired = true;
      });
      
      scoreManager.incrementCombo();
      scoreManager.resetCombo();
      expect(eventFired).toBe(true);
    });
  });

  describe('连击倍率', () => {
    it('连击应该增加分数倍率', () => {
      scoreManager.setTargetScore(1000);
      
      // 无连击时 100 分
      scoreManager.addScore(100);
      const scoreWithoutCombo = scoreManager.getScore();
      
      scoreManager.resetScore();
      scoreManager.incrementCombo();
      
      // 1 连击时应该更多分数
      scoreManager.addScore(100);
      const scoreWithCombo = scoreManager.getScore();
      
      expect(scoreWithCombo).toBeGreaterThan(scoreWithoutCombo);
    });
  });
});
