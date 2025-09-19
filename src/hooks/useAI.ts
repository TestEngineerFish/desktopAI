import { useState, useCallback, useRef } from 'react';
import { StreamingTTSService } from '../services/streamingTTSService';
import { Message, AppConfig } from '../types';

export const useAI = (
  config: AppConfig,
  onAudioData?: (volume: number, frequency: number) => void,
  onPlayStateChange?: (isPlaying: boolean) => void
) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isStreamingTTS, setIsStreamingTTS] = useState(false);
  
  const streamingTTSRef = useRef(new StreamingTTSService(config.audioAI));

  // 更新服务配置
  const updateServices = useCallback((newConfig: AppConfig) => {
    // 文本LLM改为走server端，不再更新本地AIService
    streamingTTSRef.current.updateConfig(newConfig.audioAI);
    
    // 设置音频回调
    streamingTTSRef.current.setAudioCallbacks(
      onAudioData,
      (isPlaying) => {
        setIsStreamingTTS(isPlaying);
        onPlayStateChange?.(isPlaying);
      },
      () => {
        // 队列播放完成，清除所有消息的流式TTS状态
        setIsStreamingTTS(false);
        setMessages(prev => prev.map(msg => 
          msg.isStreamingTTS ? { ...msg, isStreamingTTS: false } : msg
        ));
        console.log('✅ 队列播放完成');
      }
    );
  }, [onAudioData, onPlayStateChange]);

  // 添加消息
  const addMessage = useCallback((message: Omit<Message, 'id' | 'timestamp'>) => {
    const timestamp = Date.now();
    const newMessage: Message = {
      ...message,
      id: `${timestamp}-${Math.random().toString(36).substring(2, 11)}`,
      timestamp,
    };
    setMessages(prev => [...prev, newMessage]);
    return newMessage;
  }, []);

  // 更新消息
  const updateMessage = useCallback((id: string, updates: Partial<Message>) => {
    setMessages(prev => prev.map(msg => 
      msg.id === id ? { ...msg, ...updates } : msg
    ));
  }, []);

  // 发送消息（文本通过server端，音频保持流式TTS分句播放）
  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim() || isLoading) return;

    setError(null);
    setIsLoading(true);

    // 构建用户消息对象
    const userMessage: Message = {
      id: `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`,
      role: 'user',
      content: content.trim(),
      timestamp: Date.now(),
    };

    // 添加用户消息到状态
    setMessages(prev => [...prev, userMessage]);

    // 仅保留历史与当前用户消息在本地状态，服务端自行管理上下文

    try {
      // 停止之前的流式TTS播放
      streamingTTSRef.current.stopAndClear();

      // 添加加载中的AI消息
      const aiMessage = addMessage({
        role: 'assistant',
        content: '',
        isLoading: true,
        isStreaming: false,
        isStreamingTTS: true,
      });

      // 调用server端接口获取文本回复
      const res = await fetch('/api/sendMessage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: content.trim(), userId: '1' }),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      const result = data?.data;
      // return;

      // 兼容不同返回结构，尽量抽取文本
      let responseContent = '' as string;
      if (typeof result === 'string') {
        responseContent = result;
      } else if (result?.output) {
        responseContent = String(result.output);
      } else if (result?.content) {
        responseContent = String(result.content);
      } else if (result?.response) {
        responseContent = String(result.response);
      } else if (data?.message) {
        responseContent = String(data.message);
      } else {
        responseContent = JSON.stringify(result ?? data ?? '');
      }

      // 更新消息为完整文本
      updateMessage(aiMessage.id, {
        content: responseContent,
        isLoading: false,
        isStreaming: false,
        isStreamingTTS: true,
      });

      // 将完整文本交给流式TTS做分句播放
      streamingTTSRef.current.processStreamingText(responseContent);
      streamingTTSRef.current.finishStreaming();

      console.log('✅ AI响应完成，开始语音播放');

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '发送消息失败';
      setError(errorMessage);
      
      // 停止流式TTS
      streamingTTSRef.current.stopAndClear();
      
      // 移除加载中的消息
      setMessages(prev => prev.filter(msg => !msg.isLoading));
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, addMessage, updateMessage]);

  // 清除会话
  const clearMessages = useCallback(() => {
    // 停止流式TTS
    streamingTTSRef.current.stopAndClear();
    
    setMessages([]);
    setError(null);
    setIsStreamingTTS(false);
  }, []);

  // 控制音频播放（重新播放或停止）
  const regenerateAudio = useCallback(async (messageId: string) => {
    const message = messages.find(msg => msg.id === messageId);
    if (!message || !message.content) return;

    try {
      // 如果当前正在播放，则停止播放
      if (isStreamingTTS) {
        console.log('🛑 停止语音播放');
        streamingTTSRef.current.stopAndClear();
        
        // 清除所有消息的流式TTS状态
        messages.forEach(msg => {
          if (msg.isStreamingTTS) {
            updateMessage(msg.id, { isStreamingTTS: false });
          }
        });
        return;
      }
      
      // 停止当前播放（如果有的话）
      streamingTTSRef.current.stopAndClear();
      
      // 清除所有其他消息的流式TTS状态
      messages.forEach(msg => {
        if (msg.isStreamingTTS && msg.id !== messageId) {
          updateMessage(msg.id, { isStreamingTTS: false });
        }
      });
      
      // 设置当前消息的流式TTS状态
      updateMessage(messageId, {
        isStreamingTTS: true,
      });
      
      // 重新开始流式TTS处理
      streamingTTSRef.current.processStreamingText(message.content);
      streamingTTSRef.current.finishStreaming();
      
      console.log('🔄 重新播放语音:', message.content);
    } catch (error) {
      console.error('音频播放控制失败:', error);
      
      updateMessage(messageId, {
        isStreamingTTS: false,
      });
    }
  }, [messages, updateMessage, isStreamingTTS]);

  return {
    messages,
    isLoading,
    isStreamingTTS,
    error,
    sendMessage,
    clearMessages,
    updateServices,
    regenerateAudio,
  };
};