import { useState, useEffect, useRef, useCallback } from 'react';

export const useWebSocket = (url) => {
  const [isConnected, setIsConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState(null);
  const [connectionAttempts, setConnectionAttempts] = useState(0);
  const [stats, setStats] = useState({
    totalAlerts: 0,
    criticalAlerts: 0,
    lastAlertTime: null,
    uptime: 0
  });
  
  const websocketRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const statsIntervalRef = useRef(null);
  const startTimeRef = useRef(null);

  // 連接 WebSocket
  const connect = useCallback(() => {
    if (websocketRef.current?.readyState === WebSocket.CONNECTING) {
      console.log('WebSocket 正在連接中...');
      return;
    }

    if (websocketRef.current?.readyState === WebSocket.OPEN) {
      console.log('WebSocket 已經連接');
      return;
    }

    try {
      console.log(`正在連接到 WebSocket: ${url}`);
      websocketRef.current = new WebSocket(url);

      websocketRef.current.onopen = () => {
        console.log('✅ WebSocket 連接成功');
        setIsConnected(true);
        setConnectionAttempts(0);
        
        if (!startTimeRef.current) {
          startTimeRef.current = Date.now();
        }

        // 清除重連計時器
        if (reconnectTimeoutRef.current) {
          clearTimeout(reconnectTimeoutRef.current);
          reconnectTimeoutRef.current = null;
        }
      };

      websocketRef.current.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          console.log('📨 收到 WebSocket 消息:', data);
          
          setLastMessage(data);
          
          // 更新統計
          if (data.level) {
            setStats(prevStats => ({
              ...prevStats,
              totalAlerts: prevStats.totalAlerts + 1,
              criticalAlerts: data.level === 'critical' 
                ? prevStats.criticalAlerts + 1 
                : prevStats.criticalAlerts,
              lastAlertTime: new Date().toISOString()
            }));
          }
        } catch (error) {
          console.error('❌ 解析 WebSocket 消息失敗:', error);
        }
      };

      websocketRef.current.onclose = (event) => {
        console.log('❌ WebSocket 連接關閉:', event.code, event.reason);
        setIsConnected(false);
        
        // 如果不是手動關閉，嘗試重連
        if (event.code !== 1000) {
          setConnectionAttempts(prev => prev + 1);
          
          // 重連延遲：1秒、2秒、4秒、8秒，最大30秒
          const delay = Math.min(1000 * Math.pow(2, connectionAttempts), 30000);
          console.log(`⏱️ ${delay/1000}秒後嘗試重連 (第${connectionAttempts + 1}次)`);
          
          reconnectTimeoutRef.current = setTimeout(() => {
            connect();
          }, delay);
        }
      };

      websocketRef.current.onerror = (error) => {
        console.error('🚫 WebSocket 錯誤:', error);
      };

    } catch (error) {
      console.error('❌ 創建 WebSocket 連接失敗:', error);
      setIsConnected(false);
    }
  }, [url, connectionAttempts]);

  // 斷開連接
  const disconnect = useCallback(() => {
    console.log('🔌 手動斷開 WebSocket 連接');
    
    // 清除重連計時器
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    
    // 關閉 WebSocket 連接
    if (websocketRef.current) {
      websocketRef.current.close(1000, '用戶手動斷開');
      websocketRef.current = null;
    }
    
    setIsConnected(false);
    setConnectionAttempts(0);
  }, []);

  // 發送消息
  const sendMessage = useCallback((message) => {
    if (websocketRef.current?.readyState === WebSocket.OPEN) {
      const messageStr = typeof message === 'string' ? message : JSON.stringify(message);
      websocketRef.current.send(messageStr);
      console.log('📤 發送 WebSocket 消息:', message);
      return true;
    } else {
      console.warn('⚠️ WebSocket 未連接，無法發送消息');
      return false;
    }
  }, []);

  // 發送測試警報
  const testAlert = useCallback(() => {
    return sendMessage({
      type: 'test',
      timestamp: new Date().toISOString()
    });
  }, [sendMessage]);

  // 更新運行時間統計
  useEffect(() => {
    if (isConnected && startTimeRef.current) {
      statsIntervalRef.current = setInterval(() => {
        const uptime = Math.floor((Date.now() - startTimeRef.current) / 1000);
        setStats(prevStats => ({
          ...prevStats,
          uptime
        }));
      }, 1000);
    } else if (statsIntervalRef.current) {
      clearInterval(statsIntervalRef.current);
      statsIntervalRef.current = null;
    }

    return () => {
      if (statsIntervalRef.current) {
        clearInterval(statsIntervalRef.current);
      }
    };
  }, [isConnected]);

  // 清理資源
  useEffect(() => {
    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (statsIntervalRef.current) {
        clearInterval(statsIntervalRef.current);
      }
      if (websocketRef.current) {
        websocketRef.current.close();
      }
    };
  }, []);

  return {
    isConnected,
    lastMessage,
    stats,
    connect,
    disconnect,
    sendMessage,
    testAlert,
    connectionAttempts
  };
};
