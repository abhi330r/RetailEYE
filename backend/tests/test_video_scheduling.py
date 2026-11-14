"""Playback must keep advancing even when inference is slow."""
import sys
import threading
import time
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app import video_processor as module


class VideoSchedulingTests(unittest.TestCase):
    def setUp(self):
        self.processor = module.VideoProcessor()
        self.processor.stop_event.clear()
        self.processor.input_ready.clear()
        self.processor.latest_input = None
        self.processor.latest_jpeg = None
        self.processor.detections = None
        self.processor.is_running = True
        self.processor.video_status = "processing"
        self.processor.run_gate.set()
        self.addCleanup(self.processor.stop)

    def test_source_clock_skips_overdue_frames(self):
        advance = self.processor._source_advance
        self.assertEqual(advance(10.01, 10, 60, 2), 2)
        self.assertEqual(advance(10.12, 10, 60, 2), 7)

    def test_queued_inference_reads_newest_frame_when_cpu_becomes_available(self):
        busy = threading.Event()
        release = threading.Event()
        def occupy_cpu():
            busy.set()
            release.wait(3)
        first = module._inference_executor.submit(occupy_cpu)
        seen = []
        self.processor.model = SimpleNamespace(track=lambda **kwargs: seen.append(kwargs['source']) or [])
        self.processor.latest_input = (1, time.perf_counter(), 'old frame')
        self.assertTrue(busy.wait(2))
        pending = module._inference_executor.submit(self.processor._infer_latest, -1)
        try:
            self.processor.latest_input = (8, time.perf_counter(), 'latest frame')
        finally:
            release.set()
        first.result(timeout=3)
        self.assertEqual(pending.result(timeout=3)[0], 8)
        self.assertEqual(seen, ['latest frame'])

    def test_boxes_survive_shared_cpu_delay_but_expire_and_clear_on_empty_detection(self):
        boxes = [((20, 10, 40, 55), .95, 7)]
        self.processor.processing_fps = 2
        self.processor.detection_latency_ms = 650
        self.processor.detections = (1, 10, boxes)
        self.assertEqual(self.processor._visible_detections(10.9), boxes)
        self.assertEqual(self.processor._visible_detections(11.6), [])
        self.processor.detections = (2, 11.6, [])
        self.assertEqual(self.processor._visible_detections(11.7), [])

    def test_camera_id_allocator_survives_another_camera_reset(self):
        class Counter:
            _count = 0
        def track(**kwargs):
            Counter._count += 1
            return Counter._count
        def reset():
            Counter._count = 0
        first = module.VideoProcessor(camera_id='cam_01')
        second = module.VideoProcessor(camera_id='cam_02')
        for processor in (first, second):
            processor.model = SimpleNamespace(track=track, predictor=SimpleNamespace(trackers=[SimpleNamespace(reset=reset)]))
        with patch.dict(sys.modules, {'ultralytics.trackers.basetrack': SimpleNamespace(BaseTrack=Counter)}):
            self.assertEqual(first._track_frame(None), 1)
            self.assertEqual(second._track_frame(None), 1)
            self.assertEqual(first._track_frame(None), 2)
            second._reset_trackers()
            self.assertEqual(second._track_frame(None), 1)
            self.assertEqual(first._track_frame(None), 3)

    def test_stale_fps_and_people_are_not_reported_as_live(self):
        with patch.object(self.processor, "last_detection_at", time.perf_counter() - 5), \
             patch.object(self.processor, "last_frame_at", time.perf_counter() - 5), \
             patch.object(self.processor, "processing_fps", 12.0), \
             patch.object(self.processor, "stream_fps", 30.0), \
             patch.object(self.processor, "current_customers", 7):
            snapshot = self.processor.get_current_analytics()
        self.assertEqual(snapshot["processing_fps"], 0)
        self.assertEqual(snapshot["stream_fps"], 0)
        self.assertEqual(snapshot["current_customers"], 0)

    def test_fresh_snapshot_keeps_video_and_detection_rates_distinct(self):
        now = time.perf_counter()
        with patch.object(self.processor, "last_detection_at", now), \
             patch.object(self.processor, "last_frame_at", now), \
             patch.object(self.processor, "processing_fps", 17.0), \
             patch.object(self.processor, "stream_fps", 30.0):
            snapshot = self.processor.get_current_analytics()
        self.assertEqual(snapshot["processing_fps"], 17)
        self.assertEqual(snapshot["stream_fps"], 30)
        self.assertIsNotNone(snapshot["sampled_at"])

    def test_stream_waits_for_a_new_frame_and_stop_wakes_it(self):
        self.processor.latest_jpeg = b"first"
        self.processor.jpeg_sequence = 1
        stream = self.processor.generate_mjpeg_stream()
        self.assertIn(b"Content-Length: 5", next(stream))
        done = threading.Event()
        duplicate = []

        def read_next():
            try:
                duplicate.append(next(stream))
            except StopIteration:
                pass
            finally:
                done.set()

        reader = threading.Thread(target=read_next, daemon=True)
        reader.start()
        try:
            self.assertFalse(done.wait(0.08), "Repeated the old JPEG instead of waiting")
        finally:
            self.processor.stop()
            reader.join(timeout=2)
        self.assertTrue(done.is_set())
        self.assertEqual(duplicate, [])

    def test_playback_continues_while_detector_is_blocked(self):
        detector_started = threading.Event()
        release_detector = threading.Event()
        five_frames = threading.Event()
        frame = SimpleNamespace(shape=(180, 320, 3))
        count = 0

        def read():
            nonlocal count
            count += 1
            if count >= 5:
                five_frames.set()
            return True, frame

        def detect(**kwargs):
            detector_started.set()
            release_detector.wait(timeout=3)
            return []

        cv = SimpleNamespace(
            CAP_PROP_FPS=5, CAP_PROP_POS_FRAMES=1, IMWRITE_JPEG_QUALITY=1,
            imencode=lambda *args: (True, SimpleNamespace(tobytes=lambda: b"jpeg")),
        )
        cap = SimpleNamespace(get=lambda _: 30, read=read, grab=lambda: True)
        with patch.object(module, "cv2", cv, create=True), \
             patch.object(self.processor, "model", SimpleNamespace(track=detect)), \
             patch.object(self.processor, "_draw_annotations", return_value=frame):
            worker = threading.Thread(target=self.processor._processing_loop, args=(cap,), daemon=True)
            worker.start()
            try:
                self.assertTrue(detector_started.wait(timeout=2))
                self.assertTrue(five_frames.wait(timeout=2), "Playback blocked on inference")
                self.assertFalse(release_detector.is_set())
            finally:
                self.processor.stop_event.set()
                self.processor.input_ready.set()
                release_detector.set()
                worker.join(timeout=3)
            self.assertFalse(worker.is_alive())


if __name__ == "__main__":
    unittest.main()
