"""Independent uploaded sources, cached models, trackers and session controls."""
import threading
from pathlib import Path

from fastapi import HTTPException

from app.video_processor import VideoProcessor
from app.video_session import VideoSessionService

CAMERAS = {"cam_01": "Camera 1 — Store", "cam_02": "Camera 2 — Aisle", "cam_03": "Camera 3 — Checkout"}


class CameraVideoSessions:
    def __init__(self, default_processor, uploads_dir=None, processor_factory=None):
        root = Path(uploads_dir or Path(__file__).resolve().parent.parent / "uploads")
        factory = processor_factory or (lambda camera_id: VideoProcessor(camera_id=camera_id))
        self.services = {
            camera: VideoSessionService(default_processor if camera == "cam_02" else factory(camera), root / camera)
            for camera in CAMERAS
        }
        self.max_bytes = self.services["cam_02"].max_bytes
        self.lock = threading.RLock()
        self.model_owner = None

    def for_camera(self, camera_id):
        if camera_id not in self.services:
            raise HTTPException(422, "Choose Camera 1, Camera 2 or Camera 3.")
        return self.services[camera_id]

    def active_camera(self):
        for camera, service in self.services.items():
            if service._active():
                return camera
        return None

    def active_cameras(self):
        return [camera for camera, service in self.services.items() if service._active()]

    def snapshots(self):
        with self.lock:
            active = self.active_cameras()
            return {"cameras": {camera: service.processor.get_current_analytics() for camera, service in self.services.items()}, "active_camera_id": active[0] if active else None, "active_camera_ids": active}

    def start_camera(self, camera_id, video_id):
        with self.lock:
            target = self.for_camera(camera_id)
            # A YOLO predictor owns mutable BoT-SORT state. Keep one cached model
            # per camera so concurrent sessions never reset each other's IDs.
            snapshot = target.start(video_id)
            self.model_owner = target.processor
            return snapshot

    def control_camera(self, camera_id, action, session_id=None):
        with self.lock:
            target = self.for_camera(camera_id)
            return target.control(action, session_id)

    def cleanup_expired(self):
        for service in self.services.values():
            service.cleanup_expired()

    def stop_all(self):
        with self.lock:
            for service in self.services.values():
                service.processor.stop()
