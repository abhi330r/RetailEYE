// Presentation only: all measurements remain sourced from camera session snapshots.
export const MONITOR_CAMERAS = { cam_01: 'Camera 1 — Entrance', cam_02: 'Camera 2 — Aisle (Groceries)', cam_03: 'Camera 3 — Checkout' };
export const MONITOR_STATUS = { empty: 'No Video Selected', ready: 'Ready', processing: 'Processing', paused: 'Paused', completed: 'Completed', stopped: 'Stopped', error: 'Error', offline: 'Offline', uploading: 'Uploading' };
export const formatTime = value => Number.isFinite(value) ? `${Math.floor(value / 60)}:${String(Math.floor(value % 60)).padStart(2, '0')}` : '--';
export const formatBytes = value => Number.isFinite(value) ? value < 1048576 ? `${(value / 1024).toFixed(1)} KB` : `${(value / 1048576).toFixed(2)} MB` : '--';
export function monitoringMetrics(snapshot, online) {
  const available = online && snapshot?.has_frame && !['empty', 'ready', 'offline', 'error'].includes(snapshot?.video_status);
  const fps = value => available && Number.isFinite(value) ? value.toFixed(1) : '--';
  return {
    people: available && Number.isFinite(snapshot.current_customers) ? snapshot.current_customers : '--',
    tracks: available && Number.isFinite(snapshot.active_tracks) ? snapshot.active_tracks : '--',
    unique: available && Number.isFinite(snapshot.unique_tracks_seen) ? snapshot.unique_tracks_seen : '--',
    ids: available ? snapshot.active_tracking_ids || [] : [],
    detectionFps: fps(snapshot?.processing_fps), videoFps: fps(snapshot?.stream_fps),
    available,
  };
}
