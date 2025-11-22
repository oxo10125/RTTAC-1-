// Firebase 連接測試工具
// 用於測試前端是否能正確接收 Firebase 數據

import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase'; // 使用現有的 firebase 配置

export const testFirebaseConnection = async () => {
  try {
    console.log('🧪 測試 Firebase 連接...');
    
    // 設置測試警報
    const testAlert = {
      risk_level: "HIGH",
      message: "測試警報 - 前端 Firebase 連接正常",
      last_updated: serverTimestamp(),
      test: true
    };
    
    await setDoc(doc(db, 'dynamic_intersection_alerts', 'gaocui_173'), testAlert);
    console.log('✅ Firebase 測試警報已發送');
    
    // 3秒後清除警報
    setTimeout(async () => {
      await setDoc(doc(db, 'dynamic_intersection_alerts', 'gaocui_173'), {
        risk_level: "NONE",
        message: "測試完成 - 系統正常",
        last_updated: serverTimestamp(),
        test: true
      });
      console.log('✅ Firebase 測試警報已清除');
    }, 3000);
    
    return true;
  } catch (error) {
    console.error('❌ Firebase 測試失敗:', error);
    return false;
  }
};

export default { testFirebaseConnection };
