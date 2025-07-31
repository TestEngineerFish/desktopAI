# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

这是一个基于React的AI对话调试工具，支持文本对话和音频生成功能。项目使用TypeScript编写，采用Create React App构建，并使用Tailwind CSS进行样式管理。

## 开发命令

### 启动开发服务器
```bash
npm start
```
应用将在 http://localhost:3000 启动

### 构建生产版本
```bash
npm run build
```
构建文件输出到 `build/` 目录

### 运行测试
```bash
npm test
```
使用Jest测试框架运行测试

### 弹出配置（不推荐）
```bash
npm run eject
```

## 核心架构

### 目录结构
```
src/
├── components/          # React组件
│   ├── AudioPlayer.tsx   # 音频播放器组件
│   ├── ChatInterface.tsx # 主聊天界面（应用入口组件）
│   ├── ConfigPanel.tsx   # 配置面板（AI服务配置）
│   ├── MessageInput.tsx  # 消息输入组件
│   ├── MessageItem.tsx   # 单条消息展示组件
│   └── MessageList.tsx   # 消息列表组件
├── hooks/               # 自定义React Hooks
│   ├── useAI.ts         # AI服务调用和状态管理
│   └── useConfig.ts     # 配置持久化管理
├── services/            # 业务服务层
│   ├── aiService.ts     # AI文本服务（支持流式响应）
│   └── audioService.ts  # 音频TTS服务
├── types/               # TypeScript类型定义
│   └── index.ts         # 统一类型导出
└── App.tsx              # 应用根组件
```

### 关键组件说明

- **ChatInterface**: 主界面组件，整合聊天功能和配置管理
- **useAI Hook**: 核心业务逻辑，管理消息状态、AI调用和音频生成
- **AIService**: 封装OpenAI API调用，支持普通和流式响应
- **AudioService**: 处理TTS音频生成和资源管理

### 状态管理模式

项目使用React Hooks进行状态管理：
- `useAI`: 管理聊天消息、AI调用状态和音频生成
- `useConfig`: 管理AI服务配置和本地存储持久化
- 消息状态包含加载状态、音频URL、错误信息等

### API集成

- 支持OpenAI兼容的文本生成API
- 支持OpenAI TTS音频生成API
- 使用Axios进行HTTP请求
- 支持流式响应处理（Server-Sent Events）

## 技术栈

- **框架**: React 19 + TypeScript 4.9
- **构建工具**: Create React App (react-scripts 5.0)
- **样式**: Tailwind CSS 3.4
- **动画**: Framer Motion 12.23
- **表单**: React Hook Form 7.61
- **HTTP客户端**: Axios 1.11
- **测试**: Jest + Testing Library

## 开发注意事项

### 配置管理
- AI服务配置存储在浏览器localStorage中
- 配置包括API密钥、端点URL、模型参数等
- 使用useConfig Hook统一管理配置持久化

### 音频资源管理
- 音频文件使用Blob URL进行内存管理
- 组件卸载时自动释放音频资源
- 支持音频重新生成功能

### 错误处理
- API错误统一处理并显示用户友好提示
- 音频生成失败时提供重试机制
- 网络超时设置（文本30秒，音频60秒）

### 流式响应
- AI文本响应使用流式处理，提供实时反馈
- 使用AsyncGenerator处理Server-Sent Events
- 文本和音频生成并行处理，优化用户体验