import os
import cv2
import time
import threading
import logging
from pathlib import Path
from typing import Dict, Any, Set, Optional
from ultralytics import YOLO

logger = logging.getLogger("retaileye.video_processor")

class VideoProcessor:
    """
    Singleton video processing pipeline for RetailEye.
    Reads local video using OpenCV, runs YOLO person detection with BoT-SORT tracking,
    annotates frames with bounding boxes and track IDs, and maintains real-time analytics.
    """
    _instance = None
    _lock = threading.Lock()

    def __new__(cls, *args, **kwargs):
        with cls._lock:
            if cls._instance is None:
                cls._instance = super(VideoProcessor, cls).__new__(cls)
                cls._instance._initialized = False
            return cls._instance

    def __init__(self, video_filename: str = "store.mp4", model_name: str = "yolo11n.pt"):
        if getattr(self, "_initialized", False):
            return

        self.video_filename = video_filename
        self.model_name = model_name
        
        # Resolve backend paths
        backend_dir = Path(__file__).resolve().parent.parent
        self.video_path = backend_dir / video_filename
        self.model_path = backend_dir / model_name
        if not self.model_path.exists():
            # Check project root as well
            root_model = backend_dir.parent / model_name
            if root_model.exists():
                self.model_path = root_model

        # Real-time analytics state
        self.current_customers = 0
        self.active_tracks = 0
        self.unique_track_ids: Set[int] = set()
        self.processing_fps = 0.0
        self.video_status = "stopped"  # "processing", "stopped", "error"
        self.error_message: Optional[str] = None

        # Threading & streaming synchronization
        self.is_running = False
        self.thread: Optional[threading.Thread] = None
        self.state_lock = threading.Lock()
        self.latest_jpeg: Optional[bytes] = None
        self.frame_count = 0

        self.model: Optional[YOLO] = None
        self._initialized = True

    def start(self):
        """Start the background video processing thread."""
        with self.state_lock:
            if self.is_running:
                logger.info("VideoProcessor is already running.")
                return

            self.is_running = True
            self.video_status = "processing"
            self.error_message = None

        self.thread = threading.Thread(target=self._processing_loop, daemon=True, name="RetailEye-VideoProcessor")
        self.thread.start()
        logger.info(f"VideoProcessor thread started for {self.video_path}")

    def stop(self):
        """Stop the video processing thread."""
        with self.state_lock:
            self.is_running = False
            self.video_status = "stopped"

        if self.thread and self.thread.is_alive():
            self.thread.join(timeout=2.0)
        logger.info("VideoProcessor stopped.")

    def _processing_loop(self):
        """Main processing loop: read frame, track with YOLO & BoT-SORT, annotate, update analytics."""
        logger.info(f"Checking video file at: {self.video_path}")
        if not self.video_path.exists():
            err_msg = f"Video file not found at: {self.video_path}"
            logger.error(err_msg)
            print(f"[RetailEye VideoProcessor ERROR] {err_msg}")
            with self.state_lock:
                self.video_status = "error"
                self.error_message = err_msg
            return

        # Load YOLO model
        try:
            logger.info(f"Loading YOLO model: {self.model_name}...")
            print(f"[RetailEye] Loading YOLO model {self.model_name}...")
            self.model = YOLO(str(self.model_path if self.model_path.exists() else self.model_name))
            logger.info("YOLO model loaded successfully.")
        except Exception as e:
            err_msg = f"Failed to load YOLO model: {e}"
            logger.error(err_msg)
            print(f"[RetailEye VideoProcessor ERROR] {err_msg}")
            with self.state_lock:
                self.video_status = "error"
                self.error_message = err_msg
            return

        # Open Video Capture
        cap = cv2.VideoCapture(str(self.video_path))
        if not cap.isOpened():
            err_msg = f"OpenCV could not open video: {self.video_path}"
            logger.error(err_msg)
            print(f"[RetailEye VideoProcessor ERROR] {err_msg}")
            with self.state_lock:
                self.video_status = "error"
                self.error_message = err_msg
            return

        fps_history = []
        prev_time = time.time()

        print(f"[RetailEye] Started person detection & BoT-SORT tracking on {self.video_filename}")

        while self.is_running:
            loop_start = time.time()
            ret, frame = cap.read()

            # Handle end of video -> restart from beginning (infinite loop)
            if not ret or frame is None:
                cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
                ret, frame = cap.read()
                if not ret or frame is None:
                    time.sleep(0.1)
                    continue

            self.frame_count += 1

            # Run YOLO Person Detection + BoT-SORT Tracking
            # class 0 is 'person' in COCO dataset
            try:
                results = self.model.track(
                    source=frame,
                    persist=True,
                    tracker="botsort.yaml",
                    classes=[0],
                    verbose=False
                )
            except Exception as e:
                logger.error(f"Inference error on frame {self.frame_count}: {e}")
                time.sleep(0.05)
                continue

            current_customers_count = 0
            active_tracks_count = 0
            boxes = None

            if results and len(results) > 0 and results[0].boxes is not None:
                boxes = results[0].boxes
                current_customers_count = len(boxes)

                # Check tracking IDs
                if boxes.id is not None:
                    track_ids = boxes.id.int().cpu().tolist()
                    active_tracks_count = len(track_ids)
                    with self.state_lock:
                        for tid in track_ids:
                            self.unique_track_ids.add(int(tid))

            # Annotate Frame with bounding boxes, tracking IDs, and telemetry
            annotated_frame = self._draw_annotations(frame, boxes, current_customers_count, active_tracks_count)

            # Compute actual processing FPS
            loop_end = time.time()
            frame_dt = max(loop_end - loop_start, 0.001)
            instant_fps = 1.0 / frame_dt

            fps_history.append(instant_fps)
            if len(fps_history) > 15:
                fps_history.pop(0)
            avg_fps = sum(fps_history) / len(fps_history)

            # Encode frame to JPEG for MJPEG streaming
            ret_enc, buffer = cv2.imencode('.jpg', annotated_frame, [int(cv2.IMWRITE_JPEG_QUALITY), 80])
            if ret_enc:
                jpeg_bytes = buffer.tobytes()
            else:
                jpeg_bytes = None

            # Update shared state thread-safely
            with self.state_lock:
                self.current_customers = current_customers_count
                self.active_tracks = active_tracks_count
                self.processing_fps = round(avg_fps, 1)
                self.video_status = "processing"
                if jpeg_bytes is not None:
                    self.latest_jpeg = jpeg_bytes

            # Pace loop to natural video playback speed if processing is faster than video FPS (~30 FPS)
            elapsed = time.time() - loop_start
            target_dt = 1.0 / 30.0
            if elapsed < target_dt:
                time.sleep(target_dt - elapsed)

        cap.release()
        logger.info("Video capture released.")

    def _draw_annotations(self, frame, boxes, person_count: int, active_tracks: int):
        """Draw clean, high-contrast bounding boxes, labels, and top telemetry HUD on the frame."""
        h, w = frame.shape[:2]
        output = frame.copy()

        # Draw detections and track IDs
        if boxes is not None and len(boxes) > 0:
            coords = boxes.xyxy.cpu().numpy()
            confs = boxes.conf.cpu().numpy()
            tids = boxes.id.int().cpu().tolist() if boxes.id is not None else [None] * len(boxes)

            for i, box in enumerate(coords):
                x1, y1, x2, y2 = map(int, box)
                conf = float(confs[i])
                tid = tids[i] if i < len(tids) else None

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

        # Top Overlay HUD banner
        hud_h = 36
        hud_bg = output[0:hud_h, 0:w].copy()
        cv2.rectangle(hud_bg, (0, 0), (w, hud_h), (15, 23, 42), -1)
        cv2.addWeighted(hud_bg, 0.75, output[0:hud_h, 0:w], 0.25, 0, output[0:hud_h, 0:w])

        # Telemetry text
        hud_text = (
            f"RetailEye Edge AI  |  Model: YOLO11n + BoT-SORT  |  "
            f"People Detected: {person_count}  |  Active Tracks: {active_tracks}  |  "
            f"Unique Tracks: {len(self.unique_track_ids)}  |  "
            f"Speed: {self.processing_fps:.1f} FPS"
        )
        cv2.putText(output, hud_text, (15, 23), cv2.FONT_HERSHEY_SIMPLEX, 0.52, (220, 230, 242), 1, cv2.LINE_AA)

        # Live pulsating dot indicator
        dot_color = (0, 220, 100) if self.video_status == "processing" else (0, 165, 255)
        cv2.circle(output, (w - 30, 18), 6, dot_color, -1)

        return output

    def get_current_analytics(self) -> Dict[str, Any]:
        """Return current real-time analytics JSON."""
        with self.state_lock:
            return {
                "current_customers": self.current_customers,
                "active_tracks": self.active_tracks,
                "unique_tracks_seen": len(self.unique_track_ids),
                "processing_fps": self.processing_fps,
                "video_status": self.video_status
            }

    def get_latest_frame_bytes(self) -> Optional[bytes]:
        """Return latest encoded JPEG frame bytes."""
        with self.state_lock:
            return self.latest_jpeg

    def generate_mjpeg_stream(self):
        """Generator function for FastAPI StreamingResponse."""
        while self.is_running:
            frame_bytes = self.get_latest_frame_bytes()
            if frame_bytes is not None:
                yield (
                    b"--frame\r\n"
                    b"Content-Type: image/jpeg\r\n\r\n" + frame_bytes + b"\r\n"
                )
            time.sleep(0.033)  # Stream at ~30 FPS max

# Global singleton instance
video_processor = VideoProcessor()
