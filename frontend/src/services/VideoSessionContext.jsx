import { createContext, useContext } from 'react';
export const VideoSessionContext = createContext(null);
export const CAMERA_NAMES = { cam_01: 'Camera 1 — Store', cam_02: 'Camera 2 — Aisle', cam_03: 'Camera 3 — Checkout' };
export const emptyVideoSnapshot = (camera_id, video_status = 'empty') => ({ camera_id, video_status, status: video_status, current_customers: 0, active_tracks: 0, unique_tracks_seen: 0, processing_fps: 0, stream_fps: 0, video: null, video_id: null, progress_percent: 0 });
export function useVideoSession(cameraId) {
  const root = useContext(VideoSessionContext);
  if (!root) return null;
  const camera = cameraId || root.selectedCamera;
  return {
    ...root, cameraId: camera,
    analytics: root.cameraSnapshots[camera] || emptyVideoSnapshot(camera),
    uploading: root.uploading && root.uploadCamera === camera,
    videoError: root.errorCamera === camera ? root.videoError : '',
    uploadVideo: file => root.uploadVideo(file, camera),
    controlVideo: action => root.controlVideo(action, camera),
  };
}
export const VIDEO_LABELS = {
  empty: 'No video selected', offline: 'Backend offline', ready: 'Ready to process',
  processing: 'Processing', paused: 'Paused', completed: 'Completed', error: 'Error', stopped: 'Stopped',
};
