import { AudioConfig, AudioResponse } from '../types';
import { TTSProtocolHandler, MsgType } from './ttsProtocols';
import * as uuid from 'uuid';

// 使用原生WebSocket对象
const WebSocketImpl = window.WebSocket;

export class WebSocketTTSService {
  private config: AudioConfig;
  private audioCache = new Map<string, string>();

  constructor(config: AudioConfig) {
    this.config = config;
  }

  updateConfig(config: AudioConfig) {
    this.config = config;
  }

  async generateAudio(text: string): Promise<AudioResponse> {
    // 走本地代理的 HTTP 接口，避免 CORS，并由代理注入 Authorization 头
    return this.generateAudioViaHttp(text);
  }

  async generateAudioViaHttp(text: string): Promise<AudioResponse> {
    const url = '/tts';
    const reqid = this.generateUUID();
    /// 提取text中括号的内容，作为下面audio下的emotion字段值
    var emotion = text.match(/（([^)]+)）/)?.[1];
    if (!emotion) {
      emotion = text.match(/\(([^)]+)\)/)?.[1];
    }

    console.log('情绪', emotion);
    /// 移除text中括号及其中的内容
    const audioText = text.replace(/（[^）]*）/g, '').replace(/\([^)]*\)/g, '').trim();
    const requestBody = {
      app: {
        appid: this.config.appid,
        token: this.config.accessToken,
        cluster: 'volcano_tts',
      },
      user: {
        uid: 'uid123', // 可以根据需要更改
      },
      audio: {
        voice_type: this.config.voice,
        encoding: 'mp3',
        speed_ratio: 1.0,
        emotion: emotion,
      },
      request: {
        reqid: reqid,
        text: audioText,
        operation: 'query',
      },
    };

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-tts-token': this.config.accessToken,
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const responseData = await response.json();

      if (responseData.code !== 3000) {
        throw new Error(`TTS error: ${responseData.message}`);
      }

      const audioData = this.base64ToArrayBuffer(responseData.data);
      const audioBlob = new Blob([audioData], { type: 'audio/mpeg' });
      const audioUrl = URL.createObjectURL(audioBlob);

      return {
        audioUrl,
        format: 'mp3',
      };
    } catch (error) {
      console.error('❌ HTTP TTS生成失败:', error);
      throw new Error(
        error instanceof Error ? error.message : 'HTTP TTS生成失败'
      );
    }
  }

  private generateUUID(): string {
    // 简单的UUID生成器
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  private base64ToArrayBuffer(base64: string): ArrayBuffer {
    const binaryString = window.atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes.buffer;
  }

  private getMimeType(encoding: string): string {
    switch (encoding.toLowerCase()) {
      case 'mp3':
        return 'audio/mpeg';
      case 'wav':
        return 'audio/wav';
      case 'pcm':
        return 'audio/pcm';
      default:
        return 'audio/mpeg'; // 默认为mp3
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

  // 清除缓存
  clearCache() {
    this.audioCache.forEach((audioUrl) => {
      this.releaseAudioUrl(audioUrl);
    });
    this.audioCache.clear();
  }

  private buildWebSocketUrl(): string {
    const tokenParam = `token=${encodeURIComponent(this.config.accessToken)}`;
    // 如果配置为相对路径（推荐：'/ttsws'），拼接当前站点的 ws(s) 基址
    if (this.config.endpoint.startsWith('/')) {
      const base = window.location.origin.replace(/^http/, 'ws');
      const sep = this.config.endpoint.includes('?') ? '&' : '?';
      return `${base}${this.config.endpoint}${sep}${tokenParam}`;
    }
    // 如果直接指向火山引擎域名，走本地代理 '/ttsws'
    if (this.config.endpoint.includes('openspeech.bytedance.com')) {
      const base = window.location.origin.replace(/^http/, 'ws');
      return `${base}/ttsws?${tokenParam}`;
    }
    // 其他情况：直接在原 endpoint 上追加 token（仅当你的服务端支持从 query 读取 token 并加到 Header）
    const sep = this.config.endpoint.includes('?') ? '&' : '?';
    return `${this.config.endpoint}${sep}${tokenParam}`;
  }
}