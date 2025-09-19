import { useState, useEffect, useCallback } from 'react';
import { AppConfig } from '../types';

const DEFAULT_CONFIG: AppConfig = {
  audioAI: {
    accessToken: 'hLl8SJsrBPPdMZJUDA1Qt-YfUZQ67hNw',
    endpoint: '/ttsws',
    voice: 'zh_female_shuangkuaisisi_moon_bigtts',
    appid: '4503124827',
  },
};

export const useConfig = () => {
  const [config, setConfig] = useState<AppConfig>(DEFAULT_CONFIG);
  const [isLoading, setIsLoading] = useState(true);

  // 初始化：直接使用内置默认配置
  useEffect(() => {
    setIsLoading(false);
  }, []);

  // 仅在内存中更新配置，不做本地持久化
  const saveConfig = useCallback((newConfig: AppConfig) => {
    setConfig(newConfig);
  }, []);

  const updateAudioAIConfig = useCallback((audioAIConfig: Partial<AppConfig['audioAI']>) => {
    const newConfig = {
      ...config,
      audioAI: { ...config.audioAI, ...audioAIConfig },
    };
    saveConfig(newConfig);
  }, [config, saveConfig]);

  const resetConfig = useCallback(() => {
    setConfig(DEFAULT_CONFIG);
  }, []);

  return {
    config,
    isLoading,
    updateAudioAIConfig,
    resetConfig,
    saveConfig,
  };
};