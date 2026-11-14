"""One local upload session, one decoder and one latest-frame inference worker."""
import importlib.util
import logging
import math
import os
import sys
import threading
import time
import uuid
from collections import deque
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path

logger = logging.getLogger("retaileye.video_processor")
# At most one outstanding job per camera; FIFO execution prevents three CPU
# models from saturating the laptop or concurrently mutating tracker state.
_inference_executor = ThreadPoolExecutor(max_workers=1, thread_name_prefix="RetailEye-Inference")


class VideoProcessor:
    def __init__(self, model_name="yolo11n.pt", camera_id="cam_02", loop_video=True):
        self.camera_id = camera_id
        self.loop_video = loop_video
        backend = Path(__file__).resolve().parent.parent
        self.model_path = Path(os.getenv("RETAILEYE_MODEL_PATH", str(backend / model_name)))
        if not self.model_path.is_file() and (backend.parent / model_name).is_file():
            self.model_path = backend.parent / model_name
        self.inference_size = int(os.getenv("RETAILEYE_INFERENCE_SIZE", "768"))
        self.stream_width = int(os.getenv("RETAILEYE_STREAM_WIDTH", "1280"))
        self.max_stream_fps = float(os.getenv("RETAILEYE_STREAM_FPS", "30"))
        if not 320 <= self.inference_size <= 1536 or not 320 <= self.stream_width <= 1920 or not 1 <= self.max_stream_fps <= 60:
            raise ValueError("Invalid inference size, stream width or FPS configuration")
        self.state_lock = threading.RLock()
        self.frame_ready = threading.Condition(self.state_lock)
        self.render_lock = threading.Lock()
        self.inference_lock = threading.Lock()
        self.stop_event = threading.Event()
        self.run_gate = threading.Event()
        self.input_ready = threading.Event()
        self.inference_done = threading.Condition(self.state_lock)
        self.thread = None
        self.model = None
        self.model_ready = False
        self.engine = "Not loaded"
        self.inference_shape = self.inference_size
        self._clear()

    def _clear(self):
        self.video_path = None
        self.video = None
        self.video_status = "empty"
        self.session_id = None
        self.is_running = False
        self.initializing = False
        self.error_message = None
        self.current_customers = self.active_tracks = 0
        self.unique_track_ids = set()
        self.track_id_counter = 0
        self.processing_fps = self.stream_fps = self.source_fps = 0.0
        self.detection_latency_ms = 0.0
        self.last_detection_at = self.last_frame_at = 0.0
        self.latest_jpeg = None
        self.jpeg_sequence = 0
        self.frame_count = self.position_frames = self.processed_frames = 0
        self.total_frames = 0
        self.latest_input = None
        self.detections = None
        self.input_eof = False
        self.loop_count = 0
        self.inferred_sequence = -1

    def select_video(self, path, metadata):
        with self.state_lock:
            if self.thread and self.thread.is_alive():
                raise RuntimeError("Stop the active video first")
            self._clear()
            self.video_path = Path(path)
            self.video = dict(metadata)
            self.total_frames = metadata.get("total_frames", 0)
            self.source_fps = metadata.get("source_fps", 30.0)
            self.video_status = "ready"
            self.frame_ready.notify_all()

    def start(self):
        with self.state_lock:
            if self.thread and self.thread.is_alive():
                raise RuntimeError("A processing session is already active")
            if self.video_path is None or not self.video_path.is_file():
                raise RuntimeError("Upload a readable video before starting")
            path, metadata = self.video_path, self.video
            self._clear()
            self.video_path, self.video = path, metadata
            self.total_frames = metadata.get("total_frames", 0)
            self.source_fps = metadata.get("source_fps", 30.0)
            self.session_id = uuid.uuid4().hex
            self.video_status = "processing"
            self.is_running = self.initializing = True
            self.stop_event.clear()
            self.run_gate.set()
            self.input_ready.clear()
            self.thread = threading.Thread(target=self._run, name="RetailEye-VideoSession", daemon=True)
            self.thread.start()

    def pause(self):
        with self.state_lock:
            if self.video_status != "processing":
                raise RuntimeError("Only a processing session can be paused")
            self.video_status = "paused"
            self.run_gate.clear()
        # Acknowledge only after all in-flight decode/inference work has settled.
        with self.render_lock:
            pass
        with self.inference_lock:
            pass

    def resume(self):
        with self.state_lock:
            if self.video_status != "paused" or not self.is_running:
                raise RuntimeError("Only a paused session can be resumed")
            self.video_status = "processing"
            self.run_gate.set()
            self.input_ready.set()

    def stop(self):
        with self.state_lock:
            self.stop_event.set()
            self.run_gate.set()
            self.input_ready.set()
            self.inference_done.notify_all()
            self.frame_ready.notify_all()
        if self.thread and self.thread.is_alive():
            self.thread.join(timeout=30)
            if self.thread.is_alive():
                raise RuntimeError("Video worker is still stopping; retry shortly")
        with self.state_lock:
            self.is_running = False
            self.initializing = False
            self.video_status = "stopped" if self.video else "empty"
            self.processing_fps = self.stream_fps = 0.0
            self.frame_ready.notify_all()

    def reset(self):
        self.stop()
        with self.frame_ready:
            self._clear()
            self.frame_ready.notify_all()

    def _load_model(self, warmup):
        global cv2
        import cv2
        import torch
        from ultralytics import YOLO
        torch.set_num_threads(min(4, os.cpu_count() or 1))
        cv2.setNumThreads(2)
        if self.model is None:
            if not self.model_path.is_file():
                raise FileNotFoundError(f"YOLO model missing: {self.model_path.name}")
            optimized = self.model_path.with_name("yolo11n_768.onnx")
            use_onnx = self.model_path.name == "yolo11n.pt" and self.inference_size == 768 and optimized.is_file() and importlib.util.find_spec("onnxruntime") is not None
            self.model = YOLO(str(optimized if use_onnx else self.model_path), task="detect")
            if use_onnx:
                from .inference_runtime import use_shared_cpu_session
                self.model.add_callback("on_predict_start", use_shared_cpu_session)
            self.inference_shape = (448, 768) if use_onnx else self.inference_size
            self.engine = "ONNX CPU" if use_onnx else "PyTorch CPU"
        if not self.model_ready:
            try:
                self._track_frame(warmup)
            except Exception:
                if self.engine != "ONNX CPU":
                    raise
                logger.warning("ONNX initialization failed; using original YOLO weights", exc_info=True)
                self.model = YOLO(str(self.model_path), task="detect")
                self.inference_shape = self.inference_size
                self.engine = "PyTorch CPU"
                self._track_frame(warmup)
            self.model_ready = True
        # Reset only between sessions, never on pause/resume or polling.
        self._reset_trackers()

    def _reset_trackers(self):
        # Ultralytics also resets a process-global ID allocator. All real tracker
        # operations run on the FIFO executor; preserve each camera's allocator.
        module = sys.modules.get("ultralytics.trackers.basetrack")
        base = getattr(module, "BaseTrack", None)
        previous = base._count if base is not None else None
        try:
            for tracker in getattr(getattr(self.model, "predictor", None), "trackers", []):
                tracker.reset()
            self.track_id_counter = 0
        finally:
            if previous is not None:
                base._count = previous

    def _run(self):
        cap = None
        try:
            global cv2
            import cv2
            cap = cv2.VideoCapture(str(self.video_path))
            if not cap.isOpened():
                raise RuntimeError("The uploaded video could not be opened")
            ok, warmup = cap.read()
            if not ok or warmup is None:
                raise RuntimeError("The uploaded video has no readable frames")
            with self.inference_lock:
                _inference_executor.submit(self._load_model, warmup).result()
            cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
            with self.state_lock:
                self.initializing = False
            if not self.stop_event.is_set():
                self._processing_loop(cap)
            with self.state_lock:
                if not self.stop_event.is_set() and self.video_status != "error":
                    self.video_status = "completed"
        except Exception as exc:
            logger.exception("Video session failed")
            with self.state_lock:
                self.video_status = "error"
                self.error_message = str(exc)
        finally:
            if cap is not None:
                cap.release()
            with self.frame_ready:
                self.is_running = self.initializing = False
                self.processing_fps = self.stream_fps = 0.0
                self.frame_ready.notify_all()

    @staticmethod
    def _source_advance(now, deadline, source_fps, stride):
        return max(stride, max(0, int((now - deadline) * source_fps)))

    def _track_frame(self, frame):
        module = sys.modules.get("ultralytics.trackers.basetrack")
        base = getattr(module, "BaseTrack", None)
        previous = base._count if base is not None else None
        if base is not None:
            base._count = self.track_id_counter
        try:
            return self.model.track(source=frame, persist=True,
                tracker=str(Path(__file__).with_name("store_tracker.yaml")), classes=[0],
                imgsz=self.inference_shape, conf=0.15, iou=0.6, max_det=100, verbose=False)
        finally:
            # The first track() call may import BaseTrack lazily.
            module = sys.modules.get("ultralytics.trackers.basetrack")
            base = getattr(module, "BaseTrack", None)
            if base is not None:
                self.track_id_counter = base._count
                if previous is not None:
                    base._count = previous

    def _infer_latest(self, last_sequence):
        # Select at execution time, not before waiting behind the other cameras.
        # Only one job per camera is queued; superseded decoded frames are dropped.
        with self.state_lock:
            packet = self.latest_input
            if self.stop_event.is_set() or not self.run_gate.is_set() or packet is None or packet[0] == last_sequence:
                return None
        sequence, captured_at, frame = packet
        return sequence, captured_at, self._track_frame(frame)

    def _visible_detections(self, now):
        with self.state_lock:
            packet = self.detections
            # Account for measured queue/inference time and camera update rate.
            # Retain between updates, but never display abandoned boxes forever.
            interval = 1 / self.processing_fps if self.processing_fps > 0 else 0.5
            lifetime = min(1.5, max(0.5, 3 * interval + self.detection_latency_ms / 1000))
            return packet[2] if packet and now - packet[1] <= lifetime else []

    def _inference_loop(self):
        last_sequence = -1
        samples = deque()
        try:
            while not self.stop_event.is_set():
                self.input_ready.wait(timeout=0.2)
                self.input_ready.clear()
                if not self.run_gate.is_set():
                    continue
                with self.inference_lock:
                    if self.stop_event.is_set() or not self.run_gate.is_set():
                        continue
                    with self.state_lock:
                        packet, eof = self.latest_input, self.input_eof
                    if packet is None or packet[0] == last_sequence:
                        if eof:
                            return
                        continue
                    started = time.perf_counter()
                    result = _inference_executor.submit(self._infer_latest, last_sequence).result()
                    if result is None:
                        continue
                    sequence, captured_at, results = result
                    last_sequence = sequence
                    boxes = results[0].boxes if results else None
                    detections = []
                    if boxes is not None:
                        coords, confs = boxes.xyxy.cpu().tolist(), boxes.conf.cpu().tolist()
                        ids = boxes.id.int().cpu().tolist() if boxes.id is not None else [None] * len(coords)
                        detections = [(tuple(xy), float(conf), tid) for xy, conf, tid in zip(coords, confs, ids)]
                    finished = time.perf_counter()
                    if samples and finished - samples[-1] > 2:
                        samples.clear()
                    samples.append(finished)
                    while len(samples) > 2 and samples[0] < finished - 2:
                        samples.popleft()
                    with self.inference_done:
                        self.detections = (sequence, captured_at, detections)
                        self.current_customers = len(detections)
                        self.active_tracks = sum(tid is not None for _, _, tid in detections)
                        self.unique_track_ids.update(tid for _, _, tid in detections if tid is not None)
                        self.processing_fps = round((len(samples)-1)/(samples[-1]-samples[0]), 1) if len(samples)>1 else 0.0
                        self.detection_latency_ms = round((finished-started)*1000, 1)
                        self.last_detection_at = finished
                        self.processed_frames += 1
                        self.inferred_sequence = sequence
                        self.inference_done.notify_all()
        except Exception as exc:
            logger.exception("Detection failed")
            with self.state_lock:
                self.video_status, self.error_message = "error", f"Inference failed: {exc}"
            self.stop_event.set()
            self.run_gate.set()
            with self.inference_done:
                self.inference_done.notify_all()

    def _publish_frame(self, frame, boxes, displayed):
        scale = min(1.0, self.stream_width / frame.shape[1])
        if scale < 1:
            frame = cv2.resize(frame, (round(frame.shape[1]*scale), round(frame.shape[0]*scale)), interpolation=cv2.INTER_AREA)
        annotated = self._draw_annotations(frame, boxes, self.current_customers, self.active_tracks, scale)
        ok, buffer = cv2.imencode('.jpg', annotated, [int(cv2.IMWRITE_JPEG_QUALITY), 82])
        if not ok:
            raise RuntimeError("Could not encode processed video frame")
        now = time.perf_counter()
        displayed.append(now)
        with self.frame_ready:
            self.stream_fps = round((len(displayed)-1)/(displayed[-1]-displayed[0]),1) if len(displayed)>1 else 0.0
            self.latest_jpeg = buffer.tobytes()
            self.last_frame_at = now
            self.jpeg_sequence += 1
            self.frame_ready.notify_all()

    def _processing_loop(self, cap):
        source_fps = cap.get(cv2.CAP_PROP_FPS)
        source_fps = source_fps if math.isfinite(source_fps) and 1 <= source_fps <= 240 else 30.0
        self.source_fps = source_fps
        stride = max(1, math.ceil(source_fps / self.max_stream_fps))
        deadline, advance = time.perf_counter(), 1
        displayed = deque(maxlen=60)
        detector = threading.Thread(target=self._inference_loop, daemon=True, name="RetailEye-Detector")
        detector.start()
        try:
            while not self.stop_event.is_set():
                if not self.run_gate.is_set():
                    paused_at = time.perf_counter()
                    while not self.stop_event.is_set() and not self.run_gate.wait(0.1):
                        pass
                    deadline += time.perf_counter() - paused_at
                    displayed.clear()
                if self.stop_event.wait(max(0, deadline-time.perf_counter())):
                    break
                with self.render_lock:
                    if not self.run_gate.is_set() or self.stop_event.is_set():
                        continue
                    for _ in range(advance-1):
                        if not cap.grab():
                            break
                        self.position_frames += 1
                    ok, frame = cap.read()
                    if not ok or frame is None:
                        if not self.loop_video:
                            with self.state_lock:
                                self.input_eof = True
                            self.input_ready.set()
                            break
                        # Drain in-flight inference before the source jumps back.
                        # Keep the same decoder, model, session and MJPEG connection.
                        with self.inference_lock:
                            if self.stop_event.is_set():
                                break
                            cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
                            ok, frame = cap.read()
                            if not ok or frame is None:
                                raise RuntimeError("Could not restart the uploaded video")
                            _inference_executor.submit(self._reset_trackers).result()
                            with self.state_lock:
                                self.loop_count += 1
                                self.position_frames = 0
                                self.latest_input = None
                                self.detections = None
                                self.current_customers = self.active_tracks = 0
                                self.last_detection_at = 0.0
                                self.processing_fps = 0.0
                        deadline = time.perf_counter()
                        displayed.clear()
                    self.position_frames += 1
                    self.frame_count += 1
                    captured = time.perf_counter()
                    with self.state_lock:
                        self.latest_input = (self.frame_count, captured, frame)
                    self.input_ready.set()
                    boxes = self._visible_detections(captured)
                    self._publish_frame(frame, boxes, displayed)
                advance = self._source_advance(time.perf_counter(), deadline, source_fps, stride)
                deadline += advance / source_fps
            if not self.stop_event.is_set() and self.latest_input:
                # Flush the last frame through YOLO before completing and retain it.
                with self.inference_done:
                    self.inference_done.wait_for(lambda: self.stop_event.is_set() or self.inferred_sequence == self.latest_input[0], timeout=30)
                if not self.stop_event.is_set() and self.detections:
                    with self.render_lock:
                        self._publish_frame(self.latest_input[2], self.detections[2], displayed)
        finally:
            if not self.input_eof:
                self.stop_event.set()
                self.run_gate.set()
            self.input_ready.set()
            if self.stop_event.is_set():
                self.run_gate.set()
            detector.join(timeout=30)
            if detector.is_alive():
                self.stop_event.set()
                raise RuntimeError("Detector did not finish; restart the backend before another session")

    def _draw_annotations(self, frame, boxes, person_count: int, active_tracks: int, scale=1.0):
        """Draw clean, high-contrast bounding boxes, labels, and top telemetry HUD on the frame."""
        h, w = frame.shape[:2]
        output = frame.copy()

        # Draw detections and track IDs
        if boxes is not None and len(boxes) > 0:
            for coords, conf, tid in boxes:
                x1, y1, x2, y2 = (round(value * scale) for value in coords)

                # Color: Vibrant Emerald for tracked person, Sky Blue for unassigned detection
                box_color = (0, 210, 100) if tid is not None else (255, 160, 0)

                # Draw bounding box
                cv2.rectangle(output, (x1, y1), (x2, y2), box_color, 2)

                # Corner accent lines for modern AI look
                corner_len = min(15, (x2 - x1) // 4, (y2 - y1) // 4)
                if corner_len > 0:
                    cv2.line(output, (x1, y1), (x1 + corner_len, y1), (255, 255, 255), 2)
                    cv2.line(output, (x1, y1), (x1, y1 + corner_len), (255, 255, 255), 2)
                    cv2.line(output, (x2, y1), (x2 - corner_len, y1), (255, 255, 255), 2)
                    cv2.line(output, (x2, y1), (x2, y1 + corner_len), (255, 255, 255), 2)
                    cv2.line(output, (x1, y2), (x1 + corner_len, y2), (255, 255, 255), 2)
                    cv2.line(output, (x1, y2), (x1, y2 - corner_len), (255, 255, 255), 2)
                    cv2.line(output, (x2, y2), (x2 - corner_len, y2), (255, 255, 255), 2)
                    cv2.line(output, (x2, y2), (x2, y2 - corner_len), (255, 255, 255), 2)

                # Label text
                if tid is not None:
                    label = f"ID #{tid} | Person {int(conf * 100)}%"
                else:
                    label = f"Person {int(conf * 100)}%"

                font = cv2.FONT_HERSHEY_SIMPLEX
                font_scale = 0.52
                font_thick = 1
                (lw, lh), baseline = cv2.getTextSize(label, font, font_scale, font_thick)

                # Label background tag
                tag_y1 = max(0, y1 - lh - 8)
                tag_y2 = y1
                tag_x2 = min(w, x1 + lw + 12)
                cv2.rectangle(output, (x1, tag_y1), (tag_x2, tag_y2), (20, 24, 33), -1)
                cv2.rectangle(output, (x1, tag_y1), (tag_x2, tag_y2), box_color, 1)

                # Label text
                cv2.putText(output, label, (x1 + 6, y1 - 5), font, font_scale, (255, 255, 255), font_thick, cv2.LINE_AA)

        return output

    def get_current_analytics(self):
        with self.state_lock:
            now = time.perf_counter()
            running = self.video_status == "processing"
            detection_fresh = self.last_detection_at > 0 and now-self.last_detection_at < 2
            video_fresh = self.last_frame_at > 0 and now-self.last_frame_at < 2
            frozen = self.video_status in {"paused", "completed", "stopped"}
            progress = min(100.0, self.position_frames / self.total_frames * 100) if self.total_frames else None
            if self.video_status == "completed":
                progress = 100.0
            return {
                "current_customers": self.current_customers if detection_fresh or frozen else 0,
                "active_tracks": self.active_tracks if detection_fresh or frozen else 0,
                "active_tracking_ids": [tid for _, _, tid in self.detections[2] if tid is not None] if self.detections and (detection_fresh or frozen) else [],
                "unique_tracks_seen": len(self.unique_track_ids),
                "processing_fps": self.processing_fps if running and detection_fresh else 0.0,
                "stream_fps": self.stream_fps if running and video_fresh else 0.0,
                "source_fps": self.source_fps,
                "inference_size": self.inference_size, "video_status": self.video_status,
                "status": self.video_status, "initializing": self.initializing,
                "error_message": self.error_message,
                "detection_latency_ms": self.detection_latency_ms,
                "engine": self.engine, "session_id": self.session_id,
                "video": self.video, "video_id": self.video.get("video_id") if self.video else None,
                "camera_id": self.camera_id, "frame_number": self.position_frames,
                "total_frames": self.total_frames, "processed_frames": self.processed_frames,
                "looping": self.loop_video, "loop_count": self.loop_count,
                "progress_percent": round(progress, 1) if progress is not None else None,
                "position_seconds": round(self.position_frames/self.source_fps, 2) if self.source_fps else 0.0,
                "duration_seconds": self.video.get("duration_seconds") if self.video else None,
                "has_frame": self.latest_jpeg is not None,
                "sampled_at": datetime.now(timezone.utc).isoformat(),
                "max_upload_bytes": int(os.getenv("RETAILEYE_MAX_UPLOAD_MB", "500"))*1024*1024,
            }

    def get_latest_frame_bytes(self):
        with self.state_lock:
            return self.latest_jpeg

    def generate_mjpeg_stream(self, session_id=None):
        last_sequence = -1
        with self.state_lock:
            expected = session_id or self.session_id
        while True:
            with self.frame_ready:
                self.frame_ready.wait_for(lambda: expected != self.session_id or not self.is_running or (self.latest_jpeg is not None and self.jpeg_sequence != last_sequence), timeout=1)
                if expected != self.session_id:
                    break
                if self.latest_jpeg is None or self.jpeg_sequence == last_sequence:
                    if not self.is_running:
                        break
                    continue
                frame, last_sequence = self.latest_jpeg, self.jpeg_sequence
            yield b"--frame\r\nContent-Type: image/jpeg\r\n" + f"Content-Length: {len(frame)}\r\n\r\n".encode() + frame + b"\r\n"


video_processor = VideoProcessor()
