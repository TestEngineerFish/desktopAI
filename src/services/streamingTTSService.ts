import { WebSocketTTSService } from './websocketTTSService';
import { AudioConfig } from '../types';

interface AudioSegment {
  id: string;
  text: string;
  audioBlob?: Blob;
  audioUrl?: string;
  isGenerating: boolean;
  error?: string;
}

export class StreamingTTSService {
  private websocketService: WebSocketTTSService;
  private playQueue: AudioSegment[] = [];
  private isPlaying = false;
  private currentAudio: HTMLAudioElement | null = null;
  private textBuffer = '';
  private segmentCounter = 0;
  private config: AudioConfig;
  
  // 回调函数
  private onAudioData?: (volume: number, frequency: number) => void;
  private onPlayStateChange?: (isPlaying: boolean) => void;
  private onQueueComplete?: () => void;
  
  constructor(config: AudioConfig) {
    this.config = config;
    this.websocketService = new WebSocketTTSService(config);
  }
  
  updateConfig(config: AudioConfig) {
    this.config = config;
    this.websocketService.updateConfig(config);
  }
  
  // 设置音频数据回调
  setAudioCallbacks(
    onAudioData?: (volume: number, frequency: number) => void,
    onPlayStateChange?: (isPlaying: boolean) => void,
    onQueueComplete?: () => void
  ) {
    this.onAudioData = onAudioData;
    this.onPlayStateChange = onPlayStateChange;
    this.onQueueComplete = onQueueComplete;
  }
  
  // 处理流式文本输入
  processStreamingText(chunk: string): void {
    this.textBuffer += chunk;
    
    // 检查是否包含句子结束符
    // eslint-disable-next-line no-useless-escape
    const sentenceEndings = /[\.\!\?。！？]/g;
    let match;
    let lastIndex = 0;
    
    while ((match = sentenceEndings.exec(this.textBuffer)) !== null) {
      const sentence = this.textBuffer.substring(lastIndex, match.index + 1).trim();
      if (sentence.length > 0) {
        this.enqueueSentence(sentence);
      }
      lastIndex = match.index + 1;
    }
    
    // 保留未完成的部分
    this.textBuffer = this.textBuffer.substring(lastIndex);
  }
  
  // 处理最后的文本片段（当流式响应结束时）
  finishStreaming(): void {
    if (this.textBuffer.trim().length > 0) {
      this.enqueueSentence(this.textBuffer.trim());
      this.textBuffer = '';
    }
  }
  
  // 将句子加入队列并生成音频
  private async enqueueSentence(sentence: string): Promise<void> {
    // 移除括号内的内容，如（开心地眨眨眼）有你和我聊天 -> 有你和我聊天
    // const cleanText = sentence.replace(/（[^）]*）/g, '').replace(/\([^)]*\)/g, '').trim();
    
    const segment: AudioSegment = {
      id: `segment-${++this.segmentCounter}`,
      text: sentence,
      isGenerating: true,
    };
    
    this.playQueue.push(segment);
    console.log(`🎵 入队文本片段: "${sentence}"`);
    
    // 并行生成音频
    this.generateAudioForSegment(segment);
    
    // 尝试开始播放
    this.tryPlayNext();
  }
  
  // 为片段生成音频
  private async generateAudioForSegment(segment: AudioSegment): Promise<void> {
    try {
      console.log(`🔄 开始生成音频: "${segment.text}" (WebSocket)`);

      // 使用WebSocket生成音频
      const audioResponse = await this.websocketService.generateAudio(segment.text);
      
      // 获取Blob对象
      const response = await fetch(audioResponse.audioUrl);
      const audioBlob = await response.blob();
      
      segment.audioBlob = audioBlob;
      segment.audioUrl = URL.createObjectURL(audioBlob);
      segment.isGenerating = false;
      
      console.log(`✅ 音频生成完成: "${segment.text}" (WebSocket, ${audioResponse.format})`);
      
      // 尝试开始播放（如果这个片段是下一个要播放的）
      this.tryPlayNext();
    } catch (error) {
      console.error(`❌ 音频生成失败: "${segment.text}"`, error);
      segment.error = error instanceof Error ? error.message : '音频生成失败';
      segment.isGenerating = false;
      
      // 即使失败也要尝试播放下一个
      this.tryPlayNext();
    }
  }
  
