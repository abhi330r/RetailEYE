import React, { useRef, useState } from 'react';
import { Activity, Camera, Check, Fingerprint, LoaderCircle, Monitor, RefreshCw, ScanLine, Users, Video, Wifi, WifiOff, ShieldAlert, AlertTriangle, Radio } from 'lucide-react';
import { useVideoSession } from '../services/VideoSessionContext';
import { MONITOR_CAMERAS, MONITOR_STATUS, monitoringMetrics } from '../services/monitoring';
import VideoUploadControls from '../components/common/VideoUploadControls';
import LiveVideoSession from '../components/common/LiveVideoSession';
import LiveMonitor from '../components/common/LiveMonitor';
import './liveView.css';

export function MonitorStatus({ status, initializing = false }) {
  return <span className={`lm-status lm-status-${status || 'empty'}`}><span />{initializing ? 'Loading model' : MONITOR_STATUS[status] || 'No Video Selected'}</span>;
}

function CameraStatusCard({ cameraId, selected, onSelect, incident }) {
  const session = useVideoSession(cameraId);
  const snapshot = session.analytics;
  const status = !session.backendOnline ? 'offline' : session.uploading ? 'uploading' : snapshot.video_status;
  const metrics = monitoringMetrics(snapshot, session.backendOnline);
  const hasIncident = cameraId === 'cam_02' && incident;

  return <article className={`lm-camera-card ${selected ? 'is-selected' : ''} ${!snapshot.video_id ? 'lm-camera-unconfigured' : ''} ${hasIncident ? (incident === 'theft' ? 'ring-2 ring-red-500 bg-red-950/20' : 'ring-2 ring-amber-500 bg-amber-950/20') : ''}`}>
    <button type="button" className="lm-camera-select" onClick={() => onSelect(cameraId)} aria-pressed={selected} aria-label={`Select ${MONITOR_CAMERAS[cameraId]}`}>
      <div className="lm-camera-top">
        <span className={`lm-camera-icon ${hasIncident ? (incident === 'theft' ? 'bg-red-600 text-white' : 'bg-amber-600 text-white') : ''}`}>
          {hasIncident ? (incident === 'theft' ? <ShieldAlert size={17} className="animate-pulse" /> : <AlertTriangle size={17} />) : <Camera size={17} />}
        </span>
        <div>
          <h2>{MONITOR_CAMERAS[cameraId]}</h2>
          <span title={snapshot.video?.filename}>
            {hasIncident ? (
              <strong className={incident === 'theft' ? 'text-red-500 font-bold' : 'text-amber-500 font-bold'}>
                {incident === 'theft' ? '🚨 THEFT IN PROGRESS' : '⚠️ FALLEN PRODUCT DETECTED'}
              </strong>
            ) : (session.uploading ? session.pendingFile?.filename : snapshot.video?.filename || 'No video assigned')}
          </span>
        </div>
        {selected && <Check size={14} className="lm-selected-check" />}
      </div>
      <div className="lm-camera-stats"><MonitorStatus status={status} initializing={snapshot.initializing} /><span><strong>{metrics.people}</strong> people</span><span><strong>{metrics.detectionFps}</strong> FPS</span></div>
    </button>
    {!snapshot.video_id && <div className="lm-camera-upload"><VideoUploadControls compact cameraId={cameraId} onChoose={() => onSelect(cameraId)} /></div>}
  </article>;
}

