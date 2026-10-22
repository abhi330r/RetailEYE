import sys
from pathlib import Path

# Ensure backend directory is in sys.path
backend_dir = str(Path(__file__).resolve().parent.parent)
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

import sqlite3
from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from app.database import DB_PATH, get_db, init_db
from app.video_processor import video_processor

app = FastAPI(
    title="RetailEye API",
    description="AI-Powered Visual Retail Intelligence System Backend",
    version="1.0.0"
)

# Enable CORS for frontend dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def on_startup():
    """Ensure database tables exist and start the background video processing pipeline."""
    init_db()
    store = query_db("SELECT id FROM stores LIMIT 1", one=True)
    if not store:
        try:
            from app.seed_data import seed_database
            seed_database()
            print("Auto-seeded database on startup.")
        except Exception as e:
            print(f"Startup seed notice: {e}")
    # Start single video processing pipeline
    try:
        video_processor.start()
        print("VideoProcessor started background tracking thread.")
    except Exception as e:
        print(f"Failed to start VideoProcessor: {e}")

@app.on_event("shutdown")
def on_shutdown():
    """Cleanly stop video processor on server shutdown."""
    video_processor.stop()

def query_db(query: str, args: tuple = (), one: bool = False):
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cur = conn.cursor()
    cur.execute(query, args)
    r = cur.fetchall()
    conn.close()
    return (dict(r[0]) if r else None) if one else [dict(x) for x in r]

def execute_db(query: str, args: tuple = ()):
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    cur.execute(query, args)
    conn.commit()
    conn.close()

# ----------------- Root / Welcome -----------------
@app.get("/")
def get_root():
    """Return backend status."""
    analytics = video_processor.get_current_analytics()
    return {
        "system": "RetailEye — AI-Powered Visual Retail Intelligence System",
        "status": "Online",
        "video_status": analytics["video_status"],
        "documentation": "/docs",
        "video_stream": "/video",
        "analytics_current": "/api/analytics/current",
        "endpoints": [
            "/video",
            "/api/analytics/current",
            "/api/status",
            "/api/dashboard/overview",
            "/api/cameras",
            "/api/analytics",
            "/api/inventory",
            "/api/queue",
            "/api/alerts",
            "/api/reports",
            "/api/settings"
        ]
    }

# ----------------- Video Processing & Streaming -----------------
@app.get("/video")
def stream_video():
    """Stream real-time processed video frames with bounding boxes and tracking IDs using MJPEG."""
    return StreamingResponse(
        video_processor.generate_mjpeg_stream(),
        media_type="multipart/x-mixed-replace; boundary=frame"
    )

@app.get("/api/analytics/current")
def get_current_analytics():
    """Return real-time analytics JSON from YOLO + BoT-SORT video pipeline."""
    return video_processor.get_current_analytics()

# ----------------- Root / Status -----------------
@app.get("/api/status")
def get_system_status():
    store = query_db("SELECT * FROM stores WHERE id = 'store_01'", one=True)
    cameras = query_db("SELECT * FROM cameras WHERE store_id = 'store_01'")
    active_alerts = query_db("SELECT COUNT(*) as count FROM alerts WHERE status = 'active'", one=True)
    live_analytics = video_processor.get_current_analytics()
    
    return {
        "status": "Online",
        "video_status": live_analytics["video_status"],
        "store": store or {"name": "Main Store - Downtown Supercenter", "status": "Online"},
        "cameras_count": len(cameras),
        "active_alerts_count": active_alerts["count"] if active_alerts else 0,
        "edge_engine": {
            "fps": live_analytics["processing_fps"],
            "latency_ms": round(1000.0 / max(live_analytics["processing_fps"], 1.0), 1),
            "model": "YOLO11n-Retail (FP32/CPU)",
            "tracker": "BoT-SORT Persistent",
            "db_mode": "Local SQLite (retaileye.db)"
        }
    }

