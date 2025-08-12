import React from 'react';
import { motion } from 'framer-motion';
import { Message } from '../types';
import { AudioPlayer } from './AudioPlayer';

interface MessageItemProps {
  message: Message;
  onRegenerateAudio?: () => void;
  isStreamingTTS?: boolean;
}

export const MessageItem: React.FC<MessageItemProps> = ({
  message,
  onRegenerateAudio,
  isStreamingTTS,
}) => {
  const isUser = message.role === 'user';
  const isSystem = message.role === 'system';

  if (isSystem) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="flex justify-center mb-4"
      >
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg px-4 py-2 max-w-2xl">
          <div className="flex items-center space-x-2 mb-1">
            <svg className="w-4 h-4 text-yellow-600" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
            <span className="text-sm font-medium text-yellow-800">系统提示</span>
          </div>
          <p className="text-sm text-yellow-700">{message.content}</p>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={`flex mb-6 ${isUser ? 'justify-end' : 'justify-start'}`}
    >
      <div className={`max-w-[70%] ${isUser ? 'order-2' : 'order-1'}`}>
        <div
          className={`px-4 py-3 rounded-2xl ${
            isUser
              ? 'bg-blue-600 text-white rounded-br-sm'
              : 'bg-gray-100 text-gray-800 rounded-bl-sm'
          }`}
        >
          {message.isLoading && !message.content ? (
            <div className="flex items-center space-x-2">
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
              </div>
              <span className="text-sm text-gray-500">正在生成回复...</span>
            </div>
          ) : (
            <div className="relative">
              <p className="whitespace-pre-wrap break-words">{message.content}</p>
              {message.isStreaming && (
                <span className="inline-block w-2 h-4 bg-gray-500 animate-pulse ml-1 align-text-bottom"></span>
              )}
            </div>
          )}
        </div>

        {/* 流式TTS状态提示和控制按钮 */}
        {!isUser && !message.isLoading && (
          <div className="mt-2 flex items-center justify-between">
            {/* 流式TTS状态提示 */}
            {isStreamingTTS && (
              <div className="text-xs text-green-500 flex items-center space-x-1">
                <div className="flex space-x-1">
                  <div className="w-1 h-1 bg-green-500 rounded-full animate-pulse"></div>
                  <div className="w-1 h-1 bg-green-500 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
                  <div className="w-1 h-1 bg-green-500 rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></div>
                </div>
                <span>🎵 流式语音播放中...</span>
              </div>
            )}
            
            {/* 音频控制按钮 */}
            {message.content && !message.isStreaming && onRegenerateAudio && (
              <div className="flex items-center space-x-2">
                <button
                  onClick={onRegenerateAudio}
                  className={`text-xs flex items-center space-x-1 transition-colors px-2 py-1 rounded hover:bg-gray-100 ${
                    isStreamingTTS 
                      ? 'text-green-600 hover:text-red-600' 
                      : 'text-gray-500 hover:text-blue-600'
                  }`}
                  title={isStreamingTTS ? '停止语音播放' : '重新播放语音'}
                >
                  {isStreamingTTS ? (
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8 7a1 1 0 012 0v6a1 1 0 11-2 0V7z" clipRule="evenodd" />
                      <path d="M12 7a1 1 0 10-2 0v6a1 1 0 102 0V7z" />
                    </svg>
                  ) : (
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                    </svg>
                  )}
                  <span>{isStreamingTTS ? '停止' : '播放'}</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* 传统音频播放器（仅在没有流式TTS时显示） */}
        {!isUser && message.audioUrl && !message.isLoading && !message.isStreamingTTS && (
          <div className="mt-3">
            <AudioPlayer 
              audioUrl={message.audioUrl} 
              autoPlay 
            />
          </div>
        )}

        {/* 音频生成状态和重新生成按钮（仅在非流式TTS模式下显示） */}
        {!isUser && !message.isLoading && !message.isStreaming && !message.isStreamingTTS && (
          <div className="mt-2">
            {message.isGeneratingAudio && (
              <div className="flex items-center space-x-2 text-xs text-blue-600">
                <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-blue-600"></div>
                <span>正在生成音频...</span>
              </div>
            )}
            
            {message.audioError && (
              <div className="flex items-center space-x-2 text-xs text-red-600">
                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                <span>{message.audioError}</span>
              </div>
            )}
            
            {!message.audioUrl && !message.isGeneratingAudio && !message.audioError && onRegenerateAudio && (
              <button
                onClick={onRegenerateAudio}
                className="text-xs text-gray-500 hover:text-gray-700 flex items-center space-x-1 transition-colors"
              >
                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" clipRule="evenodd" />
                  <path fillRule="evenodd" d="M4 5a2 2 0 012-2v1a1 1 0 001 1h1a1 1 0 001-1V3a2 2 0 012 2v6a2 2 0 01-2 2H6a2 2 0 01-2-2V5zM7 8a1 1 0 012 0v2a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v2a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                <span>生成音频</span>
              </button>
            )}
            
            {message.audioUrl && !message.isGeneratingAudio && onRegenerateAudio && (
              <button
                onClick={onRegenerateAudio}
                className="text-xs text-gray-400 hover:text-gray-600 flex items-center space-x-1 transition-colors"
                title="重新生成音频"
              >
                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
                </svg>
                <span>重新生成</span>
              </button>
            )}
          </div>
        )}

        {/* 时间戳 */}
        <div className={`mt-1 text-xs text-gray-400 ${isUser ? 'text-right' : 'text-left'}`}>
          {new Date(message.timestamp).toLocaleTimeString()}
        </div>
      </div>

      {/* 头像 */}
      <div className={`flex-shrink-0 ${isUser ? 'order-1 mr-3' : 'order-2 ml-3'}`}>
        <div
          className={`w-8 h-8 rounded-full flex items-center justify-center ${
            isUser ? 'bg-blue-600' : 'bg-gray-400'
          }`}
        >
          {isUser ? (
            <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
            </svg>
          ) : (
            <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M2 5a2 2 0 012-2h8a2 2 0 012 2v10a2 2 0 002 2H4a2 2 0 01-2-2V5zm3 1h6v4H5V6zm6 6H5v2h6v-2z" clipRule="evenodd" />
              <path d="M15 7h1a2 2 0 012 2v5.5a1.5 1.5 0 01-3 0V9a1 1 0 00-1-1h-1v4.5a1.5 1.5 0 01-3 0V7z" />
            </svg>
          )}
        </div>
      </div>
    </motion.div>
  );
};