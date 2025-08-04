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
      console.log('Live2D setLipSync called with volume:', vol);
      
      if (!live2dRef.current) {
        console.warn('Live2D ref is null');
        return;
      }
      
      const instance = live2dRef.current;
      const mouthValue = Math.min(vol * 2, 1);
      
      console.log('Attempting to set mouth parameter to:', mouthValue);
      
      // 尝试多种可能的API调用方式和参数名称
      const apiAttempts = [
        {
          name: 'instance.setParameterValue(ParamMouthOpenY)',
          call: () => instance.setParameterValue('ParamMouthOpenY', mouthValue)
        },
        {
          name: 'instance.model.setParameterValue(ParamMouthOpenY)',
          call: () => instance.model?.setParameterValue('ParamMouthOpenY', mouthValue)
        },
        {
          name: 'instance.app.model.setParameterValue(ParamMouthOpenY)',
          call: () => instance.app?.model?.setParameterValue('ParamMouthOpenY', mouthValue)
        },
        {
          name: 'instance.setParamValue(ParamMouthOpenY)',
          call: () => instance.setParamValue('ParamMouthOpenY', mouthValue)
        },
        {
          name: 'instance.updateParam(ParamMouthOpenY)',
          call: () => instance.updateParam('ParamMouthOpenY', mouthValue)
        },
        // 尝试其他可能的参数名称
        {
          name: 'instance.setParameterValue(PARAM_MOUTH_OPEN_Y)',
          call: () => instance.setParameterValue('PARAM_MOUTH_OPEN_Y', mouthValue)
        },
        {
          name: 'instance.setParameterValue(MouthOpen)',
          call: () => instance.setParameterValue('MouthOpen', mouthValue)
        }
      ];
      
      let success = false;
      
      for (const attempt of apiAttempts) {
        try {
          attempt.call();
          console.log(`✅ Success with ${attempt.name}`);
          success = true;
          break;
        } catch (error) {
          console.log(`❌ Failed with ${attempt.name}:`, error instanceof Error ? error.message : String(error));
        }
      }
      
      if (!success) {
        console.warn('All API attempts failed for setLipSync');
      }
    },
    playMotion: (motionName: string) => {
      console.log('Live2D playMotion called with:', motionName);
      
      if (!live2dRef.current) {
        console.warn('Live2D ref is null');
        return;
      }
      
      const instance = live2dRef.current;
      
      // 尝试多种动作API调用方式，使用模型文件中的正确组名
      const motionAttempts = [
        {
          name: 'instance.startMotion(Idle)',
          call: () => instance.startMotion('Idle', 0, 3) // 使用模型中定义的组名
        },
        {
          name: 'instance.startMotion(TapBody)',
          call: () => instance.startMotion('TapBody', 0, 3)
        },
        {
          name: 'instance.model.startMotion(Idle)',
          call: () => instance.model?.startMotion('Idle', 0, 3)
        },
        {
          name: 'instance.app.model.startMotion(Idle)',
          call: () => instance.app?.model?.startMotion('Idle', 0, 3)
        },
        {
          name: 'instance.playMotion',
          call: () => instance.playMotion(motionName)
        }
      ];
      
      let success = false;
      
      for (const attempt of motionAttempts) {
        try {
          attempt.call();
          console.log(`✅ Motion success with ${attempt.name}`);
          success = true;
          break;
        } catch (error) {
          console.log(`❌ Motion failed with ${attempt.name}:`, error instanceof Error ? error.message : String(error));
        }
      }
      
      if (!success) {
        console.warn('All motion API attempts failed');
      }
    },
    setExpression: (expressionName: string) => {
      console.log('Live2D setExpression called with:', expressionName);
      
      if (!live2dRef.current) {
        console.warn('Live2D ref is null');
        return;
      }
      
      const instance = live2dRef.current;
      
      // 尝试多种表情API调用方式
      const expressionAttempts = [
        {
          name: 'instance.setExpression',
          call: () => instance.setExpression(expressionName)
        },
        {
          name: 'instance.model.setExpression',
          call: () => instance.model?.setExpression(expressionName)
        },
        {
          name: 'instance.app.model.setExpression',
          call: () => instance.app?.model?.setExpression(expressionName)
        }
      ];
      
      let success = false;
      
      for (const attempt of expressionAttempts) {
        try {
          attempt.call();
          console.log(`✅ Expression success with ${attempt.name}`);
          success = true;
          break;
        } catch (error) {
          console.log(`❌ Expression failed with ${attempt.name}:`, error instanceof Error ? error.message : String(error));
        }
      }
      
      if (!success) {
        console.warn('All expression API attempts failed');
      }
    },
  }));

  // 处理嘴唇同步
  useEffect(() => {
    console.log('Live2D useEffect - isPlaying:', isPlaying, 'volume:', volume);
    
    if (!isPlaying) {
      console.log('Not playing, setting mouth to closed');
      // 停止播放时关闭嘴巴 - 使用imperative handle中的方法
      if (live2dRef.current) {
        // 尝试通过ref调用setLipSync方法
        try {
          const controller = live2dRef.current as any;
          if (controller.setLipSync) {
            controller.setLipSync(0);
          }
        } catch (e) {
          console.log('Failed to set lip sync via ref');
        }
      }
      return;
    }

    console.log('Playing - attempting to set lip sync with volume:', volume);
    // 播放时根据音量调整嘴巴开合
    if (live2dRef.current) {
      try {
        const controller = live2dRef.current as any;
        if (controller.setLipSync) {
          controller.setLipSync(volume);
          console.log('Successfully called setLipSync via ref with volume:', volume);
        } else {
          console.warn('setLipSync method not available on Live2D ref');
        }
      } catch (e) {
        console.error('Error calling setLipSync:', e);
      }
    } else {
      console.warn('Live2D ref is null in useEffect');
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
        onLoadSuccess={(instance: any) => {
          console.log('Live2D 模型加载成功');
          console.log('Live2D instance from onLoadSuccess:', instance);
          console.log('Live2D ref:', live2dRef.current);
          
          // 保存实例引用
          live2dRef.current = instance || live2dRef.current;
          
          const targetInstance = live2dRef.current;
          
          if (targetInstance) {
            console.log('=== Live2D Instance Analysis ===');
            console.log('Instance:', targetInstance);
            console.log('Instance type:', typeof targetInstance);
            console.log('Instance constructor:', targetInstance.constructor?.name);
            
            // 深度检查所有属性和方法
            const allProps = new Set();
            let currentObj = targetInstance;
            
            while (currentObj && currentObj !== Object.prototype) {
              Object.getOwnPropertyNames(currentObj).forEach(prop => allProps.add(prop));
              currentObj = Object.getPrototypeOf(currentObj);
            }
            
            console.log('All available properties and methods:');
            Array.from(allProps).sort().forEach(prop => {
              try {
                const value = (targetInstance as any)[prop as string];
                const type = typeof value;
                console.log(`  ${prop}: ${type}${type === 'function' ? '()' : ''}`);
                
                // 特别关注可能的Live2D相关属性
                if (typeof prop === 'string' && (
                    prop.toLowerCase().includes('param') || 
                    prop.toLowerCase().includes('model') || 
                    prop.toLowerCase().includes('live2d') ||
                    prop.toLowerCase().includes('motion') ||
                    prop.toLowerCase().includes('expression'))) {
                  console.log(`    ★ IMPORTANT: ${prop} = `, value);
                }
              } catch (e) {
                console.log(`  ${prop}: [Error accessing property]`);
              }
            });
            
            // 尝试找到正确的API
            console.log('=== Attempting to find correct API ===');
            
            // 检查是否有model属性
            if (targetInstance.model) {
              console.log('Found model property:', targetInstance.model);
              const model = targetInstance.model;
              console.log('Model methods:', Object.getOwnPropertyNames(model));
              
              // 检查model上的参数设置方法
              if (model.setParameterValue) {
                console.log('Found model.setParameterValue method');
                model.setParameterValue('ParamMouthOpenY', 0);
              }
            }
            
            // 检查是否有app属性
            if (targetInstance.app) {
              console.log('Found app property:', targetInstance.app);
              const app = targetInstance.app;
              if (app.model) {
                console.log('Found app.model:', app.model);
              }
            }
            
            // 直接尝试各种可能的方法
            const methodsToTry = [
              () => targetInstance.setParameterValue?.('ParamMouthOpenY', 0),
              () => targetInstance.setParamValue?.('ParamMouthOpenY', 0),
              () => targetInstance.updateParam?.('ParamMouthOpenY', 0),
              () => targetInstance.model?.setParameterValue?.('ParamMouthOpenY', 0),
              () => targetInstance.app?.model?.setParameterValue?.('ParamMouthOpenY', 0),
            ];
            
            methodsToTry.forEach((method, index) => {
              try {
                method();
                console.log(`Method ${index} worked!`);
              } catch (e) {
                console.log(`Method ${index} failed:`, e instanceof Error ? e.message : String(e));
              }
            });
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