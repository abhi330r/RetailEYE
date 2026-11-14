import io
import sys
import tempfile
import time
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

import cv2
import numpy as np
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app import database, main
from app.video_processor import VideoProcessor
from app.video_session import VideoSessionService


def wait_until(predicate, timeout=5):
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        if predicate():
            return
        time.sleep(0.02)
    raise AssertionError("Timed out waiting for video lifecycle transition")


def make_video(path, frames=50, fps=20):
    writer = cv2.VideoWriter(str(path), cv2.VideoWriter_fourcc(*'MJPG'), fps, (96, 64))
    if not writer.isOpened():
        raise RuntimeError('OpenCV MJPG writer is unavailable')
    for index in range(frames):
        frame = np.full((64, 96, 3), index % 200, dtype=np.uint8)
        cv2.rectangle(frame, (20, 10), (40, 55), (0, 255, 0), -1)
        writer.write(frame)
    writer.release()


class FakeTensor:
    def __init__(self, value): self.value = value
    def cpu(self): return self
    def int(self): return self
    def tolist(self): return self.value


class FakeModel:
    def __init__(self): self.calls = 0
    def track(self, **kwargs):
        self.calls += 1
        boxes = SimpleNamespace(xyxy=FakeTensor([[20, 10, 40, 55]]), conf=FakeTensor([.95]), id=FakeTensor([7]))
        return [SimpleNamespace(boxes=boxes)]


class VideoUploadTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.video = self.root / 'sample.avi'
        make_video(self.video)
        self.processor = VideoProcessor()
        self.service = VideoSessionService(self.processor, self.root / 'uploads', 2*1024*1024)
        self.fake_model = FakeModel()
        self.loads = 0

        def load(frame):
            if self.processor.model is None:
                self.loads += 1
                self.processor.model = self.fake_model
                self.processor.model_ready = True
        patches = [patch.object(main, 'video_processor', self.processor), patch.object(main, 'video_sessions', self.service),
                   patch.object(database, 'DB_PATH', self.root / 'test.db'), patch.object(main, 'DB_PATH', self.root / 'test.db'),
                   patch.object(self.processor, '_load_model', load)]
        for item in patches:
            item.start(); self.addCleanup(item.stop)
        self.client = TestClient(main.app)
        self.client.__enter__()
        self.addCleanup(self.client.__exit__, None, None, None)

    def upload(self, filename='cctv.avi'):
        return self.client.post('/api/video/upload', files={'file': (filename, self.video.read_bytes(), 'video/x-msvideo')})

    def status(self): return self.client.get('/api/video/status').json()

    def start(self):
        result = self.upload()
        self.assertEqual(result.status_code, 200, result.text)
        video_id = result.json()['video_id']
        response = self.client.post('/api/video/start', json={'video_id': video_id})
        self.assertEqual(response.status_code, 200, response.text)
        wait_until(lambda: self.status()['processed_frames'] >= 2)
        return response.json()['session_id']

    def test_upload_does_not_start_and_uses_safe_unique_path(self):
        result = self.upload('../../outside.avi')
        self.assertEqual(result.status_code, 200, result.text)
        data = result.json()
        self.assertEqual(data['filename'], 'outside.avi')
        self.assertEqual(data['file_size'], self.video.stat().st_size)
        self.assertEqual(data['status'], 'ready')
        self.assertFalse(self.processor.is_running)
        self.assertEqual(self.loads, 0)
        self.assertTrue(self.processor.video_path.is_relative_to(self.root / 'uploads'))
        self.assertNotEqual(self.processor.video_path.name, 'outside.avi')
        self.assertEqual(self.client.post('/api/video/start', json={'video_id': '../bad'}).status_code, 422)

    def test_invalid_uploads_are_rejected_and_cleaned(self):
        for name, content, code in [('bad.exe', b'abc', 415), ('empty.mp4', b'', 400), ('bad.mov', b'not a video', 422)]:
            response = self.client.post('/api/video/upload', files={'file': (name, content)})
            self.assertEqual(response.status_code, code, response.text)
        self.assertEqual(list((self.root / 'uploads').glob('*')), [])
        self.service.max_bytes = 3
        response = self.upload()
        self.assertEqual(response.status_code, 413)
        self.assertEqual(list((self.root / 'uploads').glob('*')), [])

    def test_request_size_limit_applies_before_multipart_parsing(self):
        self.service.max_bytes = 4
        response = self.client.post('/api/video/upload', content=b'not multipart', headers={'Content-Length': '999999'})
        self.assertEqual(response.status_code, 413)
        self.assertFalse((self.root / 'uploads').exists())

    def test_expired_cleanup_keeps_selected_video(self):
        import os
        self.upload()
        selected = self.processor.video_path
        orphan = self.root / 'uploads' / ('a' * 32 + '.mp4')
        orphan.write_bytes(b'abandoned')
        unrelated = self.root / 'uploads' / 'notes.txt'
        unrelated.write_text('keep')
        old = time.time() - 2 * 86400
        for path in (selected, orphan, unrelated): os.utime(path, (old, old))
        self.service.cleanup_expired()
        self.assertTrue(selected.exists())
        self.assertTrue(unrelated.exists())
        self.assertFalse(orphan.exists())
    def test_replace_ready_file_and_reset_cleanup(self):
        first = self.upload().json()
        old = self.processor.video_path
        second = self.upload('second.avi').json()
        self.assertNotEqual(first['video_id'], second['video_id'])
        self.assertFalse(old.exists())
        self.assertEqual(self.client.post('/api/video/start', json={'video_id': first['video_id']}).status_code, 404)
        self.assertEqual(self.client.post('/api/video/reset', json={}).status_code, 200)
        self.assertEqual(self.status()['status'], 'empty')
        self.assertEqual(list((self.root / 'uploads').iterdir()), [])

    def test_pause_resume_stop_and_restart_reuse_one_model(self):
        session = self.start()
        payload = {'session_id': session}
        self.assertEqual(self.client.post('/api/video/start', json={'video_id': self.status()['video_id']}).status_code, 409)
        self.assertEqual(self.upload().status_code, 409)
        self.assertEqual(self.client.post('/api/video/pause', json=payload).status_code, 200)
        paused = self.status()
        time.sleep(.15)
        again = self.status()
        self.assertEqual(again['frame_number'], paused['frame_number'])
        self.assertEqual(again['processed_frames'], paused['processed_frames'])
        self.assertEqual(again['active_tracking_ids'], [7])
        self.assertEqual(again['processing_fps'], 0)
        self.assertEqual(self.client.post('/api/video/resume', json=payload).status_code, 200)
        wait_until(lambda: self.status()['frame_number'] > paused['frame_number'])
        self.assertEqual(self.status()['session_id'], session)
        self.assertEqual(self.status()['active_tracking_ids'], [7])
        self.assertEqual(self.client.post('/api/video/stop', json=payload).status_code, 200)
        self.assertFalse(self.processor.thread.is_alive())
        self.assertEqual(self.status()['status'], 'stopped')
        video_id = self.status()['video_id']
        self.assertEqual(self.client.post('/api/video/start', json={'video_id': video_id}).status_code, 200)
        wait_until(lambda: self.status()['processed_frames'] >= 2)
        self.assertEqual(self.loads, 1)
        self.assertNotEqual(self.status()['session_id'], session)
        self.assertEqual(self.client.post('/api/video/stop', json=payload).status_code, 409)
        self.client.post('/api/video/stop', json={})
        self.assertEqual(self.upload('next.avi').status_code, 200)

    def test_completed_video_releases_worker_and_preserves_last_frame(self):
        self.processor.loop_video = False
        make_video(self.video, frames=4, fps=20)
        session = self.start()
        wait_until(lambda: self.status()['status'] == 'completed')
        self.processor.thread.join(timeout=2)
        self.assertFalse(self.processor.thread.is_alive())
        snapshot = self.status()
        self.assertEqual(snapshot['progress_percent'], 100)
        self.assertEqual(snapshot['current_customers'], 1)
        self.assertEqual(snapshot['active_tracking_ids'], [7])
        response = self.client.get('/api/video/stream', params={'session': session})
        self.assertEqual(response.status_code, 200)
        self.assertIn(b'Content-Type: image/jpeg', response.content)
        self.assertIn(b'\xff\xd8', response.content)

    def test_default_video_loops_until_explicit_stop(self):
        make_video(self.video, frames=4, fps=20)
        session = self.start()
        wait_until(lambda: self.status()['loop_count'] >= 2)
        snapshot = self.status()
        self.assertEqual(snapshot['status'], 'processing')
        self.assertEqual(snapshot['session_id'], session)
        self.assertTrue(self.processor.thread.is_alive())
        self.assertTrue(snapshot['looping'])
        self.assertEqual(self.loads, 1)
        payload = {'session_id': session}
        self.assertEqual(self.client.post('/api/video/pause', json=payload).status_code, 200)
        paused = self.status()
        time.sleep(.25)
        self.assertEqual(self.status()['loop_count'], paused['loop_count'])
        self.assertEqual(self.status()['frame_number'], paused['frame_number'])
        self.assertEqual(self.client.post('/api/video/resume', json=payload).status_code, 200)
        wait_until(lambda: self.status()['loop_count'] > paused['loop_count'])
        self.assertEqual(self.client.post('/api/video/stop', json=payload).status_code, 200)
        self.assertFalse(self.processor.thread.is_alive())
        self.assertEqual(self.status()['status'], 'stopped')

    def test_no_demo_analytics_or_implicit_start(self):
        self.assertEqual(self.status()['status'], 'empty')
        self.assertIsNone(self.processor.thread)
        self.assertEqual(self.client.get('/api/dashboard/overview').json()['footfall_trend'], [])
        self.assertEqual(self.client.get('/api/inventory').json()['items'], [])
        self.assertEqual(self.client.get('/api/queue').json()['counters'], [])


if __name__ == '__main__': unittest.main()