# ----------------- Dashboard Overview -----------------
@app.get("/api/dashboard/overview")
def get_dashboard_overview():
    # Top KPIs
    live_analytics = video_processor.get_current_analytics()
    current_customers = live_analytics["current_customers"]
    footfall_today = query_db("SELECT SUM(people_entered) as total FROM footfall_events", one=True)
    total_ff = footfall_today["total"] if footfall_today and footfall_today["total"] else 1482
    
    avg_dwell = 14.2
    current_queue = query_db("SELECT SUM(queue_length) as total FROM queue_metrics WHERE active = 1", one=True)
    queue_len = current_queue["total"] if current_queue and current_queue["total"] is not None else 5
    
    low_stock = query_db("SELECT COUNT(*) as count FROM inventory_status WHERE status IN ('low_stock', 'out_of_stock')", one=True)
    low_stock_count = low_stock["count"] if low_stock else 4
    
    # Footfall Trend
    trend_rows = query_db("SELECT hour, people_entered, occupancy FROM footfall_events ORDER BY hour ASC")
    
    # Area-wise Footfall
    zones = query_db("SELECT zone, footfall, avg_dwell_time_mins, occupancy_level, traffic_intensity FROM zone_metrics ORDER BY footfall DESC")
    
    # Queue Status
    queue_counters = query_db("SELECT counter_name, queue_length, avg_wait_time_sec, status, active FROM queue_metrics")
    
    # Inventory Quick Summary
    inventory_summary = {
        "normal": query_db("SELECT COUNT(*) as c FROM inventory_status WHERE status = 'normal'", one=True)["c"],
        "low_stock": query_db("SELECT COUNT(*) as c FROM inventory_status WHERE status = 'low_stock'", one=True)["c"],
        "out_of_stock": query_db("SELECT COUNT(*) as c FROM inventory_status WHERE status = 'out_of_stock'", one=True)["c"],
    }
    
    # Recent Alerts
    recent_alerts = query_db("SELECT * FROM alerts ORDER BY timestamp DESC LIMIT 5")
    
    return {
        "kpis": {
            "current_customers": {
                "value": current_customers,
                "change": f"{live_analytics['active_tracks']} active tracks",
                "is_positive": True,
                "subtext": f"Real-time detected ({live_analytics['processing_fps']} FPS)"
            },
            "footfall_today": {
                "value": total_ff,
                "change": "+8.4% vs yesterday",
                "is_positive": True,
                "subtext": "Total customer entries recorded"
            },
            "avg_dwell_time": {
                "value": f"{avg_dwell}m",
                "change": "-1.2m vs store avg",
                "is_positive": False,
                "subtext": "Average shopping duration"
            },
            "queue_length": {
                "value": queue_len,
                "change": "2 active counters",
                "is_positive": True,
                "subtext": "Avg wait: 2.3 min per shopper"
            },
            "low_stock_items": {
                "value": low_stock_count,
                "change": "1 out of stock",
                "is_positive": False,
                "subtext": "Camera shelf visual alerts"
            }
        },
        "footfall_trend": trend_rows,
        "zones": zones,
        "queue_counters": queue_counters,
        "inventory_summary": inventory_summary,
        "recent_alerts": recent_alerts
    }

# ----------------- Cameras -----------------
@app.get("/api/cameras")
def get_cameras():
    cameras = query_db("SELECT * FROM cameras")
    
    # Enrich with live mockup stats
    enriched = []
    people_map = {"cam_01": 8, "cam_02": 14, "cam_03": 5}
    for cam in cameras:
        cam_dict = dict(cam)
        cam_dict["detected_people"] = people_map.get(cam["id"], 6)
        cam_dict["latency_ms"] = 18
        cam_dict["is_live"] = True
        enriched.append(cam_dict)
    return enriched

