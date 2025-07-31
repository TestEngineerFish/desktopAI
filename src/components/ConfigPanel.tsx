import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { AppConfig } from '../types';

interface ConfigPanelProps {
  config: AppConfig;
  onSave: (config: AppConfig) => void;
  isOpen: boolean;
  onClose: () => void;
}

export const ConfigPanel: React.FC<ConfigPanelProps> = ({
  config,
  onSave,
  isOpen,
  onClose,
}) => {
  const { register, handleSubmit, reset } = useForm<AppConfig>({
    defaultValues: config,
  });

  const [activeTab, setActiveTab] = useState<'text' | 'audio' | 'system'>('text');

  React.useEffect(() => {
    reset(config);
  }, [config, reset]);

  const onSubmit = (data: AppConfig) => {
    onSave(data);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-800">配置设置</h2>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 text-2xl"
            >
              ×
            </button>
          </div>

          <div className="mb-6">
            <div className="flex space-x-1 bg-gray-100 rounded-lg p-1">
              {[
                { key: 'text', label: '文本AI' },
                { key: 'audio', label: '音频AI' },
                { key: 'system', label: '系统提示' },
              ].map(({ key, label }) => (
                <button
                  key={key}
                  onClick={() => setActiveTab(key as any)}
                  className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                    activeTab === key
                      ? 'bg-white text-blue-600 shadow-sm'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {activeTab === 'text' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    API Key
                  </label>
                  <input
                    {...register('textAI.key')}
                    type="password"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="输入您的API Key"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Base URL
                  </label>
                  <input
                    {...register('textAI.baseUrl')}
                    type="url"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    模型
                  </label>
                  <input
                    {...register('textAI.model')}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      温度
                    </label>
                    <input
                      {...register('textAI.temperature', { valueAsNumber: true })}
                      type="number"
                      step="0.1"
                      min="0"
                      max="2"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      最大Token数
                    </label>
                    <input
                      {...register('textAI.maxTokens', { valueAsNumber: true })}
                      type="number"
                      min="1"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'audio' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    API Key
                  </label>
                  <input
                    {...register('audioAI.key')}
                    type="password"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="输入您的API Key"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Base URL
                  </label>
                  <input
                    {...register('audioAI.baseUrl')}
                    type="url"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    模型
                  </label>
                  <input
                    {...register('audioAI.model')}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      声音
                    </label>
                    <select
                      {...register('audioAI.voice')}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <optgroup label="男声">
                        <option value="cixingnansheng">磁性男声</option>
                        <option value="zhengpaiqingnian">正派青年</option>
                        <option value="yuanqinansheng">元气男声</option>
                        <option value="qingniandaxuesheng">青年大学生</option>
                        <option value="boyinnansheng">播音男声</option>
                        <option value="ruyananshi">儒雅男士</option>
                        <option value="shenchennanyin">深沉男音</option>
                      </optgroup>
                      <optgroup label="女声">
                        <option value="qinqienvsheng">亲切女声</option>
                        <option value="wenrounvsheng">温柔女声</option>
                        <option value="jilingshaonv">机灵少女</option>
                        <option value="yuanqishaonv">元气少女</option>
                        <option value="ruanmengnvsheng">软萌女声</option>
                        <option value="youyanvsheng">优雅女声</option>
                        <option value="lengyanyujie">冷艳御姐</option>
                        <option value="shuangkuaijiejie">爽快姐姐</option>
                        <option value="wenjingxuejie">文静学姐</option>
                        <option value="linjiajiejie">邻家姐姐</option>
                        <option value="linjiameimei">邻家妹妹</option>
                        <option value="zhixingjiejie">知性姐姐</option>
                      </optgroup>
                      <optgroup label="OpenAI TTS">
                        <option value="alloy">Alloy</option>
                        <option value="echo">Echo</option>
                        <option value="fable">Fable</option>
                        <option value="onyx">Onyx</option>
                        <option value="nova">Nova</option>
                        <option value="shimmer">Shimmer</option>
                      </optgroup>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      语速
                    </label>
                    <input
                      {...register('audioAI.speed', { valueAsNumber: true })}
                      type="number"
                      step="0.1"
                      min="0.25"
                      max="4.0"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      音量
                    </label>
                    <input
                      {...register('audioAI.volume', { valueAsNumber: true })}
                      type="number"
                      step="0.1"
                      min="0.1"
                      max="3.0"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="1.0"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      语言
                    </label>
                    <select
                      {...register('audioAI.language')}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="中文">中文</option>
                      <option value="英文">英文</option>
                      <option value="粤语">粤语</option>
                      <option value="日文">日文</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      情感
                    </label>
                    <select
                      {...register('audioAI.emotion')}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="自然">自然</option>
                      <option value="高兴">高兴</option>
                      <option value="悲伤">悲伤</option>
                      <option value="愤怒">愤怒</option>
                      <option value="惊讶">惊讶</option>
                      <option value="恐惧">恐惧</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      语调风格
                    </label>
                    <select
                      {...register('audioAI.style')}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="正常">正常</option>
                      <option value="快速">快速</option>
                      <option value="慢速">慢速</option>
                      <option value="活泼">活泼</option>
                      <option value="严肃">严肃</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'system' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  系统提示词
                </label>
                <textarea
                  {...register('systemPrompt')}
                  rows={8}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="输入系统提示词..."
                />
              </div>
            )}

            <div className="flex justify-end space-x-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-gray-600 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors"
              >
                取消
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
              >
                保存
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};