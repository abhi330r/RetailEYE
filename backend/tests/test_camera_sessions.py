import sys
import tempfile
import time
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app import database, main
from app.camera_sessions import CameraVideoSessions
from app.video_processor import VideoProcessor
from test_video_upload import FakeModel, make_video, wait_until


class CameraSessionsTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.video = self.root / 'clip.avi'
        make_video(self.video)
        self.loads = 0

        def factory(camera):
            processor = VideoProcessor(camera_id=camera)
            def load(frame):
                if processor.model is None:
                    self.loads += 1
                    processor.model = FakeModel()
                    processor.model_ready = True
            processor._load_model = load
            return processor

        self.default = factory('cam_02')
        self.manager = CameraVideoSessions(self.default, self.root / 'uploads', factory)
        for item in [patch.object(main, 'video_processor', self.default), patch.object(main, 'video_sessions', self.manager),
                     patch.object(main, 'DB_PATH', self.root / 'db.sqlite3'), patch.object(database, 'DB_PATH', self.root / 'db.sqlite3')]:
            item.start(); self.addCleanup(item.stop)
        self.client = TestClient(main.app)
        self.client.__enter__()
        self.addCleanup(self.client.__exit__, None, None, None)

    def upload(self, camera, name):
        response = self.client.post('/api/video/upload', params={'camera_id': camera}, files={'file': (name, self.video.read_bytes(), 'video/x-msvideo')})
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.json()['camera_id'], camera)
        return response.json()

    def status(self, camera):
        response = self.client.get('/api/video/status', params={'camera_id': camera})
        self.assertEqual(response.status_code, 200)
        return response.json()

    def test_each_camera_keeps_its_own_upload_and_reset(self):
        uploads = {camera: self.upload(camera, camera + '.avi') for camera in ('cam_01', 'cam_02', 'cam_03')}
        paths = {camera: self.manager.for_camera(camera).processor.video_path for camera in uploads}
        self.assertEqual(len(set(paths.values())), 3)
        for camera in uploads:
            self.assertEqual(self.status(camera)['video']['filename'], camera + '.avi')
            self.assertEqual(self.status(camera)['status'], 'ready')
        snapshots = self.client.get('/api/video/status?all_cameras=true').json()
        self.assertEqual(len(snapshots['cameras']), 3)
        self.assertIsNone(snapshots['active_camera_id'])
        response = self.client.post('/api/video/reset', json={'camera_id': 'cam_01'})
        self.assertEqual(response.status_code, 200)
        self.assertFalse(paths['cam_01'].exists())
        self.assertTrue(paths['cam_02'].exists())
        self.assertTrue(paths['cam_03'].exists())
        self.assertEqual(self.status('cam_03')['video_id'], uploads['cam_03']['video_id'])

    def test_controls_streams_and_model_are_scoped_to_the_camera(self):
        first = self.upload('cam_01', 'entrance.avi')
        third = self.upload('cam_03', 'checkout.avi')
        response = self.client.post('/api/video/start', json={'camera_id': 'cam_01', 'video_id': first['video_id']})
        self.assertEqual(response.status_code, 200, response.text)
        session = response.json()['session_id']
        wait_until(lambda: self.status('cam_01')['processed_frames'] >= 2)
        payload = {'camera_id': 'cam_01', 'session_id': session}
        self.assertEqual(self.client.post('/api/video/pause', json=payload).status_code, 200)
        frozen = self.status('cam_01')
        time.sleep(.1)
        self.assertEqual(self.status('cam_01')['frame_number'], frozen['frame_number'])
        self.assertEqual(self.client.get('/api/analytics/current?camera_id=cam_01').json()['active_tracking_ids'], [7])
        self.assertEqual(self.client.get('/api/analytics/current?camera_id=cam_02').json()['current_customers'], 0)
        self.assertEqual(self.client.post('/api/video/reset', json={'camera_id': 'cam_03', 'session_id': session}).status_code, 409)
        # Another camera can prepare a replacement without touching the paused one.
        make_video(self.video, frames=4)
        third = self.upload('cam_03', 'replacement.avi')
        self.assertEqual(self.status('cam_01')['status'], 'paused')
        self.assertEqual(self.status('cam_01')['video_id'], first['video_id'])
        self.assertEqual(self.client.post('/api/video/stop', json=payload).status_code, 200)
        self.manager.for_camera('cam_03').processor.loop_video = False
        self.assertEqual(self.client.post('/api/video/start', json={'camera_id': 'cam_03', 'video_id': third['video_id']}).status_code, 200)
        wait_until(lambda: self.status('cam_03')['status'] == 'completed')
        self.assertEqual(self.loads, 2)
        self.assertIsNot(self.manager.for_camera('cam_01').processor.model, self.manager.for_camera('cam_03').processor.model)
        final = self.status('cam_03')
        response = self.client.get('/api/video/stream', params={'camera_id': 'cam_03', 'session': final['session_id']})
        self.assertEqual(response.status_code, 200)
        self.assertIn(b'\xff\xd8', response.content)
        self.assertEqual(self.client.get('/api/video/stream', params={'camera_id': 'cam_03', 'session': session}).status_code, 409)
        self.assertEqual(self.status('cam_01')['status'], 'stopped')

    def test_camera_two_and_three_start_with_camera_one_paused(self):
        uploads = {camera: self.upload(camera, camera + '.avi') for camera in ('cam_01', 'cam_02', 'cam_03')}
        def start(camera):
            response = self.client.post('/api/video/start', json={'camera_id': camera, 'video_id': uploads[camera]['video_id']})
            self.assertEqual(response.status_code, 200, response.text)
            return response.json()
        first = start('cam_01')
        wait_until(lambda: self.status('cam_01')['processed_frames'] >= 2)
        self.assertEqual(self.client.post('/api/video/pause', json={'camera_id': 'cam_01', 'session_id': first['session_id']}).status_code, 200)
        frozen = self.status('cam_01')
        second = start('cam_02')
        third = start('cam_03')
        wait_until(lambda: all(self.status(camera)['processed_frames'] >= 3 for camera in ('cam_02', 'cam_03')))
        self.assertEqual(self.status('cam_01')['status'], 'paused')
        self.assertEqual(self.status('cam_01')['frame_number'], frozen['frame_number'])
        self.assertEqual(set(self.client.get('/api/video/status?all_cameras=true').json()['active_camera_ids']), set(uploads))
        self.assertEqual(self.loads, 3)
        self.assertEqual(len({id(service.processor.model) for service in self.manager.services.values()}), 3)
        # Pausing/resuming or resetting one camera must not block another one.
        payload = {'camera_id': 'cam_02', 'session_id': second['session_id']}
        self.assertEqual(self.client.post('/api/video/pause', json=payload).status_code, 200)
        before = self.status('cam_03')['processed_frames']
        wait_until(lambda: self.status('cam_03')['processed_frames'] > before)
        self.assertEqual(self.client.post('/api/video/resume', json=payload).status_code, 200)
        self.assertEqual(self.client.post('/api/video/reset', json={'camera_id': 'cam_01', 'session_id': first['session_id']}).status_code, 200)
        self.assertEqual(self.status('cam_02')['status'], 'processing')
        self.assertEqual(self.status('cam_03')['status'], 'processing')
        self.assertEqual(self.status('cam_03')['session_id'], third['session_id'])

    def test_replacing_and_resetting_camera_two_preserves_other_sources(self):
        uploads = {camera: self.upload(camera, camera + '.avi') for camera in ('cam_01', 'cam_02', 'cam_03')}
        replacement = self.upload('cam_02', 'replacement.avi')
        self.assertNotEqual(replacement['video_id'], uploads['cam_02']['video_id'])
        self.assertEqual(self.status('cam_02')['video']['filename'], 'replacement.avi')
        for camera in ('cam_01', 'cam_03'):
            self.assertEqual(self.status(camera)['video_id'], uploads[camera]['video_id'])
            self.assertEqual(self.status(camera)['video']['filename'], camera + '.avi')
        response = self.client.post('/api/video/reset', json={'camera_id': 'cam_02'})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.status('cam_02')['status'], 'empty')
        for camera in ('cam_01', 'cam_03'):
            self.assertEqual(self.status(camera)['video_id'], uploads[camera]['video_id'])
            self.assertEqual(self.status(camera)['status'], 'ready')

    def test_invalid_camera_and_cross_camera_video_id_are_rejected(self):
        self.assertEqual(self.client.get('/api/video/status?camera_id=cam_99').status_code, 422)
        first = self.upload('cam_01', 'first.avi')
        response = self.client.post('/api/video/start', json={'camera_id': 'cam_03', 'video_id': first['video_id']})
        self.assertEqual(response.status_code, 404)
        self.assertEqual(self.status('cam_01')['status'], 'ready')


if __name__ == '__main__': unittest.main()