# ----------------- Shopper Analytics -----------------
@app.get("/api/analytics")
def get_analytics(timeframe: str = "today"):
    hourly = [
        {"hour": "08:00", "today": 24, "yesterday": 20, "dwell": 8.5},
        {"hour": "09:00", "today": 45, "yesterday": 38, "dwell": 10.2},
        {"hour": "10:00", "today": 88, "yesterday": 74, "dwell": 12.4},
        {"hour": "11:00", "today": 142, "yesterday": 120, "dwell": 15.6},
        {"hour": "12:00", "today": 195, "yesterday": 182, "dwell": 18.2},
        {"hour": "13:00", "today": 168, "yesterday": 160, "dwell": 16.5},
        {"hour": "14:00", "today": 122, "yesterday": 135, "dwell": 14.0},
        {"hour": "15:00", "today": 140, "yesterday": 130, "dwell": 13.8},
        {"hour": "16:00", "today": 185, "yesterday": 170, "dwell": 15.2},
        {"hour": "17:00", "today": 245, "yesterday": 215, "dwell": 17.8},
        {"hour": "18:00", "today": 290, "yesterday": 260, "dwell": 19.5},
        {"hour": "19:00", "today": 260, "yesterday": 240, "dwell": 18.0},
        {"hour": "20:00", "today": 180, "yesterday": 165, "dwell": 12.3},
        {"hour": "21:00", "today": 95, "yesterday": 85, "dwell": 9.1}
    ]
    
    zone_data = [
        {"zone": "Entrance & Foyer", "footfall": 482, "avg_dwell": 2.1, "traffic_share": 32, "traffic_level": "High"},
        {"zone": "Aisle 1 — Groceries", "footfall": 394, "avg_dwell": 16.4, "traffic_share": 26, "traffic_level": "Very High"},
        {"zone": "Aisle 2 — Beverages", "footfall": 341, "avg_dwell": 11.2, "traffic_share": 23, "traffic_level": "High"},
        {"zone": "Aisle 3 — Household", "footfall": 215, "avg_dwell": 8.5, "traffic_share": 14, "traffic_level": "Moderate"},
        {"zone": "Checkout & Billing", "footfall": 265, "avg_dwell": 4.3, "traffic_share": 18, "traffic_level": "High"}
    ]
    
    heatmap_zones = [
        {"id": "zone_ent", "name": "Main Entrance", "x": 10, "y": 70, "width": 25, "height": 25, "intensity": 0.85, "label": "Entrance"},
        {"id": "zone_a1", "name": "Aisle 1 (Produce & Groceries)", "x": 10, "y": 15, "width": 35, "height": 45, "intensity": 0.95, "label": "Aisle 1 - Groceries"},
        {"id": "zone_a2", "name": "Aisle 2 (Dairy & Beverages)", "x": 55, "y": 15, "width": 38, "height": 30, "intensity": 0.72, "label": "Aisle 2 - Dairy"},
        {"id": "zone_a3", "name": "Aisle 3 (Household & Essentials)", "x": 55, "y": 50, "width": 38, "height": 22, "intensity": 0.42, "label": "Aisle 3 - Essentials"},
        {"id": "zone_chk", "name": "Checkout Counters", "x": 45, "y": 78, "width": 48, "height": 18, "intensity": 0.78, "label": "Checkout Lanes"}
    ]

    return {
        "kpis": {
            "total_footfall": 1482,
            "current_occupancy": 38,
            "avg_dwell_time": "14.2 mins",
            "peak_zone": "Aisle 1 (Groceries)"
        },
        "hourly_footfall": hourly,
        "zone_distribution": zone_data,
        "heatmap": heatmap_zones
    }

