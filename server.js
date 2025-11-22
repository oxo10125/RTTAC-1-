const WebSocket = require('ws');
const http = require('http');

// 創建 HTTP 服務器
const server = http.createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'OK', timestamp: new Date().toISOString() }));
  } else {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(`
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>碰撞預警系統後端服務器</title>
      </head>
      <body>
        <h1>🚨 碰撞預警系統後端服務器</h1>
        <p>WebSocket 服務器正在運行中...</p>
        <p>端口: 8081</p>
        <p>狀態: 正常運行</p>
        <p>時間: ${new Date().toLocaleString('zh-TW')}</p>
      </body>
      </html>
    `);
  }
});

// 創建 WebSocket 服務器
const wss = new WebSocket.Server({ server });

// 存儲連接的客戶端
const clients = new Set();

// 模擬警報數據生成器
const alertLevels = ['info', 'warning', 'critical'];
const alertMessages = {
  info: ['系統正常運行', '檢測到車輛通過', '行人安全通過路口'],
  warning: ['車輛接近中', '注意前方路況', '減速慢行'],
  critical: ['緊急！前方有障礙物', '碰撞風險極高！', '立即停車！']
};

const objectTypes = ['car', 'person', 'bicycle', 'motorcycle', 'truck'];

function generateMockAlert() {
  const level = alertLevels[Math.floor(Math.random() * alertLevels.length)];
  const messages = alertMessages[level];
  const message = messages[Math.floor(Math.random() * messages.length)];
  
  const baseSpeed = level === 'critical' ? 60 : level === 'warning' ? 40 : 30;
  const baseDistance = level === 'critical' ? 10 : level === 'warning' ? 20 : 50;
  const baseTTC = level === 'critical' ? 1.5 : level === 'warning' ? 3.0 : 5.0;
  
  return {
    level,
    message,
    ttc: baseTTC + (Math.random() - 0.5) * 2,
    distance: baseDistance + Math.random() * 20,
    speed: baseSpeed + Math.random() * 20,
    objects: Array.from({ length: Math.floor(Math.random() * 3) + 1 }, () => ({
      type: objectTypes[Math.floor(Math.random() * objectTypes.length)],
      confidence: 0.7 + Math.random() * 0.3
    })),
    timestamp: new Date().toISOString()
  };
}

// WebSocket 連接處理
wss.on('connection', (ws, req) => {
  console.log(`🔗 新客戶端連接: ${req.socket.remoteAddress}`);
  clients.add(ws);
  
  // 發送歡迎消息
  ws.send(JSON.stringify({
    type: 'connection',
    message: '已成功連接到碰撞預警系統後端',
    timestamp: new Date().toISOString()
  }));
  
  // 處理客戶端消息
  ws.on('message', (data) => {
    try {
      const message = JSON.parse(data);
      console.log('📨 收到客戶端消息:', message);
      
      if (message.type === 'test') {
        // 發送測試警報
        const testAlert = generateMockAlert();
        testAlert.level = 'warning';
        testAlert.message = '這是一個測試警報';
        ws.send(JSON.stringify(testAlert));
      }
    } catch (error) {
      console.error('❌ 解析客戶端消息時出錯:', error);
    }
  });
  
  // 處理連接關閉
  ws.on('close', () => {
    console.log('❌ 客戶端斷開連接');
    clients.delete(ws);
  });
  
  // 處理錯誤
  ws.on('error', (error) => {
    console.error('🚫 WebSocket 錯誤:', error);
    clients.delete(ws);
  });
});

// 定期發送模擬警報數據（用於測試）
let alertInterval;

function startAlertSimulation() {
  alertInterval = setInterval(() => {
    if (clients.size > 0) {
      // 30% 機率發送警報
      if (Math.random() < 0.3) {
        const alert = generateMockAlert();
        const alertData = JSON.stringify(alert);
        
        console.log(`📢 廣播警報: ${alert.level} - ${alert.message}`);
        
        // 廣播給所有連接的客戶端
        clients.forEach(client => {
          if (client.readyState === WebSocket.OPEN) {
            client.send(alertData);
          }
        });
      }
    }
  }, 5000); // 每5秒檢查一次
}

// 啟動服務器
const PORT = process.env.PORT || 8081;
server.listen(PORT, () => {
  console.log(`🚀 碰撞預警系統後端服務器啟動成功！`);
  console.log(`📡 HTTP 服務器: http://localhost:${PORT}`);
  console.log(`🌐 WebSocket 服務器: ws://localhost:${PORT}`);
  console.log(`🔍 健康檢查: http://localhost:${PORT}/health`);
  console.log(`⏰ 啟動時間: ${new Date().toLocaleString('zh-TW')}`);
  
  // 啟動警報模擬
  startAlertSimulation();
});

// 優雅關閉
process.on('SIGTERM', () => {
  console.log('🛑 收到終止信號，正在關閉服務器...');
  if (alertInterval) {
    clearInterval(alertInterval);
  }
  server.close(() => {
    console.log('✅ 服務器已關閉');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('🛑 收到中斷信號，正在關閉服務器...');
  if (alertInterval) {
    clearInterval(alertInterval);
  }
  server.close(() => {
    console.log('✅ 服務器已關閉');
    process.exit(0);
  });
});
