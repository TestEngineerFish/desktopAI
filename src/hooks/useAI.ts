import { useState, useCallback, useRef } from 'react';
import { AIService } from '../services/aiService';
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
  
  const aiServiceRef = useRef(new AIService(config.textAI));
  const streamingTTSRef = useRef(new StreamingTTSService(config.audioAI));

  // 更新服务配置
  const updateServices = useCallback((newConfig: AppConfig) => {
    aiServiceRef.current.updateConfig(newConfig.textAI);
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

  // 发送消息（使用流式TTS）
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

    // 构建要发送的消息列表（包含完整的上下文）
    const messagesToSend: Message[] = [];
    
    // 添加系统消息（如果存在）
    if (config.systemPrompt) {
      messagesToSend.push({
        id: 'system',
        role: 'system',
        content: config.systemPrompt,
        timestamp: Date.now(),
      });
    }
    
    // 添加所有历史消息和当前用户消息
    messagesToSend.push(...messages, userMessage);

    try {
      // 停止之前的流式TTS播放
      streamingTTSRef.current.stopAndClear();
      
      // 添加加载中的AI消息
      const aiMessage = addMessage({
        role: 'assistant',
        content: '',
        isLoading: true,
        isStreaming: true,
        isStreamingTTS: true,
      });

      // 使用流式响应
      let responseContent = '';
      const streamGenerator = aiServiceRef.current.sendMessageStream(messagesToSend);
      
      console.log('🚀 开始流式AI响应和TTS播放');
      
      for await (const chunk of streamGenerator) {
        responseContent += chunk;
        
        // 更新消息内容
        updateMessage(aiMessage.id, {
          content: responseContent,
          isLoading: false,
          isStreaming: true,
        });

        // 将文本块发送到流式TTS服务进行分片处理
        streamingTTSRef.current.processStreamingText(chunk);
      }

      // 完成AI响应
      updateMessage(aiMessage.id, {
        content: responseContent,
        isLoading: false,
        isStreaming: false,
        isStreamingTTS: true, // 保持流式TTS状态，直到播放完成
      });
      
      // 处理最后的文本片段
      streamingTTSRef.current.finishStreaming();
      
      console.log('✅ AI响应完成，流式TTS继续播放');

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
  }, [config, messages, isLoading, addMessage, updateMessage]);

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