# ----------------- Inventory -----------------
@app.get("/api/inventory")
def get_inventory():
    items = query_db("SELECT * FROM inventory_status ORDER BY CASE status WHEN 'out_of_stock' THEN 1 WHEN 'low_stock' THEN 2 ELSE 3 END, id ASC")
    
    total = len(items)
    low_stock = sum(1 for i in items if i["status"] == "low_stock")
    out_of_stock = sum(1 for i in items if i["status"] == "out_of_stock")
    normal = sum(1 for i in items if i["status"] == "normal")
    availability = round(((normal + low_stock * 0.5) / total * 100), 1) if total > 0 else 100.0
    
    return {
        "kpis": {
            "total_monitored": total,
            "low_stock": low_stock,
            "out_of_stock": out_of_stock,
            "shelf_availability": f"{availability}%"
        },
        "items": items,
        "monitored_shelves": [
            {
                "id": "shelf_a",
                "name": "Shelf Rack A — Aisle 1 (Grains & Condiments)",
                "camera": "Camera 2 — Aisle",
                "tiers": [
                    {"tier": "Tier 1 (Top)", "product": "Crispy Oat Crunch Cereal 400g", "status": "normal", "count": 14, "capacity": 16, "box_color": "#10b981"},
                    {"tier": "Tier 2 (Eye-Level)", "product": "Italian Fusilli Pasta 500g", "status": "normal", "count": 11, "capacity": 12, "box_color": "#10b981"},
                    {"tier": "Tier 3 (Middle)", "product": "Cold Pressed Olive Oil 500ml", "status": "out_of_stock", "count": 0, "capacity": 8, "box_color": "#ef4444"}
                ]
            },
            {
                "id": "shelf_b",
                "name": "Shelf Rack B — Aisle 2 (Dairy & Spreads)",
                "camera": "Camera 2 — Aisle",
                "tiers": [
                    {"tier": "Tier 1 (Top)", "product": "Sparkling Mineral Water 750ml", "status": "normal", "count": 18, "capacity": 20, "box_color": "#10b981"},
                    {"tier": "Tier 2 (Eye-Level)", "product": "Organic Farm Whole Milk 1L", "status": "low_stock", "count": 2, "capacity": 12, "box_color": "#f59e0b"},
                    {"tier": "Tier 3 (Middle)", "product": "Organic Roasted Almond Butter 250g", "status": "low_stock", "count": 1, "capacity": 8, "box_color": "#f59e0b"}
                ]
            }
        ]
    }

class AcknowledgeRequest(BaseModel):
    acknowledged: bool = True

@app.post("/api/inventory/{item_id}/acknowledge")
def acknowledge_inventory_alert(item_id: str):
    execute_db("UPDATE inventory_status SET alert_acknowledged = 1 WHERE id = ?", (item_id,))
    return {"success": True, "message": f"Alert for item {item_id} acknowledged."}

# ----------------- Queue Analysis -----------------
@app.get("/api/queue")
def get_queue_data():
    counters = query_db("SELECT * FROM queue_metrics")
    
    total_in_queue = sum(c["queue_length"] for c in counters if c["active"] == 1)
    active_counters = sum(1 for c in counters if c["active"] == 1)
    
    longest_queue = max(counters, key=lambda c: c["queue_length"]) if counters else None
    avg_wait = round(sum(c["avg_wait_time_sec"] for c in counters if c["active"] == 1) / max(active_counters, 1) / 60, 1)
    
    timeline = [
        {"time": "12:00", "counter_1": 1, "counter_2": 2, "counter_3": 1, "threshold": 4},
        {"time": "13:00", "counter_1": 2, "counter_2": 3, "counter_3": 1, "threshold": 4},
        {"time": "14:00", "counter_1": 1, "counter_2": 1, "counter_3": 0, "threshold": 4},
        {"time": "15:00", "counter_1": 2, "counter_2": 2, "counter_3": 1, "threshold": 4},
        {"time": "16:00", "counter_1": 1, "counter_2": 4, "counter_3": 2, "threshold": 4},
        {"time": "16:30", "counter_1": 1, "counter_2": 3, "counter_3": 1, "threshold": 4},
    ]
    
    longest_counter_name = "None"
    if longest_queue and longest_queue.get("counter_name"):
        c_parts = longest_queue["counter_name"].split(" ")
        longest_counter_name = f"{c_parts[0]} {c_parts[1]}" if len(c_parts) > 1 else c_parts[0]

    return {
        "kpis": {
            "total_in_queue": total_in_queue,
            "avg_wait_time": f"{avg_wait} min",
            "longest_queue": f"{longest_queue['queue_length']} people ({longest_counter_name})" if longest_queue else "0 people",
            "active_counters": f"{active_counters} of {len(counters)}"
        },
        "counters": counters,
        "timeline": timeline,
        "threshold": 4,
        "recommendation": "Recommendation: Counter 2 queue is at 3 persons. If queue reaches 4 for > 2 mins, activate Counter 4 to maintain < 2.5 min wait times."
    }

