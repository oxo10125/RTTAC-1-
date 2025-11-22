import React from 'react';
import { Haptics } from '@capacitor/haptics';
import './ControlPanel.css';

const ControlPanel = ({
  isConnected,
  serverUrl,
  volume,
  isMuted,
  onConnect,
  onDisconnect,
  onTestAlert,
  onServerUrlChange,
  onVolumeChange,
  onToggleMute,
  isVibrationEnabled, // New prop for vibration control
  onToggleVibration,    // New prop for vibration control
}) => {
  const handleConnect = () => {
    if (isConnected) {
      onDisconnect();
    } else {
      onConnect();
    }
  };

  const handleTestVibration = async () => {
    try {
      await Haptics.vibrate({ duration: 500 });
      console.log('Test vibration triggered');
    } catch (error) {
      console.error('Test vibration failed:', error);
      alert('Test vibration failed. See console for details.');
    }
  };

  return (
    <div className="control-panel panel">
      <h3>
        <i className="fas fa-cog"></i> 
        系統控制
      </h3>
      
      <div className="control-group">
        <button 
          className={`btn ${isMuted ? 'btn-secondary' : 'btn-warning'}`}
          onClick={onToggleMute}
        >
          <i className={`fas ${isMuted ? 'fa-volume-mute' : 'fa-volume-up'}`}></i>
          {isMuted ? '取消靜音' : '靜音'}
        </button>

        {/* New button for vibration control */}
        <button 
          className={`btn ${isVibrationEnabled ? 'btn-warning' : 'btn-secondary'}`}
          onClick={onToggleVibration}
        >
          <i className={`fas ${isVibrationEnabled ? 'fa-bell' : 'fa-bell-slash'}`}></i>
          {isVibrationEnabled ? '關閉震動' : '開啟震動'}
        </button>

        {/* Test Vibration Button */}
        <button 
          className="btn btn-info"
          onClick={handleTestVibration}
        >
          <i className="fas fa-vibrator"></i>
          測試震動
        </button>
      </div>
      
      <div className="settings">
        <div className="setting-item">
          <label htmlFor="volumeSlider">音量控制:</label>
          <input
            type="range"
            id="volumeSlider"
            min="0"
            max="100"
            value={volume * 100}
            onChange={(e) => onVolumeChange(e.target.value / 100)}
          />
          <span className="volume-value">{Math.round(volume * 100)}%</span>
        </div>
      </div>
    </div>
  );
};

export default ControlPanel;
