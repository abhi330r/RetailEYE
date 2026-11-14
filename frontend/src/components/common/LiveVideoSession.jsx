import React, { useEffect, useId, useRef, useState } from 'react';
import { CheckCircle2, FileVideo, LoaderCircle, Pause, Play, RotateCcw, Square, UploadCloud, X, AlertCircle } from 'lucide-react';
import { useVideoSession } from '../../services/VideoSessionContext';
import { MONITOR_CAMERAS, formatTime, formatBytes } from '../../services/monitoring';

const SUCCESS = { start: 'Processing session started.', pause: 'Processing paused. Tracking session retained.', resume: 'Processing resumed in the same session.', stop: 'Processing stopped. Selected video retained.', reset: 'Session cleared. Upload another video to continue.' };

export default function LiveVideoSession({ cameraId, inputRef }) {
  const session = useVideoSession(cameraId);
  const { analytics, backendOnline, uploading, uploadProgress, pendingFile, videoBusy, videoError, uploadVideo, controlVideo } = session;
  const [notice, setNotice] = useState('');
  const [localError, setLocalError] = useState('');
  const [working, setWorking] = useState('');
  const [dragging, setDragging] = useState(false);
  const [confirmation, setConfirmation] = useState(null);
  const dialog = useRef(null);
  const dropDepth = useRef(0);
  const inFlight = useRef(false);
  const id = useId();
  const status = analytics.video_status;
  const active = ['processing', 'paused'].includes(status);
  const busy = uploading || videoBusy || !!working;
  const canUpload = backendOnline && !busy && !active;
  const selected = !!analytics.video_id;
  const info = uploading ? pendingFile : analytics.video;
  const rawProgress = Number.isFinite(analytics.progress_percent) ? analytics.progress_percent : analytics.total_frames > 0 ? analytics.frame_number / analytics.total_frames * 100 : null;
  const progress = selected && rawProgress !== null ? Math.min(100, Math.max(0, rawProgress)) : null;
  const error = localError || videoError || analytics.error_message;

  useEffect(() => {
    const element = dialog.current;
    if (confirmation && !element.open) element.showModal();
    else if (!confirmation && element.open) element.close();
  }, [confirmation]);

  const upload = async files => {
    setNotice(''); setLocalError('');
    if (!canUpload || inFlight.current) { setLocalError(active ? 'Stop this camera before replacing its video.' : 'Wait for the current operation and check the backend connection.'); return; }
    if (files.length !== 1) { setLocalError('Choose one video for this camera.'); return; }
    const file = files[0];
    if (!/\.(mp4|avi|mov)$/i.test(file.name)) { setLocalError('Choose an MP4, AVI or MOV video.'); return; }
    if (!file.size) { setLocalError('The selected video is empty.'); return; }
    if (file.size > (analytics.max_upload_bytes || 500 * 1048576)) { setLocalError(`Video exceeds the ${Math.round((analytics.max_upload_bytes || 500 * 1048576) / 1048576)} MB limit.`); return; }
    inFlight.current = true; setWorking('upload');
    try {
      const result = await uploadVideo(file);
      if (result) setNotice('Video uploaded and validated. Ready to start processing.');
    } finally { inFlight.current = false; setWorking(''); }
  };

  const run = async action => {
    if (inFlight.current || busy || !backendOnline) return;
    setNotice(''); setLocalError('');
    inFlight.current = true; setWorking(action);
    try {
      const result = await controlVideo(action);
      if (result) setNotice(SUCCESS[action]);
    } finally { inFlight.current = false; setWorking(''); }
  };
  const ask = action => { setConfirmation({ action, sessionId: analytics.session_id, videoId: analytics.video_id }); };
  const confirm = () => {
    const target = confirmation;
    setConfirmation(null);
    if (target.sessionId !== analytics.session_id || target.videoId !== analytics.video_id) { setLocalError('The camera session changed. Refresh before trying again.'); return; }
    void run(target.action);
  };

  return <aside className="lm-session-panel" aria-label="Video Session">
    <header className="lm-session-heading"><div><span className="lm-eyebrow">SOURCE & CONTROLS</span><h2>Video Session</h2></div><span className="lm-camera-index">CAM 0{cameraId.slice(-1)}</span></header>
    <div className="lm-session-body">
      <section aria-labelledby={`${id}-source`}><h3 id={`${id}-source`}>Video Source</h3>
        <input ref={inputRef} id={`${id}-file`} type="file" accept=".mp4,.avi,.mov,video/mp4,video/x-msvideo,video/quicktime" className="sr-only" aria-label={`Choose video for ${MONITOR_CAMERAS[cameraId]}`} disabled={!canUpload} onChange={event => { const files = Array.from(event.target.files || []); event.target.value = ''; if (files.length) void upload(files); }} />
        <div className={`lm-dropzone ${dragging ? 'is-dragging' : ''} ${!canUpload ? 'is-disabled' : ''}`} onDragEnter={event => { event.preventDefault(); dropDepth.current += 1; if (canUpload) setDragging(true); }} onDragOver={event => { event.preventDefault(); event.dataTransfer.dropEffect = canUpload ? 'copy' : 'none'; }} onDragLeave={event => { event.preventDefault(); dropDepth.current = Math.max(0, dropDepth.current - 1); if (!dropDepth.current) setDragging(false); }} onDrop={event => { event.preventDefault(); dropDepth.current = 0; setDragging(false); if (event.dataTransfer.files.length) void upload(Array.from(event.dataTransfer.files)); }}>
          <UploadCloud size={21} aria-hidden="true" /><strong>{uploading ? 'Uploading video…' : active ? 'Video source locked while active' : 'Drop a CCTV video here'}</strong><span>{active ? 'Stop processing to replace the source' : 'or choose a file from your computer'}</span><button type="button" className="lm-button lm-primary" disabled={!canUpload} onClick={() => inputRef.current?.click()}><UploadCloud size={13} />{uploading ? 'Uploading…' : 'Upload Video'}</button><small>MP4, AVI, MOV · Up to {Math.round((analytics.max_upload_bytes || 500 * 1048576) / 1048576)} MB</small>
        </div>
        {uploading && <div className="lm-upload-progress" role="status"><span>{uploadProgress === 100 ? 'Validating video…' : `Uploading ${uploadProgress === null ? '' : `${uploadProgress}%`}`}</span><progress aria-label="Video upload progress" max="100" value={uploadProgress ?? undefined} /></div>}
        {info ? <div className="lm-source-file"><FileVideo size={17} /><div><strong title={info.filename}>{info.filename}</strong><span>{formatBytes(info.file_size)}{analytics.video && !uploading ? ` · ${formatTime(analytics.video.duration_seconds)} · ${analytics.video.width} × ${analytics.video.height}` : ''}</span></div></div> : <p className="lm-source-empty">No video assigned to this camera.</p>}
      </section>
      <section className="lm-controls" aria-labelledby={`${id}-controls`}><h3 id={`${id}-controls`}>Processing Controls</h3><div className="lm-control-grid">
        <button type="button" className="lm-button lm-primary lm-start" disabled={busy || active || !selected || !backendOnline || status === 'error'} onClick={() => run('start')}>{working === 'start' || analytics.initializing ? <LoaderCircle size={14} className="animate-spin" /> : <Play size={14} />}{analytics.initializing ? 'Loading AI model…' : 'Start Processing'}</button>
        <button type="button" className="lm-button" disabled={busy || status !== 'processing' || analytics.initializing || !backendOnline} onClick={() => run('pause')}><Pause size={13} />Pause</button>
        <button type="button" className="lm-button" disabled={busy || status !== 'paused' || !backendOnline} onClick={() => run('resume')}><Play size={13} />Resume</button>
        <button type="button" className="lm-button lm-danger" disabled={busy || !active || !backendOnline} onClick={() => ask('stop')}><Square size={12} />Stop</button>
        <button type="button" className="lm-button" disabled={busy || !selected || !backendOnline} onClick={() => ask('reset')}><RotateCcw size={13} />Reset</button>
      </div>{working && <p className="lm-operation" role="status"><LoaderCircle size={12} className="animate-spin" />{working === 'upload' ? 'Uploading and validating source…' : `Applying ${working}…`}</p>}</section>
      <section className="lm-progress-section" aria-labelledby={`${id}-progress`}><div><h3 id={`${id}-progress`}>Video Progress</h3><strong>{progress === null || !backendOnline ? '--' : `${progress.toFixed(1)}%`}</strong></div><progress max="100" value={backendOnline ? progress ?? 0 : 0} aria-label="Processing percentage" /><div className="lm-playback-time"><span>{selected ? formatTime(analytics.position_seconds) : '--'}</span><span>{formatTime(analytics.duration_seconds)}</span></div><p>{selected && analytics.looping ? `Loop enabled · ${analytics.loop_count ?? 0} completed loops` : 'Playback position from the video session'}</p></section>
      {error && <div className="lm-message lm-message-error" role="alert"><AlertCircle size={15} /><span>{error}</span></div>}
      {notice && !error && <div className="lm-message lm-message-success" role="status"><CheckCircle2 size={15} /><span>{notice}</span><button type="button" onClick={() => setNotice('')} aria-label="Dismiss notification"><X size={13} /></button></div>}
    </div>
    <dialog ref={dialog} className="lm-confirm-dialog" aria-labelledby={`${id}-confirm`} onClose={() => setConfirmation(null)}>
      <span className="lm-confirm-icon"><Square size={19} /></span><h2 id={`${id}-confirm`}>{confirmation?.action === 'reset' ? 'Reset this camera session?' : 'Stop this processing session?'}</h2><p>{confirmation?.action === 'reset' ? 'This stops processing and removes this camera’s temporary upload. Your original file stays on your computer.' : 'Video capture and AI processing will stop. The selected video stays available to start again.'}</p><strong>{MONITOR_CAMERAS[cameraId]}</strong><div><form method="dialog"><button className="lm-button" autoFocus>Cancel</button></form><button type="button" className="lm-button lm-danger-solid" onClick={confirm}>{confirmation?.action === 'reset' ? 'Reset Session' : 'Stop Processing'}</button></div>
    </dialog>
  </aside>;
}
