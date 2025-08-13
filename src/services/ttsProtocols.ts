import { v4 as uuid } from 'uuid';

export enum MsgType {
  FullClientRequest = 0x1,      // 0b0001
  AudioOnlyServer = 0xB,        // 0b1011
  ErrorMessage = 0xF,           // 0b1111
}

export interface Message {
  type: MsgType;
  sequence?: number;
  payload: Uint8Array;
  toString(): string;
}

export interface TTSRequest {
  app: {
    appid: string;
    token: string;
    cluster: string;
  };
  user: {
    uid: string;
  };
  audio: {
    voice_type: string;
    encoding: string;
  };
  request: {
    reqid: string;
    text: string;
    operation: string;
    extra_param: string;
    with_timestamp: string;
  };
}

export interface TTSMessage {
  type: MsgType;
  sequence?: number;
  payload: Uint8Array;
}

export class TTSProtocolHandler {
  static generateRequestId(): string {
    return uuid();
  }

  static generateUID(): string {
    return uuid();
  }

  static voiceToCluster(voice: string): string {
    if (voice.startsWith('S_')) {
      return 'volcano_icl';
    }
    return 'volcano_tts';
  }

  static createTTSRequest(
    appid: string,
    token: string,
    cluster: string | undefined,
    voiceType: string,
    text: string,
    encoding: string = 'mp3'
  ): TTSRequest {
    return {
      app: {
        appid,
        token,
        cluster: cluster || this.voiceToCluster(voiceType),
      },
      user: {
        uid: this.generateUID(),
      },
      audio: {
        voice_type: voiceType,
        encoding,
      },
      request: {
        reqid: this.generateRequestId(),
        text,
        operation: 'submit',
        extra_param: JSON.stringify({
          disable_markdown_filter: false,
        }),
        with_timestamp: '1',
      },
    };
  }

  static async sendFullRequest(ws: any, data: Uint8Array): Promise<void> {
    return new Promise((resolve, reject) => {
      if (ws.readyState !== 1) {
        reject(new Error('WebSocket is not open'));
        return;
      }
      
      try {
        // 构建二进制协议头部
        const header = new ArrayBuffer(4);
        const headerView = new DataView(header);
        
        // 协议版本(4位) + 头部大小(4位) + 消息类型(4位) + 标志位(4位) + 
        // 序列化方法(4位) + 压缩方法(4位) + 保留字段(8位)
        const protocolVersion = 0x1;  // 版本1
        const headerSize = 0x1;       // 4字节头部
        const messageType = MsgType.FullClientRequest; // 0x1
        const flags = 0x0;            // 无特殊标志
        const serialization = 0x1;    // JSON序列化
        const compression = 0x0;      // 无压缩
        const reserved = 0x0;         // 保留字段
        
        // 组装第一个字节: 协议版本(4) + 头部大小(4)
        const byte1 = (protocolVersion << 4) | headerSize;
        // 组装第二个字节: 消息类型(4) + 标志位(4) 
        const byte2 = (messageType << 4) | flags;
        // 组装第三个字节: 序列化方法(4) + 压缩方法(4)
        const byte3 = (serialization << 4) | compression;
        // 组装第四个字节: 保留字段(8)
        const byte4 = reserved;
        
        headerView.setUint8(0, byte1);
        headerView.setUint8(1, byte2);
        headerView.setUint8(2, byte3);
        headerView.setUint8(3, byte4);
        
        // 合并头部和数据
        const message = new Uint8Array(header.byteLength + data.byteLength);
        message.set(new Uint8Array(header), 0);
        message.set(data, header.byteLength);
        
        console.log('📤 发送二进制消息:', {
          headerSize: header.byteLength,
          payloadSize: data.byteLength,
          totalSize: message.byteLength,
          header: Array.from(new Uint8Array(header)).map(b => '0x' + b.toString(16).padStart(2, '0')).join(' ')
        });
        
        ws.send(message);
        resolve();
      } catch (error) {
        reject(error);
      }
    });
  }

