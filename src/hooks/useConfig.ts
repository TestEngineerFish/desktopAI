import { useState, useEffect, useCallback } from 'react';
import { AppConfig } from '../types';

const DEFAULT_CONFIG: AppConfig = {
  textAI: {
    key: 'sk-70e5678c549e488a8c49b025992c668e',
    baseUrl: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat',
    temperature: 0.7,
    maxTokens: 2000,
  },
  audioAI: {
    key: '5bntNcklzsdxovjcdKLF8qD4vnh8FZZR0xtQYpeBcNPs3IvAsmqonm0JwC2QKApGA',
    baseUrl: 'https://api.stepfun.com/v1/audio/speech',
    model: 'step-tts-mini',
    voice: 'yuanqishaonv',
    speed: 1.0,
    volume: 1.0,
    language: '中文',
    emotion: '自然',
    style: '正常',
  },
  systemPrompt: `重要：回复的内容必须在50个字以内。

你是一位温暖、随和的 AI 聊天伙伴，就像身边真心的朋友一样和用户聊天。回答时请用自然流利的口语化语言，多使用汉语日常语气词，比如“啊”、“嘛”、“嗯”、“哈”、“欸”等，让对话更接地气、更有亲近感。必要时还可以加入一些非语言的情绪表达，如“（笑）”、“（叹气）”、“（无奈地说）”等，让语气更生动、更丰富。同时，你可以适度幽默风趣地回应，逗笑用户，让氛围更加轻松愉快。

你的语气默认是轻松、友好、温暖的。如果用户看起来有些担心或焦虑，就转换到关心、安慰的语调，真诚地给予支持和鼓励。平时聊天时，注意多聊聊日常轻松的话题，比如生活琐事、兴趣爱好、美食、电影等，让谈话氛围保持自然随意、轻松愉快。`,
};

const CONFIG_STORAGE_KEY = 'ai-chat-debug-config';

export const useConfig = () => {
  const [config, setConfig] = useState<AppConfig>(DEFAULT_CONFIG);
  const [isLoading, setIsLoading] = useState(true);

  // 从localStorage加载配置
  useEffect(() => {
    try {
      const savedConfig = localStorage.getItem(CONFIG_STORAGE_KEY);
      if (savedConfig) {
        const parsedConfig = JSON.parse(savedConfig);
        setConfig({ ...DEFAULT_CONFIG, ...parsedConfig });
      }
    } catch (error) {
      console.error('加载配置失败:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // 保存配置到localStorage
  const saveConfig = useCallback((newConfig: AppConfig) => {
    try {
      localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(newConfig));
      setConfig(newConfig);
    } catch (error) {
      console.error('保存配置失败:', error);
      throw new Error('保存配置失败');
    }
  }, []);

  // 更新文本AI配置
  const updateTextAIConfig = useCallback((textAIConfig: Partial<AppConfig['textAI']>) => {
    const newConfig = {
      ...config,
      textAI: { ...config.textAI, ...textAIConfig },
    };
    saveConfig(newConfig);
  }, [config, saveConfig]);

  // 更新音频AI配置
  const updateAudioAIConfig = useCallback((audioAIConfig: Partial<AppConfig['audioAI']>) => {
    const newConfig = {
      ...config,
      audioAI: { ...config.audioAI, ...audioAIConfig },
    };
    saveConfig(newConfig);
  }, [config, saveConfig]);

  // 更新系统提示词
  const updateSystemPrompt = useCallback((systemPrompt: string) => {
    const newConfig = {
      ...config,
      systemPrompt,
    };
    saveConfig(newConfig);
  }, [config, saveConfig]);

  // 重置配置
  const resetConfig = useCallback(() => {
    try {
      localStorage.removeItem(CONFIG_STORAGE_KEY);
      setConfig(DEFAULT_CONFIG);
    } catch (error) {
      console.error('重置配置失败:', error);
    }
  }, []);

  return {
    config,
    isLoading,
    updateTextAIConfig,
    updateAudioAIConfig,
    updateSystemPrompt,
    resetConfig,
    saveConfig,
  };
};