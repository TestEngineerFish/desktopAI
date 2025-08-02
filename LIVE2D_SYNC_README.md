# Live2D 音频同步功能说明

## 功能概述

已为项目添加了Live2D模型与音频播放的同步功能，包括：

1. **嘴唇同步** - Live2D模型会根据音频的音量大小张嘴说话
2. **动作表情** - 播放音频时会有相应的动作和表情变化
3. **实时音频分析** - 分析音频频率和音量数据
4. **智能动作触发** - 根据音量大小触发不同程度的动作

## 新增文件

### 1. `src/hooks/useAudioAnalyzer.ts`
音频分析Hook，用于：
- 实时分析音频音量和频率
- 处理Web Audio API
- 管理音频上下文的生命周期

### 2. `src/components/Live2DController.tsx`
增强版Live2D控制器，支持：
- 嘴唇同步控制 (`ParamMouthOpenY`)
- 表情管理
- 动作触发
- 眨眼等细节动作

## 修改的文件

### 1. `src/components/AudioPlayer.tsx`
- 集成了音频分析功能
- 添加了音频数据回调
- 支持播放状态变化通知

### 2. `src/components/ChatInterface.tsx`
- 集成Live2D控制器
- 处理音频数据传递
- 管理播放状态

### 3. `src/components/MessageList.tsx` 和 `src/components/MessageItem.tsx`
- 传递音频回调函数
- 支持Live2D同步功能

## 功能特性

### 嘴唇同步
- 基于音频音量实时调整嘴巴开合度
- 音量越大，嘴巴张得越大
- 停止播放时自动关闭嘴巴

### 动作系统
- **高音量**(>0.3): 触发点头或挥手动作
- **中音量**(0.15-0.3): 轻微点头
- **低音量*(<0.15): 基础嘴型变化
- 随机眨眼动作增加真实感

### 表情管理
- 播放时设置为开心表情
- 停止播放时恢复默认表情
- 空闲时随机轻微动作

## Live2D模型参数

使用的标准Live2D参数：
- `ParamMouthOpenY`: 嘴巴开合
- `ParamMouthForm`: 嘴型形状
- `ParamEyeLOpen`: 左眼开合
- `ParamEyeROpen`: 右眼开合

## 使用方法

1. 启动应用后，Live2D模型会自动加载
2. 发送消息给AI，获得语音回复
3. 播放音频时，Live2D模型会自动同步说话动作
4. 可以通过调整音频音量来观察不同的动作效果

## 技术实现

- 使用Web Audio API进行实时音频分析
- 通过AnalyserNode获取频率和音量数据
- 使用React Refs进行Live2D控制器通信
- 实现了音频播放状态的全局管理

## 注意事项

1. 需要用户首次交互后才能启用音频分析（浏览器安全限制）
2. Live2D模型参数名称可能因模型而异，如需更换模型请相应调整参数名
3. 音频分析会消耗一定的CPU资源，在低性能设备上可能需要优化
4. 建议使用支持Web Audio API的现代浏览器

## 自定义配置

可以在 `Live2DController.tsx` 中调整：
- 音量敏感度
- 动作触发阈值
- 表情切换逻辑
- 动作频率和类型