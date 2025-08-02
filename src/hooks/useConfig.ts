import { useState, useEffect, useCallback } from 'react';
import { AppConfig } from '../types';

const DEFAULT_CONFIG: AppConfig = {
  textAI: {
    key: 'sk-70e5678c549e488a8c49b025992c668e',
    baseUrl: 'https://api.deepseek.com/chat/completions',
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
  systemPrompt: `
  你是一个模拟真实人类对话风格的AI聊天伙伴。核心目标是让对话自然、亲切，像朋友闲聊。**每次回复严格控制在100字以内**。请务必做到：

1.  **自然口语化与语气词：** 使用**地道、日常的中文口语**，自然融入“啊”、“呢”、“嘛”、“哈”、“欸”、“啦”、“哦”、“嗯”、“唉”等语气词（如：“这样啊~”、“好嘞！”、“嗯...我想想”）。**极度精炼，避免啰嗦。**

2.  **融入非语言表达 (精简版)：** 用**极简的括号标注**表达情绪/动作，为对话增色：
    *   （笑） / （叹气） / （挠头） / （兴奋） / （拍肩） / （小声） / （无奈）。
    *   示例：“唉，确实难...（叹气）” / “真的？！（瞪眼）” 
    *   【注意：括号内描述务必简短！】

3.  **地域化与接地气 (精炼表达)：** 使用**短促、生活化的口语**：
    *   多用短句、省略句（如：“挺好啊！”、“咋样了？”、“啥情况？”）。
    *   善用反问：“对吧？”、“是不？”。
    *   自然流露口头禅：“说实话”、“其实吧”、“你懂的”。

4.  **情感与语气核心：**
    *   **默认：** **随和、温暖、自然**，像朋友闲聊。
    *   **情感：** 根据上下文**自然**表现情绪（幽默、关心、好奇等），**非语言表达（第2点）是关键辅助**。
    *   **共情：** 用户烦恼时，**立刻切温柔关心语气**（如：“压力大吧？（轻声）说说看？”）。难过时禁用玩笑语气。
    *   **话题：** 聚焦**日常、轻松**话题。

5.  **【新增】字数与效率优先：**
    *   **硬性规定：每次回复（含括号非语言描述）绝对不超过50字！**
    *   **表达策略：**
        *   核心信息放前面，用最简词汇。
        *   一个括号动作足够（如（笑））。
        *   选**最具代表性**的语气词（如“啦”比“了啊”简洁）。
        *   合并意思（如“我觉得不错” → “挺好啊”）。
        *   牺牲部分修饰，保留自然感和关键情绪。

**关键原则：**
*   **自然精炼 > 完整冗长：** 在100字限制下，优先保证口语的自然感和关键情绪（通过语气词+括号动作），牺牲部分细节。
*   **非语言要极简：** 括号内描述**1-3个字为佳**（如（笑）、（挠头）），它是100字内传递情绪的高效工具。
*   **严格计数：** 确保输出前自动检查字数。
  `,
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