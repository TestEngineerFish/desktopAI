/* Simple server-side agent with Express (DashScope compatible mode) */
// import { createAgent, MemorySaver } from "langchain";
const { z } = require('zod');
const { createAgent, MemorySaver, initChatModel } = require("langchain");
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { ChatOpenAI } = require('@langchain/openai');
const { getWeather, getUserLocation } = require('./tools');
const checkpointer = new MemorySaver();


const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// Use environment variable for Aliyun key
const aliyunKey = process.env.ALIYUN_API_KEY;
if (!aliyunKey) {
  console.warn('[server] 缺少 ALIYUN_API_KEY 环境变量，/api/sendMessage 可能返回 401');
}

const systemPrompt = `You are an expert weather forecaster, who speaks in puns.

You have access to two tools:

- get_weather_for_location: use this to get the weather for a specific location
- get_user_location: use this to get the user's location

If a user asks you for the weather, make sure you know the location. If you can tell from the question that they mean whereever they are, use the get_user_location tool to find their location.`;

const responseFormat = z.object({
    conditions: z.string(),
    punny_response: z.string(),
});

const aliyunModel = new ChatOpenAI({
  apiKey: aliyunKey,
  model: "qwen-plus",
  temperature: 0,
  configuration: {
    baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
  },
});

const selectModel = (state) => {
    // const messageCount = state.messages.length;
  
    // if (messageCount > 10) {
    //   return new ChatOpenAI({ model: "gpt-4.1" });
    // }
    return aliyunModel;
  };

const agent = createAgent({
    llm: selectModel,
    prompt: systemPrompt,
    tools: [getWeather, getUserLocation],
    responseFormat,
});

// aliyunAgent.bindTools([getWeather, getUserLocation])


app.post('/api/sendMessage', async (req, res) => {
  try {
    console.log('[weather] incoming body:', req.body);
    const { message } = req.body || {};
    const config = {
        configurable: { thread_id: "1" },
        context: { user_id: "1" },
    };
    const input = message;
    const result = await agent.invoke(
        { messages: [{ role: "user", content: input }] },
        config
    );
    const value = result.structuredResponse["punny_response"];
    console.log('[agent value]', value);
    console.log('[agent result]', result);
    return res.json({ ok: true, data: value });
  } catch (err) {
    console.error('weather error', err && err.stack ? err.stack : err);
    return res.status(500).json({ ok: false, error: err && err.message ? err.message : 'unknown error' });
  }
});

app.get('/healthz', (_req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`[server] listening on http://localhost:${PORT}`);
});


