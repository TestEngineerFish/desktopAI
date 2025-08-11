export interface AIConfig {
  key: string;
  baseUrl: string;
  model: string;
  temperature?: number;
  maxTokens?: number;
}

export interface AudioConfig {
  key: string;
  baseUrl: string;
  model: string;
  voice?: string;
  speed?: number;
  volume?: number;
  language?: string;
  emotion?: string;
  style?: string;
}

export interface AppConfig {
  textAI: AIConfig;
  audioAI: AudioConfig;
  systemPrompt: string;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  audioUrl?: string;
  isLoading?: boolean;
  isStreaming?: boolean;
  isGeneratingAudio?: boolean;
  isStreamingTTS?: boolean;
  audioError?: string;
}

export interface ChatSession {
  id: string;
  messages: Message[];
  config: AppConfig;
  createdAt: number;
  updatedAt: number;
}

export interface AIResponse {
  content: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

export interface AudioResponse {
  audioUrl: string;
  format: string;
}

export interface APIError {
  message: string;
  code?: string;
  status?: number;
}