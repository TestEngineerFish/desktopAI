import { useRef, useEffect, useState } from 'react';

interface AudioAnalyzerData {
  volume: number;
  frequency: number;
  isAnalyzing: boolean;
}

export const useAudioAnalyzer = (audioElement: HTMLAudioElement | null) => {
  const [audioData, setAudioData] = useState<AudioAnalyzerData>({
    volume: 0,
    frequency: 0,
    isAnalyzing: false,
  });
  
  const analyzerRef = useRef<AnalyserNode | null>(null);
  const contextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const animationRef = useRef<number | null>(null);
  const dataArrayRef = useRef<Uint8Array | null>(null);

  const startAnalyzingRef = useRef<(() => void) | null>(null);
  const stopAnalyzingRef = useRef<(() => void) | null>(null);

  startAnalyzingRef.current = () => {
    if (!audioElement || analyzerRef.current || contextRef.current) return;

    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const analyzer = audioContext.createAnalyser();
      const source = audioContext.createMediaElementSource(audioElement);
      
      analyzer.fftSize = 256;
      analyzer.smoothingTimeConstant = 0.8;
      
      source.connect(analyzer);
      analyzer.connect(audioContext.destination);
      
      const bufferLength = analyzer.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);
      
      contextRef.current = audioContext;
      analyzerRef.current = analyzer;
      sourceRef.current = source;
      dataArrayRef.current = dataArray;
      
      setAudioData(prev => ({ ...prev, isAnalyzing: true }));
      
      const analyze = () => {
        if (!analyzer || !dataArray) return;
        
        analyzer.getByteFrequencyData(dataArray);
        
        // 计算音量（平均值）
        const volume = dataArray.reduce((sum, value) => sum + value, 0) / dataArray.length / 255;
        
        // 计算主要频率（最大值的索引）
        let maxIndex = 0;
        let maxValue = 0;
        for (let i = 0; i < dataArray.length; i++) {
          if (dataArray[i] > maxValue) {
            maxValue = dataArray[i];
            maxIndex = i;
          }
        }
        const frequency = (maxIndex / dataArray.length) * (audioContext.sampleRate / 2);
        
        setAudioData(prev => ({
          ...prev,
          volume,
          frequency,
        }));
        
        animationRef.current = requestAnimationFrame(analyze);
      };
      
      analyze();
    } catch (error) {
      console.error('音频分析初始化失败:', error);
    }
  };

  stopAnalyzingRef.current = () => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
    
    if (contextRef.current) {
      contextRef.current.close();
      contextRef.current = null;
    }
    
    analyzerRef.current = null;
    sourceRef.current = null;
    dataArrayRef.current = null;
    
    setAudioData(prev => ({ ...prev, isAnalyzing: false, volume: 0, frequency: 0 }));
  };

  useEffect(() => {
    if (!audioElement) {
      // 清理状态
      stopAnalyzingRef.current?.();
      return;
    }

    const handlePlay = () => {
      if (!analyzerRef.current) {
        startAnalyzingRef.current?.();
      }
    };

    const handlePause = () => {
      stopAnalyzingRef.current?.();
    };

    const handleEnded = () => {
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

  return audioData;
};