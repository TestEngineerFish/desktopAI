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
    const cacheKey = `${text}-${this.config.voice}`;
    if (this.audioCache.has(cacheKey)) {
      return {
        audioUrl: this.audioCache.get(cacheKey)!,
        format: 'mp3',
      };
    }

    try {
      console.log('🔗 开始WebSocket TTS连接...');
      const token = `${this.config.endpoint}?Authorization=Bearer;${encodeURIComponent(this.config.accessToken)}&skipUTF8Validation=true`;
      console.log(token);
      // const ws = new WebSocketImpl(token);

      const ws = new WebSocket('wss://openspeech.bytedance.com/api/v1/tts/ws_binary');

      ws.addEventListener('open', () => {
        console.log('🔗 WebSocket连接成功');
        // 发送认证信息
        ws.send(JSON.stringify({ type: 'auth', token: 'Bearer;hLl8SJsrBPPdMZJUDA1Qt-YfUZQ67hNw' }));
      });

      await new Promise((resolve, reject) => {
        ws.addEventListener('open', resolve);
        ws.addEventListener('error', reject);
      });

      const request = {
        app: {
          appid: this.config.appid,
          token: this.config.accessToken,
          cluster: 'volcano_tts',
        },
        user: {
          uid: uuid.v4(),
        },
        audio: {
          voice_type: this.config.voice,
          encoding: 'mp3',
        },
        request: {
          reqid: uuid.v4(),
          text: text,
          operation: 'submit',
          extra_param: JSON.stringify({
            disable_markdown_filter: false,
          }),
          with_timestamp: '1',
        },
      };

      await TTSProtocolHandler.sendFullRequest(ws, new TextEncoder().encode(JSON.stringify(request)));

      const audioChunks: Uint8Array[] = [];

      while (true) {
        const message = await TTSProtocolHandler.receiveMessage(ws, 30000);
        console.log(`${message.toString()}`);

        switch (message.type) {
          case MsgType.AudioOnlyServer:
            audioChunks.push(message.payload);
            break;
          default:
            throw new Error(`${message.toString()}`);
        }

        if (message.type === MsgType.AudioOnlyServer && message.sequence !== undefined && message.sequence < 0) {
          break;
        }
      }

      if (audioChunks.length === 0) {
        throw new Error('未收到音频数据');
      }

      const audioData = TTSProtocolHandler.combineAudioChunks(audioChunks);
      const audioBlob = new Blob([audioData], { type: 'audio/mpeg' });
      const audioUrl = URL.createObjectURL(audioBlob);

      this.audioCache.set(cacheKey, audioUrl);

      console.log('✅ WebSocket TTS音频生成成功');

      return {
        audioUrl,
        format: 'mp3',
      };
    } catch (error) {
      console.error('❌ WebSocket TTS生成失败:', error);
      throw new Error(
        error instanceof Error ? error.message : 'WebSocket TTS生成失败'
      );
    }
  }

  async generateAudioViaHttp(text: string): Promise<AudioResponse> {
    const url = 'https://openspeech.bytedance.com/api/v1/tts';
    const reqid = this.generateUUID();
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
      },
      request: {
        reqid: reqid,
        text: text,
        operation: 'query',
      },
    };

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer;${this.config.accessToken}`,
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
}