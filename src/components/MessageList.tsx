import React, { useEffect, useRef } from 'react';
import { Message } from '../types';
import { MessageItem } from './MessageItem';

interface MessageListProps {
  messages: Message[];
  onRegenerateAudio?: (messageId: string) => void;
  onAudioData?: (volume: number, frequency: number) => void;
  onAudioPlayStateChange?: (audioUrl: string, isPlaying: boolean) => void;
}

export const MessageList: React.FC<MessageListProps> = ({
  messages,
  onRegenerateAudio,
  onAudioData,
  onAudioPlayStateChange,
}) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 自动滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (messages.length === 0) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center text-gray-500">
          <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z" clipRule="evenodd" />
          </svg>
          <p className="text-lg mb-2">开始对话</p>
          <p className="text-sm">发送消息开始与AI助手对话</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-4 space-y-4">
      {messages.map((message) => (
        <MessageItem
          key={message.id}
          message={message}
          onRegenerateAudio={
            onRegenerateAudio ? () => onRegenerateAudio(message.id) : undefined
          }
          onAudioData={onAudioData}
          onAudioPlayStateChange={onAudioPlayStateChange}
        />
      ))}
      <div ref={messagesEndRef} />
    </div>
  );
};