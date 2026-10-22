import sqlite3
import os
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent.parent / "retaileye.db"

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
    finally:
        conn.close()

def init_db():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    # Stores
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS stores (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        location TEXT NOT NULL,
        total_cameras INTEGER DEFAULT 3,
        status TEXT DEFAULT 'Online',
        open_hours TEXT DEFAULT '08:00 AM - 10:00 PM'
    );
    """)

    # Cameras
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS cameras (
        id TEXT PRIMARY KEY,
        store_id TEXT NOT NULL,
        name TEXT NOT NULL,
        zone TEXT NOT NULL,
        resolution TEXT DEFAULT '1080p',
        fps INTEGER DEFAULT 30,
        status TEXT DEFAULT 'Active',
        stream_url TEXT,
        rtsp_ready INTEGER DEFAULT 1
    );
    """)

    # Footfall Events (Aggregated / hourly / interval)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS footfall_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        store_id TEXT NOT NULL,
        camera_id TEXT,
        zone TEXT NOT NULL,
        timestamp TEXT NOT NULL,
        hour INTEGER NOT NULL,
        people_entered INTEGER DEFAULT 0,
        people_exited INTEGER DEFAULT 0,
        occupancy INTEGER DEFAULT 0
    );
    """)

    # Zone Metrics
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS zone_metrics (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        store_id TEXT NOT NULL,
        zone TEXT NOT NULL,
        timestamp TEXT NOT NULL,
        footfall INTEGER DEFAULT 0,
        avg_dwell_time_mins REAL DEFAULT 0.0,
        occupancy_level TEXT DEFAULT 'Normal',
        traffic_intensity REAL DEFAULT 0.5
    );
    """)

    # Inventory Status (Visual shelf monitoring)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS inventory_status (
        id TEXT PRIMARY KEY,
        store_id TEXT NOT NULL,
        camera_id TEXT,
        product_name TEXT NOT NULL,
        category TEXT NOT NULL,
        zone TEXT NOT NULL,
        shelf TEXT NOT NULL,
        status TEXT NOT NULL, -- 'normal', 'low_stock', 'out_of_stock'
        detected_count INTEGER NOT NULL,
        expected_count INTEGER NOT NULL,
        last_updated TEXT NOT NULL,
        alert_acknowledged INTEGER DEFAULT 0
    );
    """)

    # Queue Metrics
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS queue_metrics (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        store_id TEXT NOT NULL,
        counter_name TEXT NOT NULL,
        timestamp TEXT NOT NULL,
        queue_length INTEGER NOT NULL,
        avg_wait_time_sec INTEGER NOT NULL,
        status TEXT NOT NULL, -- 'normal', 'moderate', 'high'
        active INTEGER DEFAULT 1
    );
    """)

    # Alerts
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS alerts (
        id TEXT PRIMARY KEY,
        store_id TEXT NOT NULL,
        category TEXT NOT NULL, -- 'inventory', 'queue', 'occupancy', 'system'
        alert_type TEXT NOT NULL,
        description TEXT NOT NULL,
        location TEXT NOT NULL,
        timestamp TEXT NOT NULL,
        severity TEXT NOT NULL, -- 'critical', 'warning', 'info'
        status TEXT NOT NULL, -- 'active', 'resolved'
        camera_id TEXT
    );
    """)

    # Settings
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
    );
    """)

    conn.commit()
    conn.close()

if __name__ == "__main__":
    init_db()
    print("Database schema created successfully.")
