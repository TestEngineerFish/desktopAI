# AI调试助手

一个基于React的AI对话调试工具，支持文本对话和音频生成功能。

## 功能特性

✅ **文本对话**: 支持与多种AI模型进行文本对话  
✅ **音频生成**: AI回复自动生成语音并播放  
✅ **配置管理**: 可配置文本AI和音频AI的各种参数  
✅ **系统提示**: 支持自定义系统提示词  
✅ **流式响应**: 支持AI流式回复，实时显示生成内容  
✅ **消息动画**: 优雅的消息出现动画效果  
✅ **音频控制**: 内置音频播放器，支持播放控制  
✅ **配置持久化**: 自动保存配置到本地存储  

## 技术栈

- **前端框架**: React 19 + TypeScript
- **样式系统**: Tailwind CSS
- **动画库**: Framer Motion
- **表单管理**: React Hook Form
- **HTTP客户端**: Axios
- **构建工具**: Create React App

## 快速开始

### 安装依赖

```bash
npm install
```

### 启动后端（服务端 LangChain）

1. 安装服务端依赖：

```bash
npm i express cors dotenv @langchain/core @langchain/langgraph @langchain/langgraph-checkpoint
```

2. 配置环境变量（Anthropic 例子）：

```bash
export ANTHROPIC_API_KEY=你的Key
```

3. 启动服务端：

```bash
npm run server
```

默认监听 `http://localhost:4000`，并提供 `POST /api/weather` 接口。

### 启动开发服务器

```bash
npm start
```

应用将在 http://localhost:3000 启动

### 配置AI服务

1. 点击右上角的齿轮图标打开配置面板
2. 在"文本AI"标签页配置:
   - API Key: 您的AI服务API密钥
   - Base URL: API端点地址 (如: https://api.openai.com/v1)
   - 模型: 要使用的模型名称 (如: gpt-3.5-turbo)
   - 温度: 生成文本的随机性 (0-2)
   - 最大Token数: 每次请求的最大Token数

3. 在"音频AI"标签页配置:
   - API Key: 音频服务的API密钥
   - Base URL: 音频API端点
   - 模型: TTS模型 (如: tts-1)
   - 声音: 语音类型 (alloy, echo, fable, onyx, nova, shimmer)
   - 语速: 播放速度 (0.25-4.0)

4. 在"系统提示"标签页设置系统提示词

5. 点击"保存"按钮

### 开始对话

配置完成后，在底部输入框输入消息即可开始与AI对话。AI的回复会自动生成对应的音频并播放。

此外，示例中已经将天气查询代理下沉到后端。前端通过代理调用后端接口：

```ts
// src/services/aiService.ts 已提供封装
import { askWeather } from './services/aiService';

async function demo() {
  const res = await askWeather('what is the weather outside?', '1');
  console.log(res);
}
```

也可直接 curl：

```bash
curl -X POST http://localhost:3000/api/weather \
  -H "Content-Type: application/json" \
  -d '{"message":"what is the weather outside?","userId":"1"}'
```

说明：开发态下通过 `src/setupProxy.js` 反向代理到 `http://localhost:4000`，因此前端同源直接请求 `/api/weather` 即可。

## 支持的AI服务

- OpenAI GPT系列模型
- OpenAI TTS语音合成
- 其他兼容OpenAI API格式的服务

## 项目结构

```
src/
├── components/           # React组件
│   ├── AudioPlayer.tsx   # 音频播放器
│   ├── ChatInterface.tsx # 主界面
│   ├── ConfigPanel.tsx   # 配置面板
│   ├── MessageInput.tsx  # 消息输入
│   ├── MessageItem.tsx   # 消息项
│   └── MessageList.tsx   # 消息列表
├── hooks/               # 自定义Hooks
│   ├── useAI.ts        # AI调用逻辑
│   └── useConfig.ts    # 配置管理
├── services/           # 服务层
│   ├── aiService.ts    # AI服务封装
│   └── audioService.ts # 音频服务封装
├── types/              # TypeScript类型
│   └── index.ts        # 类型定义
└── App.tsx             # 应用入口
```

## 注意事项

- 请确保API Key的安全性，不要在生产环境中暴露
- 音频文件会自动管理内存，无需手动清理
- 配置数据保存在浏览器本地存储中
- 应用运行在 http://localhost:3000

## 可用脚本

### `npm start`
启动开发服务器，应用会在浏览器中自动打开

### `npm run build`
构建生产版本到 `build` 文件夹

### `npm test`
启动测试运行器

## 许可证

MIT License
