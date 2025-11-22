import React, { useState } from 'react';
import { testFirebaseConnection } from '../utils/firebaseTest';

function FirebaseTestPage() {
  const [isTestingFirebase, setIsTestingFirebase] = useState(false);
  const [testResult, setTestResult] = useState('');

  const handleFirebaseTest = async () => {
    setIsTestingFirebase(true);
    setTestResult('正在測試 Firebase 連接...');
    
    try {
      const success = await testFirebaseConnection();
      if (success) {
        setTestResult('✅ Firebase 測試成功！請查看主頁面是否收到警報。');
      } else {
        setTestResult('❌ Firebase 測試失敗，請檢查控制台錯誤。');
      }
    } catch (error) {
      setTestResult(`❌ Firebase 測試錯誤: ${error.message}`);
    }
    
    setIsTestingFirebase(false);
  };

  return (
    <div className="firebase-test-page">
      <h2>🔥 Firebase 連接測試</h2>
      
      <div className="test-section">
        <h3>測試 Firebase 即時警報</h3>
        <p>點擊下方按鈕來測試前端是否能接收 Firebase 警報數據</p>
        
        <button 
          onClick={handleFirebaseTest}
          disabled={isTestingFirebase}
          className="btn btn-primary"
        >
          {isTestingFirebase ? '測試中...' : '測試 Firebase 連接'}
        </button>
        
        {testResult && (
          <div className="test-result">
            <p>{testResult}</p>
          </div>
        )}
      </div>

      <div className="instructions">
        <h3>📋 使用說明</h3>
        <ol>
          <li>點擊「測試 Firebase 連接」按鈕</li>
          <li>前往主頁面查看是否出現警報</li>
          <li>警報應該會在 3 秒後自動消失</li>
          <li>如果看到警報，表示 Firebase 連接正常</li>
        </ol>
        
        <h3>🐍 Python 後端整合</h3>
        <p>當您的 Python 程式運行時：</p>
        <ul>
          <li>Python 會自動更新 Firebase 中的警報數據</li>
          <li>前端會即時接收並顯示這些警報</li>
          <li>不需要重新整理頁面</li>
          <li>警報會根據風險等級顯示不同顏色和音效</li>
        </ul>
      </div>

      <style jsx>{`
        .firebase-test-page {
          padding: 20px;
          max-width: 800px;
          margin: 0 auto;
        }
        
        .test-section {
          background: #f5f5f5;
          padding: 20px;
          border-radius: 8px;
          margin: 20px 0;
        }
        
        .test-result {
          margin-top: 15px;
          padding: 10px;
          background: #e8f4f8;
          border-radius: 4px;
          border-left: 4px solid #2196F3;
        }
        
        .instructions {
          margin-top: 30px;
        }
        
        .instructions h3 {
          color: #333;
          margin-bottom: 10px;
        }
        
        .instructions ol, .instructions ul {
          margin-left: 20px;
        }
        
        .instructions li {
          margin-bottom: 8px;
        }
        
        .btn {
          padding: 10px 20px;
          border: none;
          border-radius: 4px;
          cursor: pointer;
          font-size: 16px;
        }
        
        .btn-primary {
          background-color: #2196F3;
          color: white;
        }
        
        .btn:disabled {
          background-color: #ccc;
          cursor: not-allowed;
        }
      `}</style>
    </div>
  );
}

export default FirebaseTestPage;
