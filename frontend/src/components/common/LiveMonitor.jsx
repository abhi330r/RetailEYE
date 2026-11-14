import React, { useEffect, useRef, useState } from 'react';
import { Camera, Expand, LoaderCircle, Minimize, Pause, Play, UploadCloud, WifiOff, ArrowUpRight } from 'lucide-react';
import { useVideoSession } from '../../services/VideoSessionContext';
import { MONITOR_CAMERAS, MONITOR_STATUS, monitoringMetrics } from '../../services/monitoring';
import CameraFeedCanvas from './CameraFeedCanvas';

export default function LiveMonitor({ cameraId, onUpload, canUpload = false, compact = false, onSelect }) {
  const session = useVideoSession(cameraId);
  const { analytics, backendOnline, controlVideo, videoBusy } = session;
  const metrics = monitoringMetrics(analytics, backendOnline);
  const panel = useRef(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [fullscreenError, setFullscreenError] = useState('');
  const status = !backendOnline ? 'offline' : session.uploading ? 'uploading' : analytics.video_status;
  useEffect(() => {
    const update = () => setFullscreen(document.fullscreenElement === panel.current);
    const fail = () => setFullscreenError('Fullscreen is unavailable in this browser. Open RetailEye in Chrome or Edge.');
    document.addEventListener('fullscreenchange', update);
    panel.current?.addEventListener('fullscreenerror', fail);
    const element = panel.current;
    return () => { document.removeEventListener('fullscreenchange', update); element?.removeEventListener('fullscreenerror', fail); };
  }, []);
  const toggleFullscreen = () => {
    setFullscreenError('');
    if (!panel.current?.requestFullscreen) { setFullscreenError('Fullscreen is not supported by this browser.'); return; }
    const operation = document.fullscreenElement === panel.current ? document.exitFullscreen() : panel.current.requestFullscreen();
    operation?.catch(() => setFullscreenError('Fullscreen was blocked by the browser. Try opening the app in Chrome or Edge.'));
  };
  const empty = <div className="lm-feed-empty">{analytics.initializing ? <LoaderCircle size={30} className="animate-spin" /> : !backendOnline ? <WifiOff size={30} /> : <Camera size={30} />}<h3>{analytics.initializing ? 'Preparing AI monitoring' : !backendOnline ? 'Backend disconnected' : status === 'error' ? 'Video processing failed' : 'Camera feed unavailable'}</h3><p>{analytics.initializing ? 'Loading the detection model and camera tracker…' : !backendOnline ? 'Reconnect the local processing server to continue.' : status === 'error' ? analytics.error_message || 'Reset this session or upload another video.' : 'Upload a CCTV video to begin AI monitoring.'}</p>{!compact && <button type="button" className="lm-button lm-primary" onClick={onUpload} disabled={!canUpload}><UploadCloud size={14} />Upload Video</button>}{compact && <button type="button" className="lm-button" onClick={onSelect}>Open Camera<ArrowUpRight size={13} /></button>}</div>;

  return <section ref={panel} className={`lm-monitor ${compact ? 'lm-monitor-compact' : ''} ${fullscreen ? 'is-fullscreen' : ''}`} aria-label={`${MONITOR_CAMERAS[cameraId]} monitoring`}>
    <header className="lm-monitor-header"><div><span className="lm-monitor-icon"><Camera size={17} /></span><div><h2>{MONITOR_CAMERAS[cameraId]}</h2><span>{analytics.video ? `${analytics.video.width} × ${analytics.video.height}` : 'Local video source'}<span className="lm-spec-separator">·</span>Video {metrics.videoFps} FPS<span className="lm-spec-separator">·</span>Detection {metrics.detectionFps} FPS</span></div></div><div><span className={`lm-status lm-status-${status}`}><span />{analytics.initializing ? 'Loading' : MONITOR_STATUS[status] || 'No Video'}</span><button type="button" className="lm-icon-button" aria-label={fullscreen ? 'Exit fullscreen' : `Fullscreen ${MONITOR_CAMERAS[cameraId]}`} title={fullscreen ? 'Exit fullscreen' : 'Fullscreen'} onClick={toggleFullscreen}>{fullscreen ? <Minimize size={16} /> : <Expand size={16} />}</button></div></header>
    <CameraFeedCanvas selectedCamera={cameraId} key={cameraId} presentation="monitor" showControls={false} className="lm-feed" height="lm-video-stage" realtimeAnalytics={analytics} emptyContent={empty} />
    <div className="lm-monitor-footer"><span className={`lm-signal ${backendOnline && status === 'processing' && analytics.has_frame ? 'live' : ''}`}><span />{backendOnline && status === 'processing' && analytics.has_frame ? 'Live AI monitoring' : MONITOR_STATUS[status] || 'Standby'}</span><span>{compact ? <button type="button" onClick={onSelect}>Open Workspace<ArrowUpRight size={12} /></button> : `Session ${analytics.session_id ? analytics.session_id.slice(0,8) : '--'}`}</span></div>
    {fullscreenError && <p role="alert" className="lm-fullscreen-error">{fullscreenError}</p>}
    {fullscreen && <div className="lm-fullscreen-controls">{['processing','paused'].includes(status) && <button type="button" className="lm-button" disabled={videoBusy || analytics.initializing || !backendOnline} onClick={() => controlVideo(status === 'paused' ? 'resume' : 'pause')}>{status === 'paused' ? <Play size={14} /> : <Pause size={14} />}{status === 'paused' ? 'Resume' : 'Pause'}</button>}<button type="button" className="lm-button" onClick={toggleFullscreen}><Minimize size={14} />Exit fullscreen</button></div>}
  </section>;
}