  // 尝试播放下一个音频片段
  private async tryPlayNext(): Promise<void> {
    if (this.isPlaying || this.playQueue.length === 0) {
      return;
    }
    
    const nextSegment = this.playQueue[0];
    
    // 如果下一个片段还在生成中，等待
    if (nextSegment.isGenerating) {
      return;
    }
    
    // 如果生成失败，跳过这个片段
    if (nextSegment.error) {
      console.warn(`⏭️ 跳过失败的音频片段: "${nextSegment.text}"`);
      this.playQueue.shift();
      this.tryPlayNext();
      return;
    }
    
    // 开始播放
    if (nextSegment.audioUrl) {
      await this.playAudioSegment(nextSegment);
    }
  }
  
  // 播放音频片段
  private async playAudioSegment(segment: AudioSegment): Promise<void> {
    if (!segment.audioUrl) return;
    
    this.isPlaying = true;
    this.onPlayStateChange?.(true);
    
    console.log(`▶️ 开始播放: "${segment.text}"`);
    
    try {
      const audio = new Audio(segment.audioUrl);
      this.currentAudio = audio;
      
      // 设置音频分析
      this.setupAudioAnalysis(audio);
      
      // 播放完成回调
      audio.onended = () => {
        console.log(`✅ 播放完成: "${segment.text}"`);
        this.cleanupCurrentAudio();
        
        // 移除已播放的片段
        this.playQueue.shift();
        
        // 播放下一个
        this.tryPlayNext();
        
        // 检查队列是否完全播放完成
        if (this.playQueue.length === 0) {
          this.onQueueComplete?.();
        }
      };
      
      // 播放错误回调
      audio.onerror = (error) => {
        console.error(`❌ 播放失败: "${segment.text}"`, error);
        this.cleanupCurrentAudio();
        
        // 移除失败的片段
        this.playQueue.shift();
        
        // 继续播放下一个
        this.tryPlayNext();
      };
      
      await audio.play();
    } catch (error) {
      console.error(`❌ 播放启动失败: "${segment.text}"`, error);
      this.cleanupCurrentAudio();
      
      // 移除失败的片段
      this.playQueue.shift();
      
      // 继续播放下一个
      this.tryPlayNext();
    }
  }
  
  // 设置音频分析（用于Live2D同步）
  private setupAudioAnalysis(audio: HTMLAudioElement): void {
    if (!this.onAudioData) return;
    
    try {
      const audioContext = new AudioContext();
      const analyser = audioContext.createAnalyser();
      const source = audioContext.createMediaElementSource(audio);
      
      source.connect(analyser);
      analyser.connect(audioContext.destination);
      
      analyser.fftSize = 256;
      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);
      
      const analyze = () => {
        if (!this.currentAudio || this.currentAudio.paused) {
          return;
        }
        
        analyser.getByteFrequencyData(dataArray);
        
        // 计算音量
        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
          sum += dataArray[i];
        }
        const volume = sum / (bufferLength * 255);
        
        // 计算主要频率
        let maxIndex = 0;
        let maxValue = 0;
        for (let i = 0; i < bufferLength; i++) {
          if (dataArray[i] > maxValue) {
            maxValue = dataArray[i];
            maxIndex = i;
          }
        }
        const frequency = maxIndex * audioContext.sampleRate / analyser.fftSize;
        
        this.onAudioData?.(volume, frequency);
        
        requestAnimationFrame(analyze);
      };
      
      analyze();
    } catch (error) {
      console.warn('音频分析设置失败:', error);
    }
  }
  
  // 清理当前音频
  private cleanupCurrentAudio(): void {
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio = null;
    }
    this.isPlaying = false;
    this.onPlayStateChange?.(false);
    this.onAudioData?.(0, 0); // 重置音频数据
  }
  
  // 停止播放并清空队列
  stopAndClear(): void {
    console.log('🛑 停止播放并清空队列');
    
    this.cleanupCurrentAudio();
    
    // 释放所有音频URL资源
    this.playQueue.forEach(segment => {
      if (segment.audioUrl) {
        URL.revokeObjectURL(segment.audioUrl);
      }
    });
    
    // 清空队列和缓冲区
    this.playQueue = [];
    this.textBuffer = '';
    this.segmentCounter = 0;
  }
  
  // 获取队列状态（用于调试）
  getQueueStatus(): { total: number; generating: number; ready: number; failed: number } {
    const total = this.playQueue.length;
    const generating = this.playQueue.filter(s => s.isGenerating).length;
    const ready = this.playQueue.filter(s => !s.isGenerating && !s.error && s.audioUrl).length;
    const failed = this.playQueue.filter(s => s.error).length;
    
    return { total, generating, ready, failed };
  }
}