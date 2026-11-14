"""Local uploaded-video lifecycle. One controller owns one processing session."""
import math
import os
import re
import threading
import uuid
from pathlib import Path

from fastapi import HTTPException, UploadFile
from starlette.concurrency import run_in_threadpool


def inspect_video(path):
    import cv2
    cap = cv2.VideoCapture(str(path))
    try:
        ok, frame = cap.read() if cap.isOpened() else (False, None)
        if not ok or frame is None or frame.size == 0:
            raise ValueError("Video is corrupt, unreadable, or uses an unsupported codec.")
        fps = cap.get(cv2.CAP_PROP_FPS)
        fps = fps if math.isfinite(fps) and 1 <= fps <= 240 else 30.0
        total = cap.get(cv2.CAP_PROP_FRAME_COUNT)
        total = int(total) if math.isfinite(total) and total > 0 else 0
        return dict(source_fps=fps, total_frames=total, width=frame.shape[1], height=frame.shape[0], duration_seconds=round(total / fps, 3) if total else None)
    finally:
        cap.release()


class VideoSessionService:
    def __init__(self, processor, uploads_dir=None, max_bytes=None):
        self.processor = processor
        self.directory = Path(uploads_dir or Path(__file__).resolve().parent.parent / "uploads")
        self.max_bytes = max_bytes if max_bytes is not None else int(os.getenv("RETAILEYE_MAX_UPLOAD_MB", "500")) * 1024 * 1024
        self.lock = threading.RLock()
        self.records = {}
        self.default_video_path = None
        self.default_record = None

    def load_default(self, video_path: Path, auto_start: bool = True):
        with self.lock:
            if not video_path.is_file():
                return False
            if self._active():
                self.processor.stop()
            details = inspect_video(video_path)
            video_id = f"default_{self.processor.camera_id}"
            record = dict(
                video_id=video_id,
                camera_id=self.processor.camera_id,
                filename=f"Default — {video_path.name}",
                file_size=video_path.stat().st_size,
                is_default=True,
                **details
            )
            self.default_video_path = video_path
            self.default_record = record
            self.processor.select_video(video_path, record)
            self.records = {video_id: (video_path, record)}
            if auto_start:
                self.processor.start()
            return True

    def cleanup_expired(self):
        """Clean only our abandoned upload files, never a current selection."""
        import time
        cutoff = time.time() - 24 * 60 * 60
        if not self.directory.exists():
            return
        with self.lock:
            protected = {path for path, _ in self.records.values()}
            for path in self.directory.iterdir():
                if path in protected or not re.fullmatch(r"[a-f0-9]{32}\.(part|mp4|avi|mov)", path.name):
                    continue
                if path.is_file() and path.stat().st_mtime < cutoff:
                    path.unlink(missing_ok=True)

    def _active(self):
        return self.processor.thread is not None and self.processor.thread.is_alive()

    async def upload(self, file: UploadFile):
        filename = (file.filename or "").replace("\\", "/").split("/")[-1]
        filename = "".join(c for c in filename if c.isprintable())[:240]
        extension = Path(filename).suffix.lower()
        if extension not in {".mp4", ".avi", ".mov"}:
            await file.close()
            raise HTTPException(415, "Choose an MP4, AVI or MOV video.")
        with self.lock:
            if self._active():
                self.processor.stop()
        self.directory.mkdir(parents=True, exist_ok=True)
        video_id = uuid.uuid4().hex
        target = self.directory / f"{video_id}{extension}"
        temporary = self.directory / f"{video_id}.part"
        size = 0
        accepted = False
        owns_target = False
        owns_temporary = False
        try:
            with temporary.open("xb") as output:
                owns_temporary = True
                while chunk := await file.read(1024 * 1024):
                    size += len(chunk)
                    if size > self.max_bytes:
                        raise HTTPException(413, f"Video exceeds the {self.max_bytes // (1024 * 1024)} MB upload limit.")
                    await run_in_threadpool(output.write, chunk)
            if size == 0:
                raise HTTPException(400, "The selected video is empty.")
            # Give OpenCV the actual extension for decoder selection.
            if target.exists():
                raise HTTPException(409, "Upload ID collision. Please retry.")
            temporary.rename(target)
            owns_target = True
            try:
                details = await run_in_threadpool(inspect_video, target)
            except ValueError as exc:
                raise HTTPException(422, str(exc)) from exc
            record = dict(video_id=video_id, camera_id=self.processor.camera_id, filename=filename, file_size=size, **details)
            with self.lock:
                if self._active():
                    self.processor.stop()
                old_paths = [entry[0] for entry in self.records.values() if self.default_video_path is None or entry[0] != self.default_video_path]
                self.processor.select_video(target, record)
                self.records = {video_id: (target, record)}
                accepted = True
                for old_path in old_paths:
                    old_path.unlink(missing_ok=True)
                self.processor.start()
            return {**record, "status": "processing", "upload_status": "ready", "max_upload_bytes": self.max_bytes}
        finally:
            await file.close()
            if owns_temporary:
                temporary.unlink(missing_ok=True)
            if not accepted and owns_target:
                target.unlink(missing_ok=True)

    def _check_session(self, session_id):
        if session_id and session_id != self.processor.session_id:
            raise HTTPException(409, "This session has changed. Refresh and retry.")

    def start(self, video_id):
        with self.lock:
            if video_id not in self.records:
                raise HTTPException(404, "Uploaded video not found. Upload the file again.")
            if self._active():
                raise HTTPException(409, "A processing session is already active.")
            self.processor.start()
            return self.processor.get_current_analytics()

    def control(self, action, session_id=None):
        with self.lock:
            self._check_session(session_id)
            try:
                getattr(self.processor, action)()
            except RuntimeError as exc:
                raise HTTPException(409, str(exc)) from exc
            if action == "reset":
                for path, _ in self.records.values():
                    if self.default_video_path is None or path != self.default_video_path:
                        path.unlink(missing_ok=True)
                self.records.clear()
                if self.default_video_path and self.default_video_path.is_file():
                    self.load_default(self.default_video_path, auto_start=True)
            return self.processor.get_current_analytics()
