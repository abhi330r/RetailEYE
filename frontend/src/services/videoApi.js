async function request(action, payload, options = {}) {
  const response = await fetch(`/api/video/${action}`, {
    method: payload === undefined ? 'GET' : 'POST', cache: 'no-store',
    headers: payload === undefined ? {} : { 'Content-Type': 'application/json' },
    body: payload === undefined ? undefined : JSON.stringify(payload),
    signal: options.signal || AbortSignal.timeout(65000),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'Video request failed. Refresh and retry.');
  return data;
}

export const videoApi = {
  status: (cameraId = 'cam_02') => request(`status?camera_id=${encodeURIComponent(cameraId)}`),
  statusAll: options => request('status?all_cameras=true', undefined, options),
  control: (action, payload = {}) => request(action, payload),
  upload(file, onProgress, cameraId = 'cam_02') {
    const xhr = new XMLHttpRequest();
    const promise = new Promise((resolve, reject) => {
      xhr.open('POST', `/api/video/upload?camera_id=${encodeURIComponent(cameraId)}`);
      xhr.timeout = 10 * 60 * 1000;
      xhr.upload.onprogress = event => onProgress(event.lengthComputable ? Math.min(100, Math.round(event.loaded / event.total * 100)) : null);
      xhr.onerror = () => reject(new Error('Backend disconnected. Check the server on port 8080.'));
      xhr.ontimeout = () => reject(new Error('Upload timed out. Please retry.'));
      xhr.onabort = () => reject(new Error('Upload cancelled.'));
      xhr.onload = () => {
        let data;
        try { data = JSON.parse(xhr.responseText); } catch { reject(new Error('Invalid server response. Check the backend connection.')); return; }
        if (xhr.status >= 200 && xhr.status < 300) resolve(data);
        else reject(new Error(typeof data.detail === 'string' ? data.detail : 'Upload failed. Please retry.'));
      };
      const body = new FormData(); body.append('file', file); xhr.send(body);
    });
    return { promise, abort: () => xhr.abort() };
  },
};
