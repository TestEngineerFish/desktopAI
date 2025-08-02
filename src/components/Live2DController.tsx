import React, { useRef, useEffect, useImperativeHandle, forwardRef } from 'react';
// @ts-ignore
import Live2D from 'react-live2d';

interface Live2DControllerProps {
  modelPath?: string;
  width?: number;
  height?: number;
  right?: string;
  bottom?: string;
  volume?: number;
  isPlaying?: boolean;
}

export interface Live2DControllerRef {
  setLipSync: (volume: number) => void;
  playMotion: (motionName: string) => void;
  setExpression: (expressionName: string) => void;
}

const Live2DController = forwardRef<Live2DControllerRef, Live2DControllerProps>(({
  modelPath = "/Resources/Hiyori/Hiyori.model3.json",
  width = 250,
  height = 400,
  right = "20px",
  bottom = "20px",
  volume = 0,
  isPlaying = false,
}, ref) => {
  const live2dRef = useRef<any>(null);
  const lastVolumeRef = useRef(0);
  const motionTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // 暴露控制方法给父组件
  useImperativeHandle(ref, () => ({
    setLipSync: (vol: number) => {
      if (live2dRef.current && live2dRef.current.setParameterValue) {
        // Live2D 嘴巴开合参数，通常是 "ParamMouthOpenY"
        const mouthValue = Math.min(vol * 2, 1); // 放大音量效果
        live2dRef.current.setParameterValue('ParamMouthOpenY', mouthValue);
      }
    },
    playMotion: (motionName: string) => {
      if (live2dRef.current && live2dRef.current.startMotion) {
        live2dRef.current.startMotion('base', motionName, 3);
      }
    },
    setExpression: (expressionName: string) => {
      if (live2dRef.current && live2dRef.current.setExpression) {
        live2dRef.current.setExpression(expressionName);
      }
    },
  }));

  // 处理嘴唇同步
  useEffect(() => {
    if (!isPlaying) {
      // 停止播放时关闭嘴巴
      if (live2dRef.current && live2dRef.current.setParameterValue) {
        live2dRef.current.setParameterValue('ParamMouthOpenY', 0);
      }
      return;
    }

    // 根据音量调整嘴巴开合
    if (live2dRef.current && live2dRef.current.setParameterValue) {
      const mouthValue = Math.min(volume * 1.5, 1);
      live2dRef.current.setParameterValue('ParamMouthOpenY', mouthValue);
      
      // 添加一些嘴巴形状的变化
      if (volume > 0.1) {
        const mouthForm = Math.sin(Date.now() * 0.01) * 0.2 + 0.5;
        live2dRef.current.setParameterValue('ParamMouthForm', mouthForm);
      }
    }

    lastVolumeRef.current = volume;
  }, [volume, isPlaying]);

  // 处理说话时的动作
  useEffect(() => {
    if (!isPlaying || volume < 0.05) return;

    // 清除之前的动作超时
    if (motionTimeoutRef.current) {
      clearTimeout(motionTimeoutRef.current);
    }

    // 根据音量触发不同的动作
    const triggerMotion = () => {
      if (!live2dRef.current) return;

      if (volume > 0.3) {
        // 高音量：点头或挥手
        const motions = ['nod', 'wave'];
        const randomMotion = motions[Math.floor(Math.random() * motions.length)];
        if (live2dRef.current.startMotion) {
          live2dRef.current.startMotion('base', randomMotion, 2);
        }
      } else if (volume > 0.15) {
        // 中音量：轻微点头
        if (live2dRef.current.startMotion) {
          live2dRef.current.startMotion('base', 'nod', 1);
        }
      }

      // 眨眼动作
      if (Math.random() > 0.7) {
        if (live2dRef.current.setParameterValue) {
          live2dRef.current.setParameterValue('ParamEyeLOpen', 0);
          live2dRef.current.setParameterValue('ParamEyeROpen', 0);
          setTimeout(() => {
            if (live2dRef.current && live2dRef.current.setParameterValue) {
              live2dRef.current.setParameterValue('ParamEyeLOpen', 1);
              live2dRef.current.setParameterValue('ParamEyeROpen', 1);
            }
          }, 150);
        }
      }
    };

    // 设置动作触发延迟
    motionTimeoutRef.current = setTimeout(triggerMotion, Math.random() * 2000 + 1000);

    return () => {
      if (motionTimeoutRef.current) {
        clearTimeout(motionTimeoutRef.current);
      }
    };
  }, [volume, isPlaying]);

  // 空闲时的动作
  useEffect(() => {
    if (isPlaying) return;

    const idleInterval = setInterval(() => {
      if (!live2dRef.current) return;

      // 随机眨眼
      if (Math.random() > 0.8) {
        if (live2dRef.current.setParameterValue) {
          live2dRef.current.setParameterValue('ParamEyeLOpen', 0);
          live2dRef.current.setParameterValue('ParamEyeROpen', 0);
          setTimeout(() => {
            if (live2dRef.current && live2dRef.current.setParameterValue) {
              live2dRef.current.setParameterValue('ParamEyeLOpen', 1);
              live2dRef.current.setParameterValue('ParamEyeROpen', 1);
            }
          }, 200);
        }
      }

      // 随机轻微动作
      if (Math.random() > 0.9) {
        if (live2dRef.current.startMotion) {
          live2dRef.current.startMotion('base', 'idle', 1);
        }
      }
    }, 3000);

    return () => clearInterval(idleInterval);
  }, [isPlaying]);

  return (
    <div className="fixed z-10 pointer-events-none">
      <Live2D
        ref={live2dRef}
        modelPath={modelPath}
        width={width}
        height={height}
        right={right}
        bottom={bottom}
        onLoadSuccess={() => {
          console.log('Live2D 模型加载成功');
          // 初始化参数
          if (live2dRef.current && live2dRef.current.setParameterValue) {
            live2dRef.current.setParameterValue('ParamMouthOpenY', 0);
            live2dRef.current.setParameterValue('ParamEyeLOpen', 1);
            live2dRef.current.setParameterValue('ParamEyeROpen', 1);
          }
        }}
        onLoadError={(error: any) => {
          console.error('Live2D 模型加载失败:', error);
        }}
      />
    </div>
  );
});

Live2DController.displayName = 'Live2DController';

export default Live2DController;