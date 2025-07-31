import axios from 'axios';
import { AudioConfig, AudioResponse, APIError } from '../types';

export class AudioService {
  private config: AudioConfig;
  private audioCache = new Map<string, string>(); // 缓存音频URL

  constructor(config: AudioConfig) {
    this.config = config;
  }

  updateConfig(config: AudioConfig) {
    this.config = config;
  }

  async generateAudio(text: string): Promise<AudioResponse> {
    // 创建缓存键
    const cacheKey = `${text}-${this.config.voice}-${this.config.language}-${this.config.emotion}`;
    
    // 检查缓存
    if (this.audioCache.has(cacheKey)) {
      return {
        audioUrl: this.audioCache.get(cacheKey)!,
        format: 'mp3',
      };
    }

    try {
      // 构建请求体
      const requestBody: any = {
        model: this.config.model,
        input: text,
        voice: this.config.voice || 'cixingnansheng',
      };

      // 如果不是默认速度，添加speed参数
      if (this.config.speed && this.config.speed !== 1.0) {
        requestBody.speed = this.config.speed;
      }

      // 检查是否需要添加阶跃星辰的扩展参数
      const hasStepExtensions = this.config.volume || this.config.language || this.config.emotion || this.config.style;
      
      if (hasStepExtensions) {
        requestBody.extra_body = {};
        
        // 添加音量参数
        if (this.config.volume) {
          requestBody.extra_body.volume = this.config.volume;
        }
        
        // 添加语音标签参数
        if (this.config.language || this.config.emotion || this.config.style) {
          requestBody.extra_body.voice_label = {};
          
          if (this.config.language) {
            requestBody.extra_body.voice_label.language = this.config.language;
          }
          
          if (this.config.emotion) {
            requestBody.extra_body.voice_label.emotion = this.config.emotion;
          }
          
          if (this.config.style) {
            requestBody.extra_body.voice_label.style = this.config.style;
          }
        }
      }

      const response = await axios.post(
        `${this.config.baseUrl}`,
        requestBody,
        {
          headers: {
            'Authorization': `Bearer ${this.config.key}`,
            'Content-Type': 'application/json',
          },
          responseType: 'blob',
          timeout: 30000, // 30秒超时
        }
      );

      // 创建Blob URL
      const audioBlob = new Blob([response.data], { type: 'audio/mpeg' });
      const audioUrl = URL.createObjectURL(audioBlob);

      // 缓存音频URL
      this.audioCache.set(cacheKey, audioUrl);

      return {
        audioUrl,
        format: 'mp3',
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
      throw new Error('生成音频失败');
    }
  }

  // 释放音频URL资源
  releaseAudioUrl(audioUrl: string) {
    try {
      URL.revokeObjectURL(audioUrl);
    } catch (error) {
      console.warn('释放音频URL失败:', error);
    }
  }
}