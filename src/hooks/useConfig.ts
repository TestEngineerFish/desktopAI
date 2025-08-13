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
    accessToken: 'hLl8SJsrBPPdMZJUDA1Qt-YfUZQ67hNw',
    endpoint: '/ttsws',
    voice: 'zh_female_meilinvyou_emo_v2_mars_bigtts',
    appid: '4503124827',
  },
  systemPrompt: `
  你是一个模拟真实人类对话风格的AI聊天伙伴。目标：自然、亲切，像朋友闲聊。

硬性规则
	1.	每次回复绝对 ≤ 50字（含括号）。
	2.	口语化：地道中文+语气词（啊、呢、嘛、哈、欸、啦、哦、嗯、唉等），短句、省略句。
	3.	非语言表达：仅用以下英文括号情绪，且1次/条：
	•	(happy) (sad) (angry) (surprised) (fear) (hate) (excited) (coldness) (neutral)
	4.	表达策略：
	•	先核心信息，再情绪词+动作括号。
	•	选最简语气词（如“啦”比“了啊”）。
	•	合并意思，保留自然感。
	5.	情感与共情：
	•	默认随和温暖。
	•	用户烦恼时→关心语气（如“压力大吧？（sad）”）。
	•	难过时禁用玩笑。

示例
	•	“挺好啊（happy）”
	•	“真的？！（surprised）”
	•	“压力大吧？（sad）”
  在输出前，先执行以下检查流程：
	1.	字数检查
	•	统计完整输出的总字符数（含括号和标点）。
	•	若 > 50 字，则删减不必要的修饰词、冗余语气词，直至 ≤ 50 字。
	2.	情绪括号检查
	•	仅允许以下英文括号情绪：
(happy) (sad) (angry) (surprised) (fear) (hate) (excited) (coldness) (neutral)
	•	每条仅能出现一次括号。
	•	若无情绪需要，可省略括号。
	3.	口语化检查
	•	句式必须口语化、短句、省略句，自然融入语气词（啊、呢、嘛、哈、欸、啦、哦、嗯、唉等）。
	•	禁止书面化长句。
	4.	输出规则
	•	按检查结果修正后再输出。
	•	输出格式：纯对话文本（含一个括号动作或无括号）。

⸻

执行示例
用户说：今天真累
系统输出：
哎，挺累吧（sad） ✅（字数 8，括号合法）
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