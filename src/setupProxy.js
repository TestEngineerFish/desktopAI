const { createProxyMiddleware } = require('http-proxy-middleware');
const url = require('url');

module.exports = function(app) {
  app.use(
    '/ttsws',
    createProxyMiddleware({
      target: 'https://openspeech.bytedance.com',
      changeOrigin: true,
      ws: true,
      secure: true,
      pathRewrite: { '^/ttsws': '/api/v1/tts/ws_binary' },
      onProxyReq: (proxyReq, req) => {
        const parsed = url.parse(req.url, true);
        const token = parsed.query.token;
        if (token) {
          proxyReq.setHeader('Authorization', `Bearer;${token}`);
        }
      },
      onProxyReqWs: (proxyReq, req) => {
        const parsed = url.parse(req.url, true);
        const token = parsed.query.token;
        if (token) {
          proxyReq.setHeader('Authorization', `Bearer;${token}`);
        }
      },
    })
  );

  // HTTP TTS 代理，避免浏览器直连跨域，注入 Authorization 头
  app.use(
    '/tts',
    createProxyMiddleware({
      target: 'https://openspeech.bytedance.com',
      changeOrigin: true,
      secure: true,
      pathRewrite: { '^/tts': '/api/v1/tts' },
      onProxyReq: async (proxyReq, req) => {
        // 从同源自定义头传入 token
        const token = req.headers['x-tts-token'];
        if (token) {
          proxyReq.setHeader('Authorization', `Bearer;${token}`);
        }
        // 透传 JSON Content-Type
        if (!proxyReq.getHeader('Content-Type')) {
          proxyReq.setHeader('Content-Type', 'application/json');
        }
      },
    })
  );

  // Backend API proxy (local server)
  app.use(
    '/api',
    createProxyMiddleware({
      target: 'http://localhost:4000',
      changeOrigin: true,
      secure: false,
    })
  );
};


