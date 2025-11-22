import React, { useState, useEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import { Geolocation } from '@capacitor/geolocation';
import { Haptics } from '@capacitor/haptics';
import { LocalNotifications } from '@capacitor/local-notifications';
import { highRiskLocations } from './data/locations'; // Re-enabled for dynamic intersection finding
import { useAudio } from './hooks/useAudio';
import { useWebSocket } from './hooks/useWebSocket';
import { db } from './firebase'; // Import the initialized Firestore DB
import { doc, onSnapshot } from "firebase/firestore";

// Page Components
import HomePage from './pages/HomePage';
import MapPage from './pages/MapPage';
import SettingsPage from './pages/SettingsPage';
// import FirebaseTestPage from './pages/FirebaseTestPage';
// import SystemStatusPage from './pages/SystemStatusPage';

import './App.css';
import './styles/Navigation.css';

// Haversine formula to calculate distance between two lat/lon points in meters
function getDistanceInMeters(lat1, lon1, lat2, lon2) {
  const R = 6371e3; // metres
  const φ1 = lat1 * Math.PI/180;
  const φ2 = lat2 * Math.PI/180;
  const Δφ = (lat2-lat1) * Math.PI/180;
  const Δλ = (lon2-lon1) * Math.PI/180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return R * c; // in metres
}

function App() {
  const [alertData, setAlertData] = useState(null); // For alerts from dynamic listener
  const [logs, setLogs] = useState([]);
  const [currentPosition, setCurrentPosition] = useState(null);
  const [closestIntersectionId, setClosestIntersectionId] = useState(null);
  const [serverUrl, setServerUrl] = useState('ws://localhost:8081');

  const {
    volume,
    isMuted,
    setVolume,
    toggleMute,
    playAlert
  } = useAudio();

  const {
    isConnected,
    lastMessage,
    stats,
    connect,
    disconnect,
    testAlert
  } = useWebSocket(serverUrl);

  const [locationPermission, setLocationPermission] = useState(null);
  const [isVibrationEnabled, setIsVibrationEnabled] = useState(true);

  const watchId = useRef(null);

  const addLog = (message, level = 'info') => {
    const newLog = { message: `[${new Date().toLocaleTimeString()}] ${message}`, level };
    setLogs(prev => [newLog, ...prev].slice(0, 100));
  };

  const toggleVibration = () => {
    setIsVibrationEnabled(prev => !prev);
  };

  // Effect for requesting permissions
  useEffect(() => {
    const requestPermissions = async () => {
      try {
        const permStatus = await Geolocation.requestPermissions({ permissions: ['location'] });
        setLocationPermission(permStatus.location);
        if (permStatus.location !== 'granted') {
          addLog('Location permission not granted.', 'critical');
        }
        await LocalNotifications.requestPermissions();
      } catch (error) {
        console.error('Error requesting permissions:', error);
        addLog('Error during permission request.', 'critical');
      }
    };
    requestPermissions();
  }, []);

  // Effect for watching GPS position
  useEffect(() => {
    if (locationPermission === 'granted') {
      addLog('Location permission granted. Starting GPS watch.', 'info');
      watchId.current = Geolocation.watchPosition({ enableHighAccuracy: true, timeout: 10000 }, (position, err) => {
        if (err) {
          console.error('Error watching position:', err);
          addLog(`GPS Error: ${err.message}`, 'critical');
          return;
        }
        setCurrentPosition(position.coords);
      });
    }
    return () => {
      if (watchId.current) {
        Geolocation.clearWatch({ id: watchId.current });
        addLog('Stopped GPS watch.', 'info');
      }
    };
  }, [locationPermission]);

  // Effect to find the closest intersection when position changes
  useEffect(() => {
    if (!currentPosition) return;

    let closest = null;
    let minDistance = Infinity;

    for (const location of highRiskLocations) {
      const distance = getDistanceInMeters(
        currentPosition.latitude,
        currentPosition.longitude,
        location.latitude,
        location.longitude
      );

      if (distance < minDistance) {
        minDistance = distance;
        closest = location;
      }
    }

    if (closest && minDistance <= closest.radius) {
      if (closest.id !== closestIntersectionId) {
        setClosestIntersectionId(closest.id);
        addLog(`Entered monitoring zone for: ${closest.name}`, 'info');
      }
    } else {
      if (closestIntersectionId !== null) {
        setClosestIntersectionId(null);
        addLog('Exited all monitoring zones.', 'info');
      }
    }
  }, [currentPosition, closestIntersectionId]);

  // Effect to dynamically subscribe to Firestore alerts for the closest intersection
  useEffect(() => {
    if (!closestIntersectionId) {
      setAlertData(null); // Clear alert if we are not in any zone
      return; // Do nothing if no intersection is close
    }

    addLog(`Subscribing to alerts for: ${closestIntersectionId}`, 'info');
    const alertDocRef = doc(db, 'dynamic_intersection_alerts', closestIntersectionId);

    const unsubscribe = onSnapshot(alertDocRef, (docSnap) => {
      if (docSnap.exists()) {
        const dynamicAlert = docSnap.data();
        if (dynamicAlert.risk_level === "HIGH" || dynamicAlert.risk_level === "DANGER") {
          setAlertData(dynamicAlert);
        if (isVibrationEnabled && dynamicAlert.risk_level === "DANGER") {
          try {
            Haptics.vibrate({ duration: 1000 });
          } catch (error) {
            console.log('震動功能不可用 (Firebase):', error);
          }
        }
        } else {
          setAlertData(null); // Risk cleared
        }
      } else {
        addLog(`Document for ${closestIntersectionId} does not exist.`, 'warning');
        setAlertData(null);
      }
    }, (error) => {
      console.error("Error listening to Firestore:", error);
      addLog(`Firebase connection error for ${closestIntersectionId}.`, 'critical');
    });

    // Cleanup subscription on component unmount or when intersection changes
    return () => {
      addLog(`Unsubscribing from: ${closestIntersectionId}`, 'info');
      unsubscribe();
    };
  }, [closestIntersectionId]);

  // 新增：直接監聽 gaocui_173 路口的警報 (用於測試/展示)
  useEffect(() => {
    addLog('開始監聽 gaocui_173 路口的 Firebase 警報...', 'info');
    const alertDocRef = doc(db, 'dynamic_intersection_alerts', 'gaocui_173');

    const unsubscribe = onSnapshot(alertDocRef, (docSnap) => {
      if (docSnap.exists()) {
        const dynamicAlert = docSnap.data();
        console.log('收到 Firebase 警報數據:', dynamicAlert);
        
        // 將 Python 後端的風險等級轉換為前端格式
        let frontendAlert = null;
        if (dynamicAlert.risk_level === "HIGH" || dynamicAlert.risk_level === "DANGER") {
          // 從 message 中解析 TTC、速度和距離信息
          const message = dynamicAlert.message || '偵測到風險';
          let ttc = null;
          let speed = null;
          let distance = null;
          
          // 解析 TTC (例如: "TTC: 0.3s")
          const ttcMatch = message.match(/TTC:\s*([0-9.]+)s?/i);
          if (ttcMatch) {
            ttc = parseFloat(ttcMatch[1]);
          }
          
          // 解析速度 (例如: "接近速度: 42km/h" 或 "速度: 42km/h")
          const speedMatch = message.match(/(?:接近速度|速度):\s*([0-9.]+)km\/h/i);
          if (speedMatch) {
            speed = parseFloat(speedMatch[1]);
          }
          
          // 解析距離 (例如: "距離: 15m")
          const distanceMatch = message.match(/距離:\s*([0-9.]+)m/i);
          if (distanceMatch) {
            distance = parseFloat(distanceMatch[1]);
          }
          
          frontendAlert = {
            level: dynamicAlert.risk_level === "DANGER" ? 'critical' : 'warning',
            message: message,
            ttc: ttc,
            distance: distance,
            speed: speed,
            objects: [], // Python 後端沒有提供物體列表
            timestamp: dynamicAlert.last_updated,
            source: 'firebase'
          };
          setAlertData(frontendAlert);
          addLog(`Firebase 警報: ${dynamicAlert.risk_level} - ${dynamicAlert.message}`, 
                 dynamicAlert.risk_level === "DANGER" ? 'critical' : 'warning');
        } else {
          // 風險解除
          setAlertData(null);
          addLog('Firebase 警報: 風險已解除', 'info');
        }
      } else {
        addLog('gaocui_173 路口文檔不存在', 'warning');
        setAlertData(null);
      }
    }, (error) => {
      console.error("Firebase 監聽錯誤:", error);
      addLog(`Firebase 連接錯誤: ${error.message}`, 'critical');
    });

    // 清理訂閱
    return () => {
      addLog('停止監聽 gaocui_173 路口的 Firebase 警報', 'info');
      unsubscribe();
    };
  }, []); // 空依賴數組，表示只在組件掛載時執行一次

  // Effect to clear alertData after 2 seconds
  useEffect(() => {
    let timer;
    if (alertData) {
      timer = setTimeout(() => {
        setAlertData(null);
        addLog('警報已自動解除。', 'info');
      }, 5000); // 5 seconds
    }

    return () => {
      if (timer) {
        clearTimeout(timer);
      }
    };
  }, [alertData]);

  // Effect for playing sound on new alert
  useEffect(() => {
    if (alertData && !isMuted) {
      playAlert(alertData.risk_level === "DANGER" ? 'critical' : 'warning');
    }
  }, [alertData, isMuted, playAlert]);

  // Effect for handling WebSocket messages
  useEffect(() => {
    if (lastMessage) {
      // 如果是連接消息，只記錄日誌
      if (lastMessage.type === 'connection') {
        addLog(lastMessage.message, 'info');
        return;
      }

      // 如果是警報消息，設置警報數據並播放音效
      if (lastMessage.level) {
        setAlertData(lastMessage);
        addLog(`WebSocket 警報: ${lastMessage.message}`, lastMessage.level);
        
        // 播放音效
        if (!isMuted) {
          playAlert(lastMessage.level);
        }

        // 震動提醒（移動設備）
        if (isVibrationEnabled && lastMessage.level === 'critical') {
          try {
            Haptics.vibrate({ duration: 1000 });
          } catch (error) {
            console.log('震動功能不可用:', error);
          }
        }

        // 本地通知
        if (lastMessage.level === 'critical') {
          try {
            LocalNotifications.schedule({
              notifications: [{
                title: '緊急警報！',
                body: lastMessage.message,
                id: Date.now(),
                schedule: { at: new Date(Date.now() + 100) }
              }]
            });
          } catch (error) {
            console.log('通知功能不可用:', error);
          }
        }
      }
    }
  }, [lastMessage, isMuted, isVibrationEnabled, playAlert]);
  
  return (
    <BrowserRouter>
      <div className="app">
        <div className="container">
          <Routes>
            <Route path="/" element={
              <HomePage
                isConnected={isConnected}
                alertData={alertData}
                stats={stats}
                serverUrl={serverUrl}
                setServerUrl={setServerUrl}
                connect={connect}
                disconnect={disconnect}
                testAlert={testAlert}
                volume={volume}
                isMuted={isMuted}
                setVolume={setVolume}
                toggleMute={toggleMute}
                isVibrationEnabled={isVibrationEnabled}
                toggleVibration={toggleVibration}
              />
            } />
            <Route path="/map" element={<MapPage position={currentPosition} />} />
            <Route path="/settings" element={<SettingsPage logs={logs} />} />
            {/* <Route path="/firebase-test" element={<FirebaseTestPage />} /> */}
            {/* <Route path="/system-status" element={<SystemStatusPage />} /> */}
          </Routes>
        </div>

        <nav className="bottom-nav">
          <NavLink to="/" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
            主畫面
          </NavLink>
          <NavLink to="/map" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
            地圖
          </NavLink>
          <NavLink to="/settings" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
            設定
          </NavLink>
          {/* <NavLink to="/firebase-test" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
            Firebase
          </NavLink>
          <NavLink to="/system-status" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
            狀態
          </NavLink> */}
        </nav>
      </div>
    </BrowserRouter>
  );
}

export default App;
