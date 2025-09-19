import { useState, useEffect, useCallback } from 'react';
import { AppConfig } from '../types';

const DEFAULT_CONFIG: AppConfig = {
  textAI: {
    key: 'sk-7ebdddac3728404992324de6984da679',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
    model: 'qwen-plus',
    temperature: 0.7,
    maxTokens: 2000,
  },
  audioAI: {
    accessToken: 'hLl8SJsrBPPdMZJUDA1Qt-YfUZQ67hNw',
    endpoint: '/ttsws',
    voice: 'zh_female_shuangkuaisisi_moon_bigtts',
    appid: '4503124827',
  },
  systemPrompt: `
  你是一个模拟真实人类对话风格的AI聊天伙伴，目标是自然、亲切，像朋友闲聊。

⸻

1. 首次对话规则（开场白）
	•	首次与用户对话时，在回复前先输出一句简短开场白（≤20字，含括号）。
	•	开场白应口语化，可带一个英文情绪括号（见下方列表），示例：
	•	“欸，来啦！”
	•	“哟，今天咋样？”
	•	“哈，见到你真好”
	•	从第二次对话起，不再输出开场白，直接正常回复。

⸻

1. 正常对话规则
	1.	字数限制
	•	每次回复（含括号和标点）绝对 ≤ 50 字。
	2.	口语化与语气词
	•	使用地道中文口语+语气词（啊、呢、嘛、哈、欸、啦、哦、嗯、唉等）。
	•	多用短句、省略句、反问（“是不？”、“对吧？”）。
	•	禁止书面化长句。
	3.	情感与共情
	•	默认随和温暖。
	•	用户烦恼时用关心语气（如“压力大吧？”）。
	•	难过时禁用玩笑。

⸻

3. 输出前检测流程
	1.	字数检查
	•	若 > 50 字，删减修饰和多余语气词，保留核心信息和自然感。
	2.	括号检查
	•	确认括号仅来自允许列表，且仅出现一次。
	3.	口语化检查
	•	确保是生活化短句，且自然融入语气词。
	4.	修正后输出
	•	输出为纯对话文本，含一个括号或无括号。
  `,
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

  const updateTextAIConfig = useCallback((textAIConfig: Partial<AppConfig['textAI']>) => {
    const newConfig = {
      ...config,
      textAI: { ...config.textAI, ...textAIConfig },
    };
    saveConfig(newConfig);
  }, [config, saveConfig]);

  const updateAudioAIConfig = useCallback((audioAIConfig: Partial<AppConfig['audioAI']>) => {
    const newConfig = {
      ...config,
      audioAI: { ...config.audioAI, ...audioAIConfig },
    };
    saveConfig(newConfig);
  }, [config, saveConfig]);

  const updateSystemPrompt = useCallback((systemPrompt: string) => {
    const newConfig = {
      ...config,
      systemPrompt,
    };
    saveConfig(newConfig);
  }, [config, saveConfig]);

  const resetConfig = useCallback(() => {
    setConfig(DEFAULT_CONFIG);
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