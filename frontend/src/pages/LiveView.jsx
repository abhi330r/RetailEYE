import React, { useRef, useState } from 'react';
import { Activity, Camera, Check, Fingerprint, LoaderCircle, Monitor, RefreshCw, ScanLine, Users, Video, Wifi, WifiOff } from 'lucide-react';
import { useVideoSession } from '../services/VideoSessionContext';
import { MONITOR_CAMERAS, MONITOR_STATUS, monitoringMetrics } from '../services/monitoring';
import VideoUploadControls from '../components/common/VideoUploadControls';
import LiveVideoSession from '../components/common/LiveVideoSession';
import LiveMonitor from '../components/common/LiveMonitor';
import './liveView.css';

export function MonitorStatus({ status, initializing = false }) {
  return <span className={`lm-status lm-status-${status || 'empty'}`}><span />{initializing ? 'Loading model' : MONITOR_STATUS[status] || 'No Video Selected'}</span>;
}

function CameraStatusCard({ cameraId, selected, onSelect }) {
  const session = useVideoSession(cameraId);
  const snapshot = session.analytics;
  const status = !session.backendOnline ? 'offline' : session.uploading ? 'uploading' : snapshot.video_status;
  const metrics = monitoringMetrics(snapshot, session.backendOnline);
  return <article className={`lm-camera-card ${selected ? 'is-selected' : ''} ${!snapshot.video_id ? 'lm-camera-unconfigured' : ''}`}>
    <button type="button" className="lm-camera-select" onClick={() => onSelect(cameraId)} aria-pressed={selected} aria-label={`Select ${MONITOR_CAMERAS[cameraId]}`}>
      <div className="lm-camera-top"><span className="lm-camera-icon"><Camera size={17} /></span><div><h2>{MONITOR_CAMERAS[cameraId]}</h2><span title={snapshot.video?.filename}>{session.uploading ? session.pendingFile?.filename : snapshot.video?.filename || 'No video assigned'}</span></div>{selected && <Check size={14} className="lm-selected-check" />}</div>
      <div className="lm-camera-stats"><MonitorStatus status={status} initializing={snapshot.initializing} /><span><strong>{metrics.people}</strong> people</span><span><strong>{metrics.detectionFps}</strong> FPS</span></div>
    </button>
    {!snapshot.video_id && <div className="lm-camera-upload"><VideoUploadControls compact cameraId={cameraId} onChoose={() => onSelect(cameraId)} /></div>}
  </article>;
}

function DetectionPanel({ analytics, online }) {
  const metrics = monitoringMetrics(analytics, online);
  return <section className="lm-ai-panel" aria-labelledby="lm-ai-title"><header><div><span className="lm-ai-icon"><ScanLine size={17} /></span><h2 id="lm-ai-title">AI Detection</h2><span className="lm-engine-label">YOLO11n + BoT-SORT</span></div><span className="lm-anonymous-label">Anonymous session tracking</span></header><div className="lm-ai-metrics">
    <div><span><Users size={14} />Current People</span><strong>{metrics.people}</strong><small>Latest processed frame</small></div>
    <div className="lm-active-ids"><span><ScanLine size={14} />Active Tracking IDs</span><strong>{metrics.available ? metrics.ids.length ? metrics.ids.map(id => <b key={id}>#{id}</b>) : 'None' : '--'}</strong><small>Valid IDs in current frame</small></div>
    <div><span><Fingerprint size={14} />Unique IDs Seen</span><strong>{metrics.unique}</strong><small>Session IDs, not store footfall</small></div>
    <div><span><Activity size={14} />Detection FPS</span><strong>{metrics.detectionFps}</strong><small>Actual YOLO inference rate</small></div>
    <div><span><Video size={14} />Video FPS</span><strong>{metrics.videoFps}</strong><small>Processed stream playback</small></div>
    <div><span><Monitor size={14} />Processing Status</span><strong className="lm-ai-status"><MonitorStatus status={online ? analytics?.video_status : 'offline'} initializing={analytics?.initializing} /></strong><small>Selected camera session</small></div>
  </div></section>;
}

export default function LiveView({ selectedCamera = 'cam_02', setSelectedCamera, realtimeAnalytics }) {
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
  const canUpload = online && !root.videoBusy && !root.uploading && !['processing', 'paused'].includes(analytics.video_status);

  return <div className="lm-page">
    <header className="lm-page-heading"><div><span className="lm-eyebrow">CAMERA OPERATIONS</span><h1>Live View</h1><p>AI-powered CCTV monitoring and real-time object tracking.</p></div><div className="lm-header-stats"><span className={`lm-system ${online ? 'online' : 'offline'}`}>{online ? <Wifi size={14} /> : <WifiOff size={14} />}{online ? 'System Online' : 'System Offline'}</span><span><strong>{configured}</strong> / 3 configured</span><span><strong>{processing}</strong> processing feeds</span><button type="button" className="lm-icon-button" aria-label="Refresh camera status" title="Refresh cameras" disabled={refreshing} onClick={refresh}>{refreshing ? <LoaderCircle size={16} className="animate-spin" /> : <RefreshCw size={16} />}</button></div></header>
    {refreshError && <p role="alert" className="lm-page-error">{refreshError}</p>}
    <section className="lm-camera-overview" aria-label="Camera status overview">{Object.keys(MONITOR_CAMERAS).map(id => <CameraStatusCard key={id} cameraId={id} selected={id === selectedCamera} onSelect={selectCamera} />)}</section>
    <div className="lm-workspace-heading"><div><h2>Monitoring workspace</h2><span>{MONITOR_CAMERAS[selectedCamera]}</span></div></div>
    <div className="lm-workspace">
      <LiveMonitor key={`monitor-${selectedCamera}`} cameraId={selectedCamera} onUpload={() => uploadInput.current?.click()} canUpload={canUpload} />
      <LiveVideoSession key={`controls-${selectedCamera}`} cameraId={selectedCamera} inputRef={uploadInput} />
    </div>
    <DetectionPanel analytics={analytics} online={online} />
    <footer className="lm-footer"><span><ScanLine size={13} />Anonymous tracking IDs · No identity recognition</span><span>Videos stay on the local processing server</span></footer>
  </div>;
}
