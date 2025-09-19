export interface AudioConfig {
  accessToken: string;
  endpoint: string;
  voice: string;
  appid: string;
}

export interface AppConfig {
  audioAI: AudioConfig;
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