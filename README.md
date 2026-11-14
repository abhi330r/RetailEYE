# RetailEye — AI-Powered Visual Retail Intelligence

Local CCTV video upload, YOLO11n person detection and BoT-SORT tracking inside the existing React dashboard. The dashboard design, navigation and settings remain in the same application.

## Run on this Windows computer

Open two PowerShell terminals in the project folder.

**Backend:**
```powershell
$env:PYTHONUTF8 = "1"
.\backend_venv\Scripts\python.exe backend/run.py
```

**Frontend:**
```powershell
cd frontend
npm.cmd run dev
```

Open [RetailEye](http://127.0.0.1:3000/). Backend: [port 8080](http://127.0.0.1:8080/). API documentation: [Swagger](http://127.0.0.1:8080/docs).

You can also double-click `start-backend.cmd` and `start-frontend.cmd`. Keep both server terminals open. Use Ctrl+C to stop them. Only one backend instance should run; the Vite proxy forwards `/api` and the legacy `/video` alias to port 8080.

## First installation / another computer

Install Python 3.11 or 3.12 and a compatible Node.js version (22.12+ or 24 LTS). The existing environment on this computer uses Python 3.14; a copied virtual environment should be recreated on another machine.

```powershell
py -3.12 -m venv backend_venv
.\backend_venv\Scripts\python.exe -m pip install -r backend/requirements.txt
cd frontend
npm.cmd ci
```

Required Python packages: FastAPI, Uvicorn, Pydantic, OpenCV, Ultralytics and python-multipart. The existing `yolo11n.pt` weights must be in the project root or backend folder. Uploading a video does not download or upload anything to a cloud service.

Optional faster CPU runtime (already installed and exported on this computer):
```powershell
.\backend_venv\Scripts\python.exe -m pip install -r backend/requirements-optimize.txt
.\backend_venv\Scripts\python.exe backend/optimize_model.py
```

The backend uses `yolo11n_768.onnx` when available for the default 768px configuration, with a PyTorch fallback. Each camera retains its own YOLO predictor, tracker and ID allocator across sessions. With the default ONNX CPU engine, immutable weights and one bounded, non-spinning inference thread pool are shared across cameras; mutable tracker state is never shared. BoT-SORT resets between new sessions, never for Pause/Resume or analytics polling.

## Upload to Camera 1, Camera 2 or Camera 3

1. Open **Live View** and select **Camera 1 — Store**, **Camera 2 — Aisle**, or **Camera 3 — Checkout** (also available on the dashboard).
2. Click **Upload Video** and choose an MP4, AVI or MOV file.
3. Wait for validation. The filename, size, upload progress and **Ready to process** status appear. Uploading does not start inference.
4. Click **Start Processing**. The processed frames, person boxes and tracking IDs appear in the same video panel.
5. **Pause** freezes playback and inference; **Resume** continues the same source position and tracker.
6. **Stop Processing** releases VideoCapture and workers, retaining the selected upload for restart or replacement.
7. **Reset** stops processing, removes the selected temporary upload and clears the session. Another video can then be uploaded.

Each camera card has its own Upload Video button. Files, progress, tracker IDs, final frames and resets remain separate for each camera. All three cameras can process independently, including while another camera is paused or looping. Pause, Resume, Stop and Reset affect only their selected camera. Heavy inference jobs are scheduled through a shared FIFO CPU worker to limit CPU contention; playback remains independent per camera. Each job picks the newest decoded frame when it actually receives CPU time, rather than processing a frame that aged in the queue. Replacement is allowed while ready, stopped, completed or in error. Stop or reset before replacing a processing/paused source. At EOF, the video automatically restarts from the beginning and keeps processing until Pause, Stop or Reset. The session and stream stay connected; progress wraps back to the start. Tracker state resets at the loop boundary to avoid carrying boxes across the scene jump. The model is reused, and `loop_count` reports completed loops.

## API

| Method | Endpoint | Body / behavior |
|---|---|---|
| POST | `/api/video/upload` | Multipart `file`; query `camera_id=cam_01`, `cam_02` or `cam_03`; returns video ID, filename, byte size and video metadata |
| POST | `/api/video/start` | `{ "video_id": "...", "camera_id": "cam_01" }` |
| POST | `/api/video/pause` | `{ "session_id": "...", "camera_id": "cam_01" }` |
| POST | `/api/video/resume` | Same camera and session IDs |
| POST | `/api/video/stop` | Stops and releases resources |
| POST | `/api/video/reset` | Stops, clears session and deletes its upload |
| GET | `/api/video/status` | Query `camera_id` for one camera or `all_cameras=true` for all camera snapshots and the active camera IDs |
| GET | `/api/analytics/current` | Same processing state; does not start inference |
| GET | `/api/video/stream?camera_id=cam_01&session=...` | MJPEG processed frames; all viewers share the same pipeline |

`/video` remains a compatibility alias for the stream. Omitting `camera_id` defaults to Camera 2 for older clients. `/api/analytics/current?camera_id=cam_01` returns that camera’s metrics. Controls reject stale session IDs and duplicate starts. A stream connection cannot create another inference worker.

## File handling and configuration

- Uploaded files are streamed to camera-specific folders under `backend/uploads/` with unique generated names. The original filename is only display metadata.
- Extension, non-empty size and first-frame readability are validated; actual decoding support depends on the OpenCV codecs installed.
- The default maximum file size is **500 MB**. Request bytes are bounded before multipart spooling completes; file bytes are checked while writing.
- Failed uploads and replaced files are removed. Reset deletes the selected upload only after processing stops. Stop retains it for replay. Videos loop automatically instead of completing after one pass.
- Selection metadata is process-local. After a backend restart, upload again. Abandoned generated files older than 24 hours are cleaned at startup; unrelated files and the current selection are protected.
- Never run the old `seed_data.py` as routine setup: it replaces existing stored settings/data. Startup now initializes storage without seeding demo analytics.

Optional variables, set before starting the backend:
```powershell
$env:RETAILEYE_MAX_UPLOAD_MB = "500"
$env:RETAILEYE_MODEL_PATH = "C:\Models\yolo11n.pt"
$env:RETAILEYE_INFERENCE_SIZE = "768"
$env:RETAILEYE_STREAM_WIDTH = "1280"
$env:RETAILEYE_STREAM_FPS = "30"
```

No video path variable or hardcoded video file is required.

## Measured data and limits

- People count is the detection count in the latest processed frame. Active IDs and session-level unique tracker IDs are separate. Unique tracker IDs are **not verified store footfall**.
- Playback and inference run independently. The decoder advances in source time and the inference worker consumes the latest available frame without a growing queue. Boxes update at detector speed. Overlay expiry adapts to measured inference latency/update rate (0.5–1.5 seconds) so normal multi-camera scheduling does not flash boxes off between results. Empty detections clear boxes immediately, loop boundaries clear old boxes, and stalled detections still expire. This does not guarantee inference on every original source frame.
- Video FPS and detection FPS are different measurements. Pause/stop show zero live FPS while retaining the last actual results.
- Video aspect ratio is preserved with `object-fit: contain`. No raw recordings are stored in SQLite and no video is sent to an external cloud.
- Shelf stock, queue wait, dwell time, historical footfall and retail reports are not inferred by this person-only pipeline. Their navigation is retained and shows a no-measured-data state; demo numbers are not displayed. Existing stored database records are not deleted.
- All three cameras support local uploads. A camera without an upload shows No video selected rather than synthetic CCTV or fabricated counts.
- Face blurring, RTSP ingestion, audio playback and processed-video downloads are not implemented. The three camera sessions can run together. Detection FPS depends on shared CPU capacity; video playback and measured FPS remain separate per camera.

## Verification

Implementation files:

- Backend session/pipeline: `backend/app/main.py`, `backend/app/video_processor.py`, `backend/app/video_session.py`, `backend/app/camera_sessions.py`, `backend/app/upload_limit.py`, `backend/run.py`.
- Existing frontend integration: `frontend/src/App.jsx`, `frontend/src/components/common/CameraFeedCanvas.jsx`, `frontend/src/pages/LiveView.jsx`, `frontend/src/pages/Dashboard.jsx`, `frontend/src/pages/Settings.jsx`, `frontend/src/services/api.js`, `frontend/src/services/liveMetrics.js`, `frontend/vite.config.js`.
- Upload UI/client: `frontend/src/components/common/VideoUploadControls.jsx`, `frontend/src/services/VideoSessionContext.jsx`, `frontend/src/services/videoApi.js`.
- Verification/config: `backend/tests/test_camera_sessions.py`, `backend/tests/test_video_upload.py`, `backend/tests/test_video_scheduling.py`, `backend/tests/test_regressions.py`, `backend/requirements-dev.txt`, `.gitignore`, and this README. Runtime dependencies were already present in `backend/requirements.txt`; `requirements-optimize.txt` remains optional.

```powershell
.\backend_venv\Scripts\python.exe -m pip install -r backend/requirements-dev.txt
.\backend_venv\Scripts\python.exe -m unittest discover -s backend/tests -v
cd frontend
npm.cmd run build
```

Tests use temporary files/databases and cover upload validation and cleanup, size limits, source safety, replacement, explicit start, duplicate/stale controls, Pause/Resume continuity, Stop/Reset, completion, streaming and reuse of one model. Actual uploaded CCTV processing should also be checked through the camera panels with the local YOLO model. Concurrent-session tests cover Camera 1 paused while Cameras 2 and 3 process, plus tracker-ID isolation when another camera loops.