  static async receiveMessage(ws: any, timeout: number = 30000): Promise<TTSMessage> {
    return new Promise((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        reject(new Error('Message receive timeout'));
      }, timeout);

      const messageHandler = async (event: MessageEvent) => {
        try {
          clearTimeout(timeoutId);
          ws.removeEventListener('message', messageHandler as any);
          ws.removeEventListener('error', errorHandler as any);
          ws.removeEventListener('close', closeHandler as any);

          let arrayBuffer: ArrayBuffer;
          const data = (event as any).data;

          if (data instanceof ArrayBuffer) {
            arrayBuffer = data;
          } else if (data instanceof Blob) {
            arrayBuffer = await data.arrayBuffer();
          } else if (typeof data === 'string') {
            // 服务器返回文本错误
            console.error('❌ 收到文本消息:', data);
            reject(new Error(data));
            return;
          } else {
            reject(new Error('Unsupported message data type'));
            return;
          }

          const buffer = new Uint8Array(arrayBuffer);

          if (buffer.length < 4) {
            reject(new Error('Invalid message format'));
            return;
          }

          console.log('📥 收到原始二进制数据:', {
            size: buffer.length,
            header: Array.from(buffer.slice(0, Math.min(8, buffer.length))).map(b => '0x' + b.toString(16).padStart(2, '0')).join(' ')
          });

          // 解析消息头部（根据官方协议）
          const byte1 = buffer[0];
          const byte2 = buffer[1];
          
          // 提取消息类型（第二个字节的高4位）
          const messageType = (byte2 & 0xF0) >> 4;
          const flags = byte2 & 0x0F;
          
          console.log('📥 解析消息头部:', {
            byte1: '0x' + byte1.toString(16),
            byte2: '0x' + byte2.toString(16),
            messageType: messageType,
            flags: flags
          });

          let sequence: number | undefined;
          let payloadStart = 4;

          // 检查是否有序列号（根据flags判断）
          if (flags === 0x1 || flags === 0x2 || flags === 0x3) {
            if (buffer.length < 8) {
              reject(new Error('Invalid message format - missing sequence'));
              return;
            }
            // 注意 DataView 偏移
            sequence = new DataView(buffer.buffer, buffer.byteOffset + 4, 4).getInt32(0, false); // big-endian
            payloadStart = 8;
          }

          const payload = buffer.slice(payloadStart);

          console.log('📥 解析消息完成:', {
            type: messageType,
            sequence: sequence,
            payloadSize: payload.length
          });

          resolve({
            type: messageType as MsgType,
            sequence,
            payload,
          });
        } catch (error) {
          console.error('❌ 消息解析失败:', error);
          reject(error);
        }
      };

      const errorHandler = (error: Event) => {
        clearTimeout(timeoutId);
        ws.removeEventListener('message', messageHandler as any);
        ws.removeEventListener('error', errorHandler as any);
        ws.removeEventListener('close', closeHandler as any);
        reject(new Error('WebSocket error: ' + (error as any)?.message));
      };

      const closeHandler = (event: CloseEvent) => {
        clearTimeout(timeoutId);
        ws.removeEventListener('message', messageHandler as any);
        ws.removeEventListener('error', errorHandler as any);
        ws.removeEventListener('close', closeHandler as any);
        reject(new Error('WebSocket closed unexpectedly: ' + event.code + ' ' + event.reason));
      };

      ws.addEventListener('message', messageHandler as any);
      ws.addEventListener('error', errorHandler as any);
      ws.addEventListener('close', closeHandler as any);
    });
  }

  static combineAudioChunks(chunks: Uint8Array[]): Uint8Array {
    if (chunks.length === 0) return new Uint8Array(0);
    
    // 计算总长度
    const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
    
    // 创建结果数组
    const result = new Uint8Array(totalLength);
    
    // 逐个复制数据块
    let offset = 0;
    for (const chunk of chunks) {
      result.set(chunk, offset);
      offset += chunk.length;
    }
    
    return result;
  }
}