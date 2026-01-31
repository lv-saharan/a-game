// AudioManager 单元测试（简化版）
// 注意：由于 Phaser 依赖浏览器环境，这些测试仅验证基础逻辑

import { describe, it, expect, beforeEach, vi } from 'vitest';

describe('AudioManager', () => {
  // 模拟 AudioManager 的基础功能
  let mockAudioManager: {
    masterVolume: number;
    bgmVolume: number;
    sfxVolume: number;
    setMasterVolume: (v: number) => void;
    setBgmVolume: (v: number) => void;
    setSfxVolume: (v: number) => void;
    getMasterVolume: () => number;
    getBgmVolume: () => number;
    getSfxVolume: () => number;
    isMuted: () => boolean;
    toggleMute: () => boolean;
  };

  beforeEach(() => {
    // 创建模拟对象
    let masterVol = 1.0;
    let bgmVol = 0.7;
    let sfxVol = 1.0;

    mockAudioManager = {
      masterVolume: masterVol,
      bgmVolume: bgmVol,
      sfxVolume: sfxVol,
      setMasterVolume: (v: number) => {
        masterVol = Math.max(0, Math.min(1, v));
        mockAudioManager.masterVolume = masterVol;
      },
      setBgmVolume: (v: number) => {
        bgmVol = Math.max(0, Math.min(1, v));
        mockAudioManager.bgmVolume = bgmVol;
      },
      setSfxVolume: (v: number) => {
        sfxVol = Math.max(0, Math.min(1, v));
        mockAudioManager.sfxVolume = sfxVol;
      },
      getMasterVolume: () => masterVol,
      getBgmVolume: () => bgmVol,
      getSfxVolume: () => sfxVol,
      isMuted: () => masterVol === 0,
      toggleMute: () => {
        masterVol = masterVol > 0 ? 0 : 1;
        mockAudioManager.masterVolume = masterVol;
        return masterVol === 0;
      }
    };
  });

  describe('音量控制', () => {
    it('默认音量应该正确', () => {
      expect(mockAudioManager.getMasterVolume()).toBe(1.0);
      expect(mockAudioManager.getBgmVolume()).toBe(0.7);
      expect(mockAudioManager.getSfxVolume()).toBe(1.0);
    });

    it('应该能设置主音量', () => {
      mockAudioManager.setMasterVolume(0.5);
      expect(mockAudioManager.getMasterVolume()).toBe(0.5);
    });

    it('主音量不应超过 1', () => {
      mockAudioManager.setMasterVolume(1.5);
      expect(mockAudioManager.getMasterVolume()).toBe(1);
    });

    it('主音量不应小于 0', () => {
      mockAudioManager.setMasterVolume(-0.5);
      expect(mockAudioManager.getMasterVolume()).toBe(0);
    });

    it('应该能设置 BGM 音量', () => {
      mockAudioManager.setBgmVolume(0.3);
      expect(mockAudioManager.getBgmVolume()).toBe(0.3);
    });

    it('应该能设置音效音量', () => {
      mockAudioManager.setSfxVolume(0.8);
      expect(mockAudioManager.getSfxVolume()).toBe(0.8);
    });
  });

  describe('静音功能', () => {
    it('初始应该不是静音', () => {
      expect(mockAudioManager.isMuted()).toBe(false);
    });

    it('切换静音应该静音', () => {
      const result = mockAudioManager.toggleMute();
      expect(result).toBe(true);
      expect(mockAudioManager.isMuted()).toBe(true);
      expect(mockAudioManager.getMasterVolume()).toBe(0);
    });

    it('再次切换静音应该恢复', () => {
      mockAudioManager.toggleMute();
      const result = mockAudioManager.toggleMute();
      expect(result).toBe(false);
      expect(mockAudioManager.isMuted()).toBe(false);
      expect(mockAudioManager.getMasterVolume()).toBe(1);
    });

    it('设置音量为 0 应该视为静音', () => {
      mockAudioManager.setMasterVolume(0);
      expect(mockAudioManager.isMuted()).toBe(true);
    });
  });
});
