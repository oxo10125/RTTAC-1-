import React, { useState, useEffect } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';

function SystemStatusPage() {
  const [firebaseStatus, setFirebaseStatus] = useState('檢查中...');
  const [alertData, setAlertData] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [connectionCount, setConnectionCount] = useState(0);

  useEffect(() => {
    // 監聽 Firebase 連接狀態
    const alertDocRef = doc(db, 'dynamic_intersection_alerts', 'gaocui_173');
    
    const unsubscribe = onSnapshot(alertDocRef, 
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          setFirebaseStatus('✅ 已連接');
          setAlertData(data);
          setLastUpdate(new Date());
          setConnectionCount(prev => prev + 1);
        } else {
          setFirebaseStatus('⚠️ 文檔不存在');
        }
      },
      (error) => {
        setFirebaseStatus(`❌ 連接失敗: ${error.message}`);
      }
    );

    return () => unsubscribe();
  }, []);

  const getStatusColor = (status) => {
    if (status.includes('✅')) return '#4CAF50';
    if (status.includes('⚠️')) return '#FF9800';
    if (status.includes('❌')) return '#F44336';
    return '#2196F3';
  };

  return (
    <div className="system-status-page">
      <h2>🔍 系統狀態監控</h2>
      
      <div className="status-grid">
        <div className="status-card">
          <h3>🔥 Firebase 連接</h3>
          <div 
            className="status-indicator"
            style={{ color: getStatusColor(firebaseStatus) }}
          >
            {firebaseStatus}
          </div>
          <small>連接次數: {connectionCount}</small>
        </div>

        <div className="status-card">
          <h3>⏰ 最後更新</h3>
          <div className="status-indicator">
            {lastUpdate ? lastUpdate.toLocaleString('zh-TW') : '尚無數據'}
          </div>
        </div>

        <div className="status-card">
          <h3>🚨 當前警報狀態</h3>
          <div className="status-indicator">
            {alertData ? (
              <div>
                <div>風險等級: <strong>{alertData.risk_level || 'NONE'}</strong></div>
                <div>訊息: {alertData.message || '無'}</div>
              </div>
            ) : (
              '尚無警報數據'
            )}
          </div>
        </div>
      </div>

      {alertData && (
        <div className="alert-details-card">
          <h3>📊 詳細警報數據</h3>
          <pre className="json-display">
            {JSON.stringify(alertData, null, 2)}
          </pre>
        </div>
      )}

      <div className="instructions-card">
        <h3>📋 使用說明</h3>
        <ol>
          <li>
            <strong>Firebase 連接狀態</strong>
            <ul>
              <li>✅ 已連接 - Firebase 正常工作</li>
              <li>⚠️ 文檔不存在 - 需要 Python 後端創建數據</li>
              <li>❌ 連接失敗 - 檢查網路或 Firebase 配置</li>
            </ul>
          </li>
          <li>
            <strong>測試 Python 整合</strong>
            <ul>
              <li>運行 <code>python model_analysis_firebase.py</code></li>
              <li>觀察此頁面的數據變化</li>
              <li>確認警報等級和訊息更新</li>
            </ul>
          </li>
          <li>
            <strong>即時監控</strong>
            <ul>
              <li>此頁面會自動更新</li>
              <li>不需要重新整理</li>
              <li>顯示 Python 後端的即時數據</li>
            </ul>
          </li>
        </ol>
      </div>

      <style jsx>{`
        .system-status-page {
          padding: 20px;
          max-width: 1200px;
          margin: 0 auto;
        }
        
        .status-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
          gap: 20px;
          margin: 20px 0;
        }
        
        .status-card {
          background: #f8f9fa;
          border: 1px solid #dee2e6;
          border-radius: 8px;
          padding: 20px;
          text-align: center;
        }
        
        .status-card h3 {
          margin: 0 0 15px 0;
          color: #333;
        }
        
        .status-indicator {
          font-size: 16px;
          font-weight: bold;
          margin-bottom: 10px;
        }
        
        .alert-details-card {
          background: #f8f9fa;
          border: 1px solid #dee2e6;
          border-radius: 8px;
          padding: 20px;
          margin: 20px 0;
        }
        
        .json-display {
          background: #2d3748;
          color: #e2e8f0;
          padding: 15px;
          border-radius: 4px;
          overflow-x: auto;
          font-family: 'Courier New', monospace;
          font-size: 14px;
        }
        
        .instructions-card {
          background: #e8f4f8;
          border: 1px solid #bee5eb;
          border-radius: 8px;
          padding: 20px;
          margin: 20px 0;
        }
        
        .instructions-card h3 {
          margin-top: 0;
          color: #0c5460;
        }
        
        .instructions-card code {
          background: #f8f9fa;
          padding: 2px 6px;
          border-radius: 3px;
          font-family: 'Courier New', monospace;
        }
        
        .instructions-card ul {
          margin-left: 20px;
        }
        
        .instructions-card li {
          margin-bottom: 8px;
        }
      `}</style>
    </div>
  );
}

export default SystemStatusPage;
