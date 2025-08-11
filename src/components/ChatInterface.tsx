import React, { useState, useEffect, useRef } from 'react';
import { useConfig } from '../hooks/useConfig';
import { useAI } from '../hooks/useAI';
import { ConfigPanel } from './ConfigPanel';
import { MessageList } from './MessageList';
import { MessageInput } from './MessageInput';
import Live2DController, { Live2DControllerRef } from './Live2DController';

export const ChatInterface: React.FC = () => {
  const { config, isLoading: configLoading, saveConfig } = useConfig();
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  
  // Live2D 控制器引用
  // const live2dRef = useRef<Live2DControllerRef>(null);
  const [audioVolume, setAudioVolume] = useState(0);
  const [currentPlayingAudio, setCurrentPlayingAudio] = useState<string | null>(null);

  // 处理音频数据更新
  const handleAudioData = (volume: number, frequency: number) => {
    // if (volume > 0.01) { // 只在有明显音量时输出
    //   console.log('📊 handleAudioData - volume:', volume.toFixed(3), 'frequency:', frequency.toFixed(1));
    // }
    setAudioVolume(volume);
    
    // if (live2dRef.current) {
    //   if (volume > 0.01) {
    //     console.log('🎭 Calling Live2D setLipSync with volume:', volume.toFixed(3));
    //   }
    //   live2dRef.current.setLipSync(volume);
    // } else {
    //   console.warn('❌ Live2D ref is null in handleAudioData');
    // }
  };

  // 处理音频播放状态变化
  const handleAudioPlayStateChange = (isPlaying: boolean) => {
    setCurrentPlayingAudio(isPlaying ? 'streaming' : null);
    
    // if (live2dRef.current) {
    //   if (isPlaying) {
    //     // 开始播放时设置表情为说话状态
    //     live2dRef.current.setExpression('happy');
    //   } else {
    //     // 停止播放时恢复默认表情
    //     live2dRef.current.setExpression('normal');
    //   }
    // }
  };

  const { messages, isLoading, isStreamingTTS, error, sendMessage, clearMessages, updateServices, regenerateAudio } = useAI(
    config,
    handleAudioData,
    handleAudioPlayStateChange
  );

  // 当配置更新时，更新AI服务
  useEffect(() => {
    if (!configLoading) {
      updateServices(config);
    }
  }, [config, configLoading, updateServices]);

  // 检查配置是否完整
  const isConfigValid = config.textAI.key && config.textAI.baseUrl && config.textAI.model;

  const handleSaveConfig = (newConfig: typeof config) => {
    saveConfig(newConfig);
  };

  if (configLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">加载配置中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-gray-50 grid grid-rows-[auto_1fr_auto]">
      {/* 头部 */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M2 5a2 2 0 012-2h8a2 2 0 012 2v10a2 2 0 002 2H4a2 2 0 01-2-2V5zm3 1h6v4H5V6zm6 6H5v2h6v-2z" clipRule="evenodd" />
                <path d="M15 7h1a2 2 0 012 2v5.5a1.5 1.5 0 01-3 0V9a1 1 0 00-1-1h-1v4.5a1.5 1.5 0 01-3 0V7z" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-800">AI调试助手</h1>
              <p className="text-sm text-gray-500">支持文本对话和音频生成</p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {/* 状态指示器 */}
            <div className={`flex items-center space-x-2 px-3 py-1 rounded-full text-sm ${
              isConfigValid 
                ? 'bg-green-100 text-green-800' 
                : 'bg-red-100 text-red-800'
            }`}>
              <div className={`w-2 h-2 rounded-full ${
                isConfigValid ? 'bg-green-500' : 'bg-red-500'
              }`}></div>
              <span>{isConfigValid ? '已配置' : '未配置'}</span>
            </div>

            {/* 清除按钮 */}
            {messages.length > 0 && (
              <button
                onClick={clearMessages}
                className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                title="清除对话"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1-1H8a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            )}

            {/* 配置按钮 */}
            <button
              onClick={() => setIsConfigOpen(true)}
              className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              title="配置设置"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>
          </div>
        </div>

        {/* 错误提示 */}
        {error && (
          <div className="max-w-4xl mx-auto w-full px-4 py-2">
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-center space-x-2">
              <svg className="w-5 h-5 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              <span className="text-red-700 text-sm">{error}</span>
            </div>
          </div>
        )}
      </header>

      {/* 主要内容区域 - 消息列表 */}
      <main className="max-w-4xl mx-auto w-full bg-white shadow-sm overflow-hidden">
        <MessageList 
          messages={messages} 
          onRegenerateAudio={regenerateAudio}
          isStreamingTTS={isStreamingTTS}
        />
      </main>

      {/* 底部输入区域 */}
      <footer className="max-w-4xl mx-auto w-full bg-white shadow-sm">
        <MessageInput 
          onSendMessage={sendMessage}
          isLoading={isLoading}
          disabled={!isConfigValid}
        />
      </footer>

      {/* 配置面板 */}
      <ConfigPanel
        config={config}
        onSave={handleSaveConfig}
        isOpen={isConfigOpen}
        onClose={() => setIsConfigOpen(false)}
      />

      {/* Live2D Controller */}
      {/* <Live2DController
        ref={live2dRef}
        volume={audioVolume}
        isPlaying={!!currentPlayingAudio}
      /> */}
    </div>
  );
};