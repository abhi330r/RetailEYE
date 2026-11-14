r"""Run: backend_venv\Scripts\python.exe -m unittest discover -s backend/tests -v"""
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fastapi import HTTPException
from pydantic import ValidationError
from app import database, main
from app.seed_data import seed_database
from app.video_processor import video_processor


class ApiRegressionTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        db = Path(self.temp.name) / "test.db"
        self.patches = [patch.object(database, "DB_PATH", db), patch.object(main, "DB_PATH", db)]
        # Seeder imported DB_PATH by value.
        self.patches.append(patch("app.seed_data.DB_PATH", db))
        for item in self.patches:
            item.start()
            self.addCleanup(item.stop)
        seed_database()

    def tearDown(self):
        for item in reversed(self.patches):
            item.stop()
        self.temp.cleanup()

    def test_dashboard_does_not_publish_seeded_measurements(self):
        result = main.get_dashboard_overview()
        self.assertEqual(result["footfall_trend"], [])
        self.assertEqual(result["zones"], [])
        self.assertEqual(result["queue_status"], {})

    def test_settings_persist_and_queue_uses_saved_threshold(self):
        main.update_settings(main.SettingsUpdateRequest(
            store_name="Test Shop", branch_id="TEST", store_hours="09:00 - 18:00", max_queue_threshold=7
        ))
        settings = main.get_settings()
        self.assertEqual(settings["store"]["name"], "Test Shop")
        self.assertEqual(settings["store"]["branch_id"], "TEST")
        self.assertEqual(settings["store"]["hours"], "09:00 - 18:00")
        self.assertEqual(main.get_system_status()["store"]["name"], "Test Shop")
        queue = main.get_queue_data()
        self.assertEqual(queue["threshold"], 7)
        self.assertTrue(all(row["threshold"] == 7 for row in queue["timeline"]))

    def test_invalid_settings_and_missing_records(self):
        for values in ({"max_queue_threshold": -1}, {"low_stock_percentage": 101}, {"store_name": ""}):
            with self.assertRaises(ValidationError):
                main.SettingsUpdateRequest(**values)
        for action in (main.resolve_alert, main.acknowledge_inventory_alert):
            with self.assertRaises(HTTPException) as error:
                action("missing-record")
            self.assertEqual(error.exception.status_code, 404)

    def test_alert_and_inventory_mutations_persist(self):
        alert = main.query_db("SELECT id FROM alerts LIMIT 1", one=True)["id"]
        item = main.query_db("SELECT id FROM inventory_status LIMIT 1", one=True)["id"]
        main.resolve_alert(alert)
        main.acknowledge_inventory_alert(item)
        self.assertEqual(main.query_db("SELECT status FROM alerts WHERE id = ?", (alert,), one=True)["status"], "resolved")
        self.assertEqual(main.query_db("SELECT alert_acknowledged FROM inventory_status WHERE id = ?", (item,), one=True)["alert_acknowledged"], 1)

    def test_no_upload_does_not_start_a_worker(self):
        with self.assertRaises(RuntimeError):
            video_processor.start()
        with self.assertRaises(HTTPException) as error:
            main.stream_video()
        self.assertEqual(error.exception.status_code, 409)


if __name__ == "__main__":
    unittest.main()