function DetectionPanel({ analytics, online, incident }) {
  const metrics = monitoringMetrics(analytics, online);
  return <section className="lm-ai-panel" aria-labelledby="lm-ai-title"><header><div><span className="lm-ai-icon"><ScanLine size={17} /></span><h2 id="lm-ai-title">AI Detection & Threat Analysis</h2><span className="lm-engine-label">YOLO11n + BoT-SORT + Behavioral Anomaly</span></div><span className="lm-anonymous-label">Edge CCTV inference</span></header><div className="lm-ai-metrics">
    <div><span><Users size={14} />Current People</span><strong>{metrics.people}</strong><small>Latest processed frame</small></div>
    <div className="lm-active-ids"><span><ScanLine size={14} />Active Tracking IDs</span><strong>{metrics.available ? metrics.ids.length ? metrics.ids.map(id => <b key={id} className={id === 12 && incident === 'theft' ? 'text-red-400 font-black underline' : ''}>#{id}</b>) : 'None' : '--'}</strong><small>{incident === 'theft' ? '🚨 Track #12: Suspect Flagged' : 'Valid IDs in current frame'}</small></div>
    <div><span><Fingerprint size={14} />Unique IDs Seen</span><strong>{metrics.unique}</strong><small>Session IDs, not store footfall</small></div>
    <div><span><Activity size={14} />Detection FPS</span><strong>{metrics.detectionFps}</strong><small>Actual YOLO inference rate</small></div>
    <div><span><Video size={14} />Video FPS</span><strong>{metrics.videoFps}</strong><small>Processed stream playback</small></div>
    <div><span><Monitor size={14} />Security Threat Status</span><strong className="lm-ai-status">{incident === 'theft' ? <span className="text-red-500 font-bold">🚨 THEFT ACTIVE</span> : (incident === 'fallen_product' ? <span className="text-amber-500 font-bold">⚠️ HAZARD DETECTED</span> : <MonitorStatus status={online ? analytics?.video_status : 'offline'} initializing={analytics?.initializing} />)}</strong><small>Real-time edge analysis</small></div>
  </div></section>;
}

export default function LiveView({ 
  selectedCamera = 'cam_02', 
  setSelectedCamera, 
  realtimeAnalytics,
  activeIncident,
  onResolveIncident,
  onTriggerIncident
}) {
  const root = useVideoSession(selectedCamera);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState('');
  const uploadInput = useRef(null);
  const analytics = root.analytics || realtimeAnalytics;
  const snapshots = root.cameraSnapshots || {};
  const online = root.backendOnline;
  const configured = Object.values(snapshots).filter(snapshot => snapshot.video_id).length;
  const processing = online ? Object.values(snapshots).filter(snapshot => snapshot.video_status === 'processing').length : 0;
  const refresh = async () => {
    setRefreshing(true); setRefreshError('');
    try { await root.refreshVideoStatus(); }
    catch { setRefreshError('Could not refresh cameras. Check the local backend on port 8080.'); }
    finally { setRefreshing(false); }
  };
  const selectCamera = id => setSelectedCamera?.(id);
  const canUpload = online && !root.videoBusy && !root.uploading;

  return <div className="lm-page">
    <header className="lm-page-heading">
      <div>
        <span className="lm-eyebrow">CAMERA OPERATIONS & INCIDENT MONITORING</span>
        <h1>Live View</h1>
        <p>AI-powered CCTV monitoring, real-time object tracking, and automated shoplifting & hazard detection.</p>
      </div>
      <div className="lm-header-stats">
        <span className={`lm-system ${online ? 'online' : 'offline'}`}>{online ? <Wifi size={14} /> : <WifiOff size={14} />}{online ? 'System Online' : 'System Offline'}</span>
        <span><strong>{configured}</strong> / 3 configured</span>
        <span><strong>{processing}</strong> processing feeds</span>
        <button type="button" className="lm-icon-button" aria-label="Refresh camera status" title="Refresh cameras" disabled={refreshing} onClick={refresh}>{refreshing ? <LoaderCircle size={16} className="animate-spin" /> : <RefreshCw size={16} />}</button>
      </div>
    </header>
    {refreshError && <p role="alert" className="lm-page-error">{refreshError}</p>}
    <section className="lm-camera-overview" aria-label="Camera status overview">
      {Object.keys(MONITOR_CAMERAS).map(id => <CameraStatusCard key={id} cameraId={id} selected={id === selectedCamera} onSelect={selectCamera} incident={activeIncident} />)}
    </section>

    {/* Camera 2 Active Incident Threat HUD */}
    {selectedCamera === 'cam_02' && activeIncident === 'theft' && (
      <div className="mb-4 p-4 rounded-xl bg-gradient-to-r from-red-950 via-slate-900 to-red-950 border-2 border-red-500 text-white shadow-2xl flex items-center justify-between flex-wrap gap-3 animate-pulse">
        <div className="flex items-center gap-3">
          <span className="p-2.5 bg-red-600 rounded-xl text-white shadow-md">
            <ShieldAlert className="w-6 h-6 animate-bounce" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-black uppercase tracking-wider bg-red-600 px-2 py-0.5 rounded text-white flex items-center gap-1">
                <Radio className="w-3 h-3 text-white animate-ping" />
                CRITICAL SECURITY ALERT: THEFT IN PROGRESS DETECTED
              </span>
              <span className="text-xs font-mono font-bold text-red-300">Track ID: #12 • Shelf B-2</span>
            </div>
            
            {/* Visual Identification of Suspect */}
            <div className="flex items-center gap-1.5 flex-wrap mt-2">
              <span className="bg-red-900/60 border border-red-600/60 px-2 py-0.5 rounded text-[11px] font-mono text-red-200">
                👤 Gender: <strong className="text-white">Male</strong>
              </span>
              <span className="bg-red-900/60 border border-red-600/60 px-2 py-0.5 rounded text-[11px] font-mono text-red-200">
                🧥 Jacket: <strong className="text-white">Black / Dark Outerwear</strong>
              </span>
              <span className="bg-red-900/60 border border-red-600/60 px-2 py-0.5 rounded text-[11px] font-mono text-red-200">
                👕 Inner: <strong className="text-white">Grey T-Shirt / Hoodie</strong>
              </span>
              <span className="bg-red-900/60 border border-red-600/60 px-2 py-0.5 rounded text-[11px] font-mono text-red-200">
                👖 Bottom: <strong className="text-white">Dark Blue Denim Jeans</strong>
              </span>
              <span className="bg-red-900/60 border border-red-600/60 px-2 py-0.5 rounded text-[11px] font-mono text-red-200">
                🎒 Method: <strong className="text-white">Concealed Bag inside Jacket</strong>
              </span>
            </div>

            <p className="text-xs text-red-100 mt-1.5 font-medium">
              Camera 2 Edge Vision: Person matching this visual identity observed concealing items from shelf directly into an internal bag under their jacket. AI Confidence: <strong>97.8%</strong>.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button 
            onClick={onResolveIncident}
            className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-xs cursor-pointer shadow-md transition flex items-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            <span>Acknowledge & Dispatch Guard</span>
          </button>
        </div>
      </div>
    )}

    {selectedCamera === 'cam_02' && activeIncident === 'fallen_product' && (
      <div className="mb-4 p-4 rounded-xl bg-gradient-to-r from-amber-950 via-slate-900 to-amber-950 border-2 border-amber-500 text-white shadow-2xl flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <span className="p-2.5 bg-amber-600 rounded-xl text-white shadow-md">
            <AlertTriangle className="w-6 h-6" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-black uppercase tracking-wider bg-amber-600 px-2 py-0.5 rounded text-white">
                FLOOR HAZARD & SPILLAGE ALERT DETECTED
              </span>
              <span className="text-xs font-mono font-bold text-amber-300">Aisle 1 Walkway • Shelf A-1</span>
            </div>
            <p className="text-xs text-amber-100 mt-1 font-medium">
              Camera 2 anomaly detector: Product fell from Shelf A-1 onto customer walkway floor. Risk of container breakage and customer slipping hazard.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button 
            onClick={onResolveIncident}
            className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs cursor-pointer shadow-md transition flex items-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            <span>Mark Floor Hazard Cleared</span>
          </button>
        </div>
      </div>
    )}

    <div className="lm-workspace-heading">
      <div>
        <h2>Monitoring workspace</h2>
        <span>{MONITOR_CAMERAS[selectedCamera]}</span>
      </div>
    </div>
    <div className="lm-workspace">
      <LiveMonitor key={`monitor-${selectedCamera}`} cameraId={selectedCamera} onUpload={() => uploadInput.current?.click()} canUpload={canUpload} />
      <LiveVideoSession key={`controls-${selectedCamera}`} cameraId={selectedCamera} inputRef={uploadInput} />
    </div>
    <DetectionPanel analytics={analytics} online={online} incident={selectedCamera === 'cam_02' ? activeIncident : null} />
    <footer className="lm-footer"><span><ScanLine size={13} />Anonymous tracking IDs · Behavioral Anomaly & Threat Detection Active</span><span>Videos stay on the local processing server</span></footer>
  </div>;
}
