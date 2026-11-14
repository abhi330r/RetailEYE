import React, { useId, useRef } from 'react';
import { Upload, Play, Pause, RotateCcw, Square } from 'lucide-react';
import { useVideoSession, VIDEO_LABELS, CAMERA_NAMES } from '../../services/VideoSessionContext';

export default function VideoUploadControls({ compact = false, onChoose, cameraId, embedded = false }) {
  const session = useVideoSession(cameraId);
  const input = useRef(null);
  const progressId = useId();
  if (!session) return null;
  const { analytics, uploading, uploadProgress, pendingFile, videoBusy, videoError, uploadVideo, controlVideo, backendOnline } = session;
  const status = analytics.video_status;
  const active = ['processing', 'paused'].includes(status);
  const busy = uploading || videoBusy;
  const info = uploading ? pendingFile : analytics.video;
  const selected = !!analytics.video_id;
  const button = 'inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40';
  const pick = () => { onChoose?.(); input.current?.click(); };
  const uploadButton = <>
    <input ref={input} type="file" accept=".mp4,.avi,.mov,video/mp4,video/x-msvideo,video/quicktime" className="hidden" aria-label="Choose CCTV video" onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; if (file) uploadVideo(file); }} />
    <button type="button" onClick={pick} disabled={busy || active || !backendOnline} className={`${button} bg-blue-600 text-white border-blue-600 hover:bg-blue-700`}><Upload size={14} />Upload Video</button>
  </>;
  if (compact) return <div className="mt-3 flex flex-wrap items-center gap-2" onClick={e => e.stopPropagation()}>{uploadButton}</div>;
  return <section className={`mt-4 rounded-xl border border-slate-200 bg-white p-4 text-slate-800 ${embedded ? 'rd-session-controls' : ''}`} aria-label="Video processing controls">
    {!embedded && <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h3 className="text-sm font-bold">{CAMERA_NAMES[session.cameraId]} — Uploaded video</h3>
        <p role="status" className="mt-1 text-xs text-slate-500">{uploading ? (uploadProgress === 100 ? 'Validating video…' : 'Uploading…') : analytics.initializing ? 'Processing — loading model…' : VIDEO_LABELS[status] || 'No video selected'}</p>
        {info && <p className="mt-2 break-words text-xs"><strong>{info.filename}</strong><span className="ml-2 text-slate-400">{info.file_size < 1024 * 1024 ? `${(info.file_size / 1024).toFixed(1)} KB` : `${(info.file_size / 1024 / 1024).toFixed(2)} MB`}</span></p>}
      </div>
      {selected && <span className="text-xs tabular-nums text-slate-500">{analytics.position_seconds ?? 0}s / {analytics.duration_seconds ?? '—'}s</span>}
    </div>}
    <div className="rd-control-buttons mt-3 flex flex-wrap gap-2">
      {uploadButton}
      <button type="button" className={`${button} bg-emerald-50 text-emerald-700`} disabled={busy || active || !selected || !backendOnline} onClick={() => controlVideo('start')}><Play size={14} />Start Processing</button>
      <button type="button" className={button} disabled={busy || status !== 'processing' || analytics.initializing || !backendOnline} onClick={() => controlVideo('pause')}><Pause size={14} />Pause</button>
      <button type="button" className={button} disabled={busy || status !== 'paused' || !backendOnline} onClick={() => controlVideo('resume')}><Play size={14} />Resume</button>
      <button type="button" className={`${button} text-rose-600`} disabled={busy || !active || !backendOnline} onClick={() => controlVideo('stop')}><Square size={14} />Stop Processing</button>
      <button type="button" className={button} disabled={busy || (!selected && !videoError) || !backendOnline} onClick={() => controlVideo('reset')}><RotateCcw size={14} />Reset</button>
    </div>
    {uploading ? <div className="mt-3"><label htmlFor={progressId} className="text-xs text-slate-500">Upload {uploadProgress === null ? '' : `${uploadProgress}%`}</label><progress id={progressId} max="100" value={uploadProgress ?? undefined} className="mt-1 block w-full accent-blue-600" /></div> : selected && !embedded && <div className="mt-3"><label htmlFor={progressId} className="text-xs text-slate-500">Video progress {analytics.progress_percent === null ? '—' : `${analytics.progress_percent ?? 0}%`}</label><progress id={progressId} max="100" value={analytics.progress_percent ?? undefined} className="mt-1 block w-full accent-blue-600" /></div>}
    {(videoError || analytics.error_message) && <p role="alert" className="mt-3 text-xs text-rose-600">{videoError || analytics.error_message}</p>}
  </section>;
}
