import { useRef, useEffect, useState } from 'react';

interface AudioAnalyzerData {
  volume: number;
  frequency: number;
  isAnalyzing: boolean;
}

// 全局管理AudioContext和MediaElementSource，避免重复创建
const globalAudioContexts = new Map<HTMLAudioElement, {
  context: AudioContext;
  source: MediaElementAudioSourceNode;
  analyzer: AnalyserNode;
  dataArray: Uint8Array;
}>();

export const useAudioAnalyzer = (audioElement: HTMLAudioElement | null) => {
  const [audioData, setAudioData] = useState<AudioAnalyzerData>({
    volume: 0,
    frequency: 0,
    isAnalyzing: false,
  });
  
  const animationRef = useRef<number | null>(null);
  const isAnalyzingRef = useRef(false);

  const startAnalyzingRef = useRef<(() => void) | null>(null);
  const stopAnalyzingRef = useRef<(() => void) | null>(null);

  startAnalyzingRef.current = () => {
    if (!audioElement || isAnalyzingRef.current) return;

    try {
      let audioSetup = globalAudioContexts.get(audioElement);
      
      // 如果这个音频元素还没有设置AudioContext，创建一个
      if (!audioSetup) {
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        const analyzer = audioContext.createAnalyser();
        const source = audioContext.createMediaElementSource(audioElement);
        
        analyzer.fftSize = 256;
        analyzer.smoothingTimeConstant = 0.8;
        
        source.connect(analyzer);
        analyzer.connect(audioContext.destination);
        
        const bufferLength = analyzer.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        
        audioSetup = {
          context: audioContext,
          source,
          analyzer,
          dataArray
        };
        
        globalAudioContexts.set(audioElement, audioSetup);
        console.log('Created new AudioContext setup for audio element');
      }
      
      const { analyzer, dataArray, context } = audioSetup;
      isAnalyzingRef.current = true;
      setAudioData(prev => ({ ...prev, isAnalyzing: true }));
      
      const analyze = () => {
        if (!isAnalyzingRef.current || !analyzer || !dataArray) return;
        
        // Ensure the typed array matches the expected signature of getByteFrequencyData
        const frequencyDataView = new Uint8Array((dataArray as unknown as { buffer: ArrayBuffer }).buffer);
        analyzer.getByteFrequencyData(frequencyDataView);
        
        // 计算音量（平均值）
        const volume = frequencyDataView.reduce((sum, value) => sum + value, 0) / frequencyDataView.length / 255;
        
        // 计算主要频率（最大值的索引）
        let maxIndex = 0;
        let maxValue = 0;
        for (let i = 0; i < frequencyDataView.length; i++) {
          if (frequencyDataView[i] > maxValue) {
            maxValue = frequencyDataView[i];
            maxIndex = i;
          }
        }
        const frequency = (maxIndex / frequencyDataView.length) * (context.sampleRate / 2);
        
        setAudioData(prev => ({
          ...prev,
          volume,
          frequency,
        }));
        
        // 添加调试信息，但限制频率
        if (Math.random() < 0.02) { // 2%的概率输出调试信息
          console.log('Audio analysis - Volume:', volume.toFixed(3), 'Frequency:', frequency.toFixed(1));
        }
        
        if (isAnalyzingRef.current) {
          animationRef.current = requestAnimationFrame(analyze);
        }
      };
      
      analyze();
    } catch (error) {
      console.error('音频分析初始化失败:', error);
      isAnalyzingRef.current = false;
    }
  };

  stopAnalyzingRef.current = () => {
    isAnalyzingRef.current = false;
    
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
    
    setAudioData(prev => ({ ...prev, isAnalyzing: false, volume: 0, frequency: 0 }));
    console.log('Stopped audio analysis');
  };

  useEffect(() => {
    if (!audioElement) {
      stopAnalyzingRef.current?.();
      return;
    }

    const handlePlay = () => {
      console.log('Audio play event, starting analysis');
      startAnalyzingRef.current?.();
    };

    const handlePause = () => {
      console.log('Audio pause event, stopping analysis');
      stopAnalyzingRef.current?.();
    };

    const handleEnded = () => {
      console.log('Audio ended event, stopping analysis');
      stopAnalyzingRef.current?.();
    };

    audioElement.addEventListener('play', handlePlay);
    audioElement.addEventListener('pause', handlePause);
    audioElement.addEventListener('ended', handleEnded);

    return () => {
      audioElement.removeEventListener('play', handlePlay);
      audioElement.removeEventListener('pause', handlePause);
      audioElement.removeEventListener('ended', handleEnded);
      stopAnalyzingRef.current?.();
    };
  }, [audioElement]);

  // 清理全局AudioContext（当组件卸载时）
  useEffect(() => {
    return () => {
      if (audioElement && globalAudioContexts.has(audioElement)) {
        const setup = globalAudioContexts.get(audioElement);
        if (setup) {
          setup.context.close();
          globalAudioContexts.delete(audioElement);
          console.log('Cleaned up AudioContext for audio element');
        }
      }
    };
  }, [audioElement]);

  return audioData;
};