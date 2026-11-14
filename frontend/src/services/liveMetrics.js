export function liveMetrics(analytics) {
  const running = analytics?.video_status === 'processing';
  const hasResults = ['processing', 'paused', 'completed', 'stopped'].includes(analytics?.video_status);
  const fps = (value) => Number.isFinite(value) && running ? value.toFixed(1) : '0.0';
  return {
    videoFps: fps(analytics?.stream_fps), detectionFps: fps(analytics?.processing_fps),
    people: hasResults ? analytics?.current_customers ?? 0 : 0,
    tracks: hasResults ? analytics?.active_tracks ?? 0 : 0, running,
  };
}