# ----------------- Alerts -----------------
@app.get("/api/alerts")
def get_alerts(category: Optional[str] = None, severity: Optional[str] = None, status: Optional[str] = None, search: Optional[str] = None):
    query = "SELECT * FROM alerts WHERE 1=1"
    params = []
    
    if category and category != "all":
        query += " AND category = ?"
        params.append(category)
    if severity and severity != "all":
        query += " AND severity = ?"
        params.append(severity)
    if status and status != "all":
        query += " AND status = ?"
        params.append(status)
    if search:
        query += " AND (description LIKE ? OR location LIKE ? OR alert_type LIKE ?)"
        s = f"%{search}%"
        params.extend([s, s, s])
        
    query += " ORDER BY CASE status WHEN 'active' THEN 1 ELSE 2 END, timestamp DESC"
    alerts = query_db(query, tuple(params))
    
    counts = {
        "all": len(query_db("SELECT id FROM alerts")),
        "active": len(query_db("SELECT id FROM alerts WHERE status = 'active'")),
        "inventory": len(query_db("SELECT id FROM alerts WHERE category = 'inventory'")),
        "queue": len(query_db("SELECT id FROM alerts WHERE category = 'queue'")),
        "occupancy": len(query_db("SELECT id FROM alerts WHERE category = 'occupancy'")),
        "system": len(query_db("SELECT id FROM alerts WHERE category = 'system'")),
    }
    
    return {
        "counts": counts,
        "alerts": alerts
    }

@app.post("/api/alerts/{alert_id}/resolve")
def resolve_alert(alert_id: str):
    execute_db("UPDATE alerts SET status = 'resolved' WHERE id = ?", (alert_id,))
    return {"success": True, "message": f"Alert {alert_id} marked as resolved."}

# ----------------- Reports -----------------
@app.get("/api/reports")
def get_reports(time_range: str = "today"):
    summary = {
        "range": time_range,
        "total_footfall": 1482 if time_range == "today" else (9840 if time_range == "7d" else 42150),
        "avg_dwell_time": "14.2 min",
        "peak_hour": "18:00 - 19:00 (290 shoppers)",
        "queue_incidents": 4 if time_range == "today" else 28,
        "stock_depletions": 3 if time_range == "today" else 19,
        "busiest_zone": "Aisle 1 — Groceries & Snacks (26% traffic)"
    }
    
    daily_footfall = [
        {"day": "Mon", "footfall": 1280, "avg_wait": 2.1, "stock_alerts": 3},
        {"day": "Tue", "footfall": 1340, "avg_wait": 2.4, "stock_alerts": 2},
        {"day": "Wed", "footfall": 1410, "avg_wait": 2.0, "stock_alerts": 4},
        {"day": "Thu (Today)", "footfall": 1482, "avg_wait": 2.3, "stock_alerts": 3},
        {"day": "Fri", "footfall": 1720, "avg_wait": 3.1, "stock_alerts": 6},
        {"day": "Sat", "footfall": 2150, "avg_wait": 3.8, "stock_alerts": 8},
        {"day": "Sun", "footfall": 1890, "avg_wait": 3.4, "stock_alerts": 5},
    ]
    
    dwell_by_zone = [
        {"zone": "Aisle 1 (Groceries)", "mins": 16.4},
        {"zone": "Aisle 2 (Beverages)", "mins": 11.2},
        {"zone": "Aisle 3 (Household)", "mins": 8.5},
        {"zone": "Checkout Area", "mins": 4.3},
        {"zone": "Entrance Foyer", "mins": 2.1},
    ]
    
    return {
        "summary": summary,
        "daily_breakdown": daily_footfall,
        "dwell_by_zone": dwell_by_zone
    }

