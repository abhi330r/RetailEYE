import sys
from pathlib import Path

# Ensure backend directory is in sys.path
backend_dir = str(Path(__file__).resolve().parent.parent)
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

import sqlite3
from datetime import datetime, timedelta
from app.database import DB_PATH, init_db

def seed_database():
    init_db()
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    # Clear existing data for fresh seed
    cursor.execute("DELETE FROM stores;")
    cursor.execute("DELETE FROM cameras;")
    cursor.execute("DELETE FROM footfall_events;")
    cursor.execute("DELETE FROM zone_metrics;")
    cursor.execute("DELETE FROM inventory_status;")
    cursor.execute("DELETE FROM queue_metrics;")
    cursor.execute("DELETE FROM alerts;")
    cursor.execute("DELETE FROM settings;")

    # 1. Store
    cursor.execute("""
    INSERT INTO stores (id, name, location, total_cameras, status, open_hours)
    VALUES ('store_01', 'Main Store - Downtown Supercenter', 'Downtown Block 4, Sector 7', 3, 'Online', '08:00 AM - 10:00 PM');
    """)

    # 2. Cameras
    cameras = [
        ('cam_01', 'store_01', 'Camera 1 — Entrance', 'Entrance & Foyer', '1920x1080', 30, 'Active', 'rtsp://edge-local:8554/cam1_entrance', 1),
        ('cam_02', 'store_01', 'Camera 2 — Aisle', 'Aisle 1 & Fresh Produce', '1920x1080', 30, 'Active', 'rtsp://edge-local:8554/cam2_aisle1', 1),
        ('cam_03', 'store_01', 'Camera 3 — Checkout', 'Checkout Counters 1-4', '1920x1080', 30, 'Active', 'rtsp://edge-local:8554/cam3_checkout', 1),
    ]
    cursor.executemany("""
    INSERT INTO cameras (id, store_id, name, zone, resolution, fps, status, stream_url, rtsp_ready)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);
    """, cameras)

    # 3. Footfall Events (Hourly comparison: Today vs Yesterday)
    # 8 AM to 9 PM
    today_pattern = [
        (8, 24, 6, 18),
        (9, 45, 20, 43),
        (10, 88, 48, 83),
        (11, 142, 95, 130),
        (12, 195, 150, 175),
        (13, 168, 162, 181),
        (14, 122, 130, 173),
        (15, 140, 125, 188),
        (16, 185, 145, 228),
        (17, 245, 190, 283),
        (18, 290, 230, 343),
        (19, 260, 240, 363),
        (20, 180, 210, 333),
        (21, 95, 160, 268)
    ]
    now = datetime.now()
    today_str = now.strftime('%Y-%m-%d')
    for hour, entered, exited, occ in today_pattern:
        cursor.execute("""
        INSERT INTO footfall_events (store_id, camera_id, zone, timestamp, hour, people_entered, people_exited, occupancy)
        VALUES ('store_01', 'cam_01', 'Entrance', ?, ?, ?, ?, ?);
        """, (f"{today_str} {hour:02d}:00:00", hour, entered, exited, occ))

    # 4. Zone Metrics
    zones = [
        ('Entrance & Foyer', 482, 2.1, 'Normal', 0.65),
        ('Aisle 1 — Groceries & Snacks', 394, 16.4, 'High', 0.88),
        ('Aisle 2 — Beverages & Dairy', 341, 11.2, 'Moderate', 0.72),
        ('Aisle 3 — Household & Cleaning', 215, 8.5, 'Normal', 0.45),
        ('Checkout & Billing Zone', 265, 4.3, 'Moderate', 0.68)
    ]
    for z_name, ff, dwell, occ_level, intensity in zones:
        cursor.execute("""
        INSERT INTO zone_metrics (store_id, zone, timestamp, footfall, avg_dwell_time_mins, occupancy_level, traffic_intensity)
        VALUES ('store_01', ?, ?, ?, ?, ?, ?);
        """, (z_name, f"{today_str} 16:00:00", ff, dwell, occ_level, intensity))

    # 5. Inventory Status (Camera-based visible shelf monitoring)
    inventory_items = [
        ('inv_01', 'store_01', 'cam_02', 'Crispy Oat Crunch Cereal 400g', 'Breakfast & Grains', 'Aisle 1', 'Shelf Tier 1 (Top)', 'normal', 14, 16, 'Just now', 0),
        ('inv_02', 'store_01', 'cam_02', 'Organic Farm Whole Milk 1L', 'Dairy & Refrigerated', 'Aisle 2', 'Shelf Tier 2 (Eye-Level)', 'low_stock', 2, 12, '4 mins ago', 0),
        ('inv_03', 'store_01', 'cam_02', 'Cold Pressed Extra Virgin Olive Oil 500ml', 'Oils & Condiments', 'Aisle 1', 'Shelf Tier 3 (Middle)', 'out_of_stock', 0, 8, '8 mins ago', 0),
        ('inv_04', 'store_01', 'cam_02', 'Italian Fusilli Durum Pasta 500g', 'Grains & Pasta', 'Aisle 1', 'Shelf Tier 2 (Eye-Level)', 'normal', 11, 12, '12 mins ago', 0),
        ('inv_05', 'store_01', 'cam_02', 'Sparkling Mineral Water 750ml', 'Beverages', 'Aisle 2', 'Shelf Tier 1 (Top)', 'normal', 18, 20, '15 mins ago', 0),
        ('inv_06', 'store_01', 'cam_02', 'Organic Roasted Almond Butter 250g', 'Spreads', 'Aisle 1', 'Shelf Tier 3 (Middle)', 'low_stock', 1, 8, '18 mins ago', 0),
        ('inv_07', 'store_01', 'cam_02', 'Premium Arabica Coffee Beans 250g', 'Hot Beverages', 'Aisle 2', 'Shelf Tier 2 (Eye-Level)', 'normal', 9, 10, '22 mins ago', 0),
        ('inv_08', 'store_01', 'cam_02', 'Pure Honey Clover Blend 500g', 'Spreads & Sweeteners', 'Aisle 1', 'Shelf Tier 1 (Top)', 'normal', 7, 8, '25 mins ago', 0),
        ('inv_09', 'store_01', 'cam_02', 'Dark Chocolate 85% Cocoa Bar', 'Confectionery', 'Checkout', 'Front Display Tier 1', 'low_stock', 3, 20, '30 mins ago', 0),
    ]
    cursor.executemany("""
    INSERT INTO inventory_status (id, store_id, camera_id, product_name, category, zone, shelf, status, detected_count, expected_count, last_updated, alert_acknowledged)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
    """, inventory_items)

    # 6. Queue Metrics
    queue_data = [
        ('Counter 1 (Express Checkout)', 1, 95, 'normal', 1),
        ('Counter 2 (Standard Lane)', 3, 210, 'moderate', 1),
        ('Counter 3 (Card / Digital Pay)', 1, 75, 'normal', 1),
        ('Counter 4 (Customer Service)', 0, 0, 'normal', 0)
    ]
    for c_name, q_len, wait_sec, q_stat, is_act in queue_data:
        cursor.execute("""
        INSERT INTO queue_metrics (store_id, counter_name, timestamp, queue_length, avg_wait_time_sec, status, active)
        VALUES ('store_01', ?, ?, ?, ?, ?, ?);
        """, (c_name, f"{today_str} 16:30:00", q_len, wait_sec, q_stat, is_act))

    # 7. Alerts
    alerts_list = [
        ('alt_01', 'store_01', 'inventory', 'Out of Stock Detected', 'Cold Pressed Olive Oil 500ml is completely empty on Shelf Tier 3.', 'Aisle 1 - Shelf B3', f"{today_str} 16:22:10", 'critical', 'active', 'cam_02'),
        ('alt_02', 'store_01', 'queue', 'Queue Threshold Exceeded', 'Counter 2 queue reached 4 persons (avg wait time 3.5 min). Consider opening Counter 4.', 'Checkout Counter 2', f"{today_str} 16:15:45", 'warning', 'active', 'cam_03'),
        ('alt_03', 'store_01', 'inventory', 'Low Stock Warning', 'Whole Milk 1L only has 2 units remaining on shelf.', 'Aisle 2 - Dairy Rack', f"{today_str} 16:02:30", 'warning', 'active', 'cam_02'),
        ('alt_04', 'store_01', 'occupancy', 'High Store Occupancy Surge', 'Store occupancy crossed 35 people (current: 38). Optimal capacity threshold is 45.', 'Main Entrance', f"{today_str} 15:45:12", 'info', 'active', 'cam_01'),
        ('alt_05', 'store_01', 'inventory', 'Low Stock Warning', 'Almond Butter 250g down to 1 unit.', 'Aisle 1 - Spreads Shelf', f"{today_str} 15:10:05", 'warning', 'active', 'cam_02'),
        ('alt_06', 'store_01', 'queue', 'Queue Cleared Successfully', 'Counter 1 rush resolved. Wait time normalized to 1.5 min.', 'Checkout Counter 1', f"{today_str} 14:30:00", 'info', 'resolved', 'cam_03'),
        ('alt_07', 'store_01', 'system', 'Edge AI Camera FPS Stable', 'Local edge inference running smoothly at 29.8 FPS with zero dropped frames.', 'System Engine', f"{today_str} 14:00:00", 'info', 'resolved', 'cam_01'),
        ('alt_08', 'store_01', 'inventory', 'Restock Completed', 'Crispy Oat Crunch Cereal restocked from backroom.', 'Aisle 1 - Shelf Tier 1', f"{today_str} 13:15:00", 'info', 'resolved', 'cam_02')
    ]
    cursor.executemany("""
    INSERT INTO alerts (id, store_id, category, alert_type, description, location, timestamp, severity, status, camera_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
    """, alerts_list)

    # 8. Settings
    settings_data = [
        ('max_queue_threshold', '4'),
        ('max_wait_time_mins', '3'),
        ('low_stock_percentage', '20'),
        ('max_store_occupancy', '50'),
        ('edge_inference_device', 'Local CPU / NPU (DirectML & ONNX)'),
        ('ai_model_name', 'YOLOv8n-Retail (3.2M params, FP16)'),
        ('tracking_algorithm', 'ByteTrack (Kalman Filter + Hungarian Algorithm)'),
        ('cctv_storage_mode', 'Local Edge CCTV / NVR (No Cloud Upload)'),
        ('database_type', 'SQLite Embedded Local Database (retaileye.db)'),
        ('data_retention_days', '30')
    ]
    cursor.executemany("""
    INSERT INTO settings (key, value)
    VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value=excluded.value;
    """, settings_data)

    conn.commit()
    conn.close()
    print("Seed data inserted successfully into retaileye.db.")

if __name__ == "__main__":
    seed_database()
