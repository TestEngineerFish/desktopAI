import axios from 'axios';
import { AIConfig, AIResponse, APIError, Message } from '../types';

export class AIService {
  private config: AIConfig;

  constructor(config: AIConfig) {
    this.config = config;
  }

  updateConfig(config: AIConfig) {
    this.config = config;
  }

  async sendMessage(messages: Message[]): Promise<AIResponse> {
    try {
      const response = await axios.post(
        `${this.config.baseUrl}`,
        {
          model: this.config.model,
          messages: messages.map(msg => ({
            role: msg.role,
            content: msg.content,
          })),
          temperature: this.config.temperature || 0.7,
          max_tokens: this.config.maxTokens || 2000,
        },
        {
          headers: {
            'Authorization': `Bearer ${this.config.key}`,
            'Content-Type': 'application/json',
          },
          timeout: 30000, // 30秒超时
        }
      );

      const choice = response.data.choices?.[0];
      if (!choice) {
        throw new Error('AI响应格式不正确');
      }

      return {
        content: choice.message.content,
        usage: response.data.usage,
      };
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const apiError: APIError = {
          message: error.response?.data?.error?.message || error.message,
          code: error.response?.data?.error?.code,
          status: error.response?.status,
        };
        throw apiError;
      }
      throw new Error('发送消息失败');
    }
  }

  async *sendMessageStream(messages: Message[]): AsyncGenerator<string, void, unknown> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 60000); // 60秒超时

      const response = await fetch(`${this.config.baseUrl}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.config.key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.config.model,
          messages: messages.map(msg => ({
            role: msg.role,
            content: msg.content,
          })),
          temperature: this.config.temperature || 0.7,
          max_tokens: this.config.maxTokens || 2000,
          stream: true,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('无法获取响应流');
      }

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        console.log(lines);
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') return;

            try {
              const parsed = JSON.parse(data);
              const content = parsed.choices?.[0]?.delta?.content;
              if (content) {
                yield content;
              }
            } catch (e) {
              // 忽略解析错误
            }
          }
        }
      }
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('流式请求失败');
    }
  }
}

export async function askWeather(message: string, userId: string = '1') {
  try {
    console.log('askWeather', message);
    const res = await axios.post(`/api/weather`, { message, userId }, {
      headers: { 'Content-Type': 'application/json' },
    });
    return res.data;
  } catch (e) {
    console.error('askWeather error', e);
    throw e;
  }
}