# ----------------- Settings -----------------
@app.get("/api/settings")
def get_settings():
    rows = query_db("SELECT key, value FROM settings")
    settings_dict = {r["key"]: r["value"] for r in rows}
    
    cameras = query_db("SELECT * FROM cameras")
    
    return {
        "store": {
            "name": "Main Store - Downtown Supercenter",
            "branch_id": "RE-001-DT",
            "address": "Downtown Block 4, Sector 7",
            "hours": "08:00 AM - 10:00 PM",
            "manager": "Store Admin (Downtown)",
            "contact": "support@retaileye.local"
        },
        "cameras": cameras,
        "thresholds": {
            "max_queue_threshold": int(settings_dict.get("max_queue_threshold", 4) or 4),
            "max_wait_time_mins": int(settings_dict.get("max_wait_time_mins", 3) or 3),
            "low_stock_percentage": int(settings_dict.get("low_stock_percentage", 20) or 20),
            "max_store_occupancy": int(settings_dict.get("max_store_occupancy", 50) or 50)
        },
        "system_status": {
            "edge_device": settings_dict.get("edge_inference_device", "Local CPU / NPU (DirectML & ONNX)"),
            "ai_model": settings_dict.get("ai_model_name", "YOLOv8n-Retail (3.2M params, FP16)"),
            "tracking": settings_dict.get("tracking_algorithm", "ByteTrack (Kalman Filter + Hungarian Algorithm)"),
            "fps": "29.4 FPS",
            "gpu_temp": "46°C",
            "memory_usage": "1.4 GB / 8.0 GB",
            "inference_latency": "16.2 ms"
        },
        "storage_policy": {
            "database": "SQLite — Local (retaileye.db)",
            "policy": "Only processed and aggregated analytics are stored.",
            "cctv_recording": "Handled by existing CCTV/NVR hardware.",
            "cloud_usage": "Not required for core operation. 100% offline edge privacy.",
            "retention_days": settings_dict.get("data_retention_days", "30")
        }
    }

class SettingsUpdateRequest(BaseModel):
    max_queue_threshold: Optional[int] = None
    max_wait_time_mins: Optional[int] = None
    low_stock_percentage: Optional[int] = None
    max_store_occupancy: Optional[int] = None

@app.post("/api/settings")
def update_settings(payload: SettingsUpdateRequest):
    if payload.max_queue_threshold is not None:
        execute_db("INSERT INTO settings (key, value) VALUES ('max_queue_threshold', ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value;", (str(payload.max_queue_threshold),))
    if payload.max_wait_time_mins is not None:
        execute_db("INSERT INTO settings (key, value) VALUES ('max_wait_time_mins', ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value;", (str(payload.max_wait_time_mins),))
    if payload.low_stock_percentage is not None:
        execute_db("INSERT INTO settings (key, value) VALUES ('low_stock_percentage', ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value;", (str(payload.low_stock_percentage),))
    if payload.max_store_occupancy is not None:
        execute_db("INSERT INTO settings (key, value) VALUES ('max_store_occupancy', ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value;", (str(payload.max_store_occupancy),))
    return {"success": True, "message": "Settings updated successfully."}

if __name__ == "__main__":
    import uvicorn
    print("Starting RetailEye Edge API on http://127.0.0.1:4000...")
    uvicorn.run("app.main:app", host="127.0.0.1", port=4000, reload=True)
