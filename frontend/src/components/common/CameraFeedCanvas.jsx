import React, { useState } from 'react';
import { Camera, RefreshCw, Users, Cpu } from 'lucide-react';
import { useVideoSession, VIDEO_LABELS } from '../../services/VideoSessionContext';
import VideoUploadControls from './VideoUploadControls';
import { liveMetrics } from '../../services/liveMetrics';

export default function CameraFeedCanvas({ selectedCamera = 'cam_02', onSelectCamera, className = '', height = 'h-96', showControls = true, realtimeAnalytics, presentation = 'default', emptyContent }) {
  const [localSelection, setLocalSelection] = useState(null);
  const camId = showControls && !onSelectCamera && localSelection?.source === selectedCamera ? localSelection.camera : selectedCamera;
  const session = useVideoSession(camId);
  const analytics = session?.analytics || realtimeAnalytics || { video_status: 'empty' };
  const [retry, setRetry] = useState(0);
  const [failedStream, setFailedStream] = useState(null);
  const streamIdentity = `${camId}-${analytics.session_id}-${retry}`;
  const streamError = failedStream === streamIdentity;
  const live = liveMetrics(analytics);
  const status = session?.uploading ? 'Uploading' : VIDEO_LABELS[analytics.video_status] || 'No video selected';
  const hasFrame = analytics.has_frame && analytics.session_id && !['offline', 'error'].includes(analytics.video_status) && (!analytics.camera_id || analytics.camera_id === camId);
  const reconnect = () => { setFailedStream(null); setRetry(value => value + 1); };
  const cameraNames = { cam_01: 'Camera 1 — Store', cam_02: 'Camera 2 — Aisle', cam_03: 'Camera 3 — Checkout' };
  return <div className={className}>
    <div className={`relative rounded-xl border border-slate-800 bg-slate-950 shadow-md ${presentation === 'dashboard' ? 'rd-camera-feed' : presentation === 'monitor' ? 'lm-camera-feed' : ''}`}>
      {presentation === 'default' && <div className="flex flex-wrap items-center justify-between gap-2 rounded-t-xl bg-slate-900 p-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded px-2.5 py-1 text-[10px] font-bold uppercase ${live.running ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-slate-200'}`}>{status}</span>
          <span className="flex items-center gap-1.5 font-semibold text-white"><Camera size={14} className="text-blue-400" />{cameraNames[camId]}</span>
        </div>
        {<span className="font-mono text-[11px] text-emerald-300">Video {live.videoFps} / Detection {live.detectionFps} FPS</span>}
      </div>}
      <div className={`relative flex w-full ${height} items-center justify-center bg-black`}>
        {hasFrame ? <img key={`${camId}-${analytics.session_id}-${retry}`} src={`/api/video/stream?camera_id=${camId}&session=${analytics.session_id}&retry=${retry}`} alt={`AI-processed uploaded video from ${cameraNames[camId]}`} className="block h-full w-full object-contain" onLoad={() => setFailedStream(null)} onError={() => setFailedStream(streamIdentity)} /> : emptyContent || <div className="rd-empty-feed max-w-full p-6 text-center text-slate-400"><Camera className="mx-auto mb-3 h-10 w-10 text-slate-600" /><p className="text-sm font-semibold text-slate-200">{status}</p><p className="mt-2 text-xs">{analytics.initializing ? 'Loading YOLO and tracking model…' : 'Upload a video to begin monitoring.'}</p></div>}
        {streamError && ['processing', 'paused'].includes(analytics.video_status) && <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/90 p-5 text-center text-slate-300"><p className="text-xs">Stream disconnected. Check the backend connection.</p><button type="button" onClick={reconnect} className="flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white"><RefreshCw size={14} />Reconnect</button></div>}
        {hasFrame && presentation !== 'dashboard' && <div className="lm-detection-overlay absolute bottom-3 right-3 flex flex-wrap items-center gap-3 rounded-lg border border-slate-700 bg-slate-900/90 px-3 py-2 text-xs text-slate-300"><span className="flex items-center gap-1.5"><Users size={14} className="text-emerald-400" />{live.people} people</span><span className="flex items-center gap-1.5"><Cpu size={14} className="text-blue-400" />{live.tracks} tracks</span>{presentation === 'monitor' && <span>{live.detectionFps} detection FPS</span>}</div>}
      </div>
      {showControls && <div className="flex flex-wrap items-center justify-between gap-3 rounded-b-xl border-t border-slate-800 bg-slate-900 p-3 text-xs">
        <div className="flex flex-wrap gap-1.5">{Object.entries(cameraNames).map(([id, name]) => <button type="button" key={id} onClick={() => { setLocalSelection({ source: selectedCamera, camera: id }); onSelectCamera?.(id); }} className={`flex items-center gap-1.5 rounded-lg px-3 py-2 font-medium ${camId === id ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400'}`}><Camera size={14} />{name.split(' — ')[0]}</button>)}</div>
        {<button type="button" disabled={!hasFrame} onClick={reconnect} className="rounded-lg bg-slate-800 p-2 text-slate-400 disabled:opacity-40" aria-label="Reload processed stream"><RefreshCw size={14} /></button>}
      </div>}
    </div>
    {showControls && <VideoUploadControls cameraId={camId} />}
  </div>;
}
