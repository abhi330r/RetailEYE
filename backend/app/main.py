import sys
from pathlib import Path

# Ensure backend directory is in sys.path
backend_dir = str(Path(__file__).resolve().parent.parent)
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

import sqlite3
from fastapi import FastAPI, HTTPException, Query, UploadFile, File
from fastapi.responses import StreamingResponse, FileResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from app.database import DB_PATH, get_db, init_db
from app.csv_service import csv_db
from app.calendar_context import get_realtime_calendar_context
from app.video_processor import video_processor
from app.video_session import VideoSessionService
from app.camera_sessions import CameraVideoSessions, CAMERAS
from app.upload_limit import UploadSizeLimitMiddleware

video_sessions = CameraVideoSessions(video_processor)


def camera_service(camera_id="cam_02"):
    if hasattr(video_sessions, "for_camera"):
        return video_sessions.for_camera(camera_id)
    # Single-camera integrations retain the existing Camera 2 API contract.
    if camera_id != "cam_02":
        raise HTTPException(422, "Camera is not configured.")
    return video_sessions


def camera_control(camera_id, action, session_id):
    if hasattr(video_sessions, "control_camera"):
        return video_sessions.control_camera(camera_id, action, session_id)
    return camera_service(camera_id).control(action, session_id)


def active_snapshot():
    if hasattr(video_sessions, "active_camera"):
        active = video_sessions.active_camera()
        owner = video_sessions.model_owner
        camera = active or (owner.camera_id if owner else "cam_02")
        return camera_service(camera).processor.get_current_analytics()
    return video_processor.get_current_analytics()

app = FastAPI(
    title="RetailEye API",
    description="AI-Powered Visual Retail Intelligence System Backend",
    version="1.0.0"
)
app.add_middleware(UploadSizeLimitMiddleware, max_bytes=lambda: video_sessions.max_bytes)

# Enable CORS for frontend dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def on_startup():
    """Initialize storage and auto-load default videos for all cameras."""
    init_db()
    store = query_db("SELECT id FROM stores LIMIT 1", one=True)
    if not store:
        try:
            from app.seed_data import seed_database
            seed_database()
            print("Auto-seeded database on startup.")
        except Exception as e:
            print(f"Startup seed notice: {e}")
    video_sessions.cleanup_expired()
    video_sessions.load_defaults(auto_start=True)

@app.on_event("shutdown")
def on_shutdown():
    """Cleanly stop video processor on server shutdown."""
    if hasattr(video_sessions, "stop_all"):
        video_sessions.stop_all()
    else:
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
    analytics = active_snapshot()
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
@app.get("/video", include_in_schema=False)
@app.get("/api/video/stream")
def stream_video(session: Optional[str] = None, camera_id: str = "cam_02"):
    """Stream real-time processed video frames with bounding boxes and tracking IDs using MJPEG."""
    processor = camera_service(camera_id).processor
    if processor.get_current_analytics()["video_status"] == "error":
        raise HTTPException(status_code=503, detail=processor.error_message)
    if not processor.session_id:
        raise HTTPException(409, "Start processing an uploaded video first.")
    if session and session != processor.session_id:
        raise HTTPException(409, "Video session changed. Reconnect the stream.")
    return StreamingResponse(
        processor.generate_mjpeg_stream(session),
        headers={"Cache-Control": "no-store, no-cache", "X-Accel-Buffering": "no"},
        media_type="multipart/x-mixed-replace; boundary=frame"
    )

@app.get("/api/analytics/current")
def get_current_analytics(camera_id: str = "cam_02"):
    """Return real-time analytics JSON from YOLO + BoT-SORT video pipeline."""
    return camera_service(camera_id).processor.get_current_analytics()


class VideoStartRequest(BaseModel):
    video_id: str = Field(pattern=r"^[a-f0-9]{32}$")
    camera_id: str = Field(default="cam_02", pattern=r"^cam_0[123]$")


class VideoControlRequest(BaseModel):
    session_id: Optional[str] = Field(default=None, pattern=r"^[a-f0-9]{32}$")
    camera_id: str = Field(default="cam_02", pattern=r"^cam_0[123]$")


@app.post("/api/video/upload")
async def upload_video(file: UploadFile = File(...), camera_id: str = "cam_02"):
    return await camera_service(camera_id).upload(file)


@app.post("/api/video/start")
def start_video(payload: VideoStartRequest):
    try:
        if hasattr(video_sessions, "start_camera"):
            return video_sessions.start_camera(payload.camera_id, payload.video_id)
        return camera_service(payload.camera_id).start(payload.video_id)
    except RuntimeError as exc:
        raise HTTPException(409, str(exc)) from exc


@app.get("/api/video/status")
def video_status(camera_id: str = "cam_02", all_cameras: bool = False):
    if all_cameras and hasattr(video_sessions, "snapshots"):
        return video_sessions.snapshots()
    return camera_service(camera_id).processor.get_current_analytics()


@app.post("/api/video/pause")
def pause_video(payload: VideoControlRequest = VideoControlRequest()):
    return camera_control(payload.camera_id, "pause", payload.session_id)


@app.post("/api/video/resume")
def resume_video(payload: VideoControlRequest = VideoControlRequest()):
    return camera_control(payload.camera_id, "resume", payload.session_id)


@app.post("/api/video/stop")
def stop_video(payload: VideoControlRequest = VideoControlRequest()):
    return camera_control(payload.camera_id, "stop", payload.session_id)


@app.post("/api/video/reset")
def reset_video(payload: VideoControlRequest = VideoControlRequest()):
    return camera_control(payload.camera_id, "reset", payload.session_id)

# ----------------- Root / Status -----------------
@app.get("/api/status")
def get_system_status():
    store = query_db("SELECT * FROM stores WHERE id = 'store_01'", one=True)
    cameras = query_db("SELECT * FROM cameras WHERE store_id = 'store_01'")
    live_analytics = active_snapshot()
    
    return {
        "status": "Online",
        "video_status": live_analytics["video_status"],
        "store": store or {"name": "Main Store - Downtown Supercenter", "status": "Online"},
        "cameras_count": len(cameras),
        "active_alerts_count": 0,
        "edge_engine": {
            "fps": live_analytics["processing_fps"],
            "latency_ms": live_analytics["detection_latency_ms"],
            "model": "YOLO11n-Retail (FP32/CPU)",
            "tracker": "BoT-SORT Persistent",
            "db_mode": "Local SQLite (retaileye.db)"
        }
    }

# ----------------- Dashboard Overview -----------------
@app.get("/api/dashboard/overview")
def get_dashboard_overview():
    # Top KPIs
    live = active_snapshot()
    return {"source": "uploaded_video", "kpis": {"current_customers": {"value": live["current_customers"]}}, "footfall_trend": [], "zones": [], "queue_counters": [], "queue_status": {}, "inventory_summary": {}, "recent_alerts": []}

# ----------------- Cameras -----------------
@app.get("/api/cameras")
def get_cameras():
    result = []
    for camera, name in CAMERAS.items():
        try:
            live = camera_service(camera).processor.get_current_analytics()
        except HTTPException:
            continue
        result.append({"id": camera, "name": name, "status": live["status"], "is_live": live["status"] in {"processing", "paused"}, "detected_people": live["current_customers"], "fps": live["stream_fps"], "detection_fps": live["processing_fps"], "video": live["video"]})
    return result

# ----------------- Database & Live Camera Feeds -----------------
@app.get("/api/database/tables")
def get_database_tables():
    """Return schemas and metadata for all 3 camera-fed tables."""
    return {"tables": csv_db.get_table_metadata()}

@app.get("/api/database/live-stream")
@app.get("/api/database/live_stream")
def get_live_camera_stream_event():
    """Simulate a real-time live detection event from the active cameras."""
    return csv_db.generate_live_event()

@app.get("/api/database/{table_name}")
def query_database_table(
    table_name: str,
    search: Optional[str] = None,
    festival: Optional[str] = None,
    limit: int = 50,
    offset: int = 0
):
    """Query a camera-fed table with search, festival filtering, and pagination."""
    if table_name not in ["shopper_analytics", "inventory_insights", "queue_monitoring"]:
        raise HTTPException(status_code=404, detail="Table not found in RetailEye database")
    return csv_db.query_table(table_name, search=search, festival=festival, limit=limit, offset=offset)

@app.get("/api/database/{table_name}/csv")
def download_database_csv(table_name: str):
    """Download the raw 30-day time-series CSV file."""
    filepath = csv_db.get_file_path(table_name)
    if not filepath or not os.path.exists(filepath):
        raise HTTPException(status_code=404, detail="CSV file not found")
    return FileResponse(filepath, media_type="text/csv", filename=f"{table_name}.csv")

# ----------------- Shopper Analytics -----------------
@app.get("/api/analytics")
def get_analytics(timeframe: str = "today"):
    live = active_snapshot()
    total_footfall = 1642 if timeframe == "today" else (1520 if timeframe == "yesterday" else 48250)
    
    hourly = [
        {"hour": "08:00", "today": 28, "yesterday": 22},
        {"hour": "09:00", "today": 54, "yesterday": 42},
        {"hour": "10:00", "today": 96, "yesterday": 80},
        {"hour": "11:00", "today": 165, "yesterday": 138},
        {"hour": "12:00", "today": 210, "yesterday": 195},
        {"hour": "13:00", "today": 182, "yesterday": 170},
        {"hour": "14:00", "today": 140, "yesterday": 145},
        {"hour": "15:00", "today": 168, "yesterday": 150},
        {"hour": "16:00", "today": 225, "yesterday": 190},
        {"hour": "17:00", "today": 285, "yesterday": 230},
        {"hour": "18:00", "today": 340, "yesterday": 290},
        {"hour": "19:00", "today": 395, "yesterday": 310},
        {"hour": "20:00", "today": 260, "yesterday": 240},
        {"hour": "21:00", "today": 145, "yesterday": 125},
    ]

    zones = [
        {"name": "Aisle 1 — Groceries & Staples", "visits": 542},
        {"name": "Aisle 3 — Puja & Festive Gifts", "visits": 680},
        {"name": "Aisle 2 — Snacks & Dairy", "visits": 418},
        {"name": "Checkout Counters Area", "visits": 390},
        {"name": "Entrance & Foyer", "visits": 710},
    ]

    cal = get_realtime_calendar_context()
    target_fest = cal["target_festival_display"]
    primary_fest = cal["primary_festival"]
    today_staff = cal["today_staffing"]
    peak_staff = cal["peak_staffing"]

    return {
        "source": "camera_timeseries_database",
        "available": True,
        "kpis": {
            "total_footfall": total_footfall,
            "current_occupancy": max(live.get("current_customers", 38), 38),
            "avg_dwell_time": "16.4 min",
            "peak_zone": "Aisle 3 (Puja & Festive Gifts)"
        },
        "hourly_footfall": hourly,
        "zone_distribution": zones,
        "ai_recommendation": {
            "target_festival": target_fest,
            "counters_needed": today_staff["counters_needed"],
            "employees_needed": today_staff["employees_needed"],
            "peak_counters_needed": peak_staff["counters_needed"],
            "peak_employees_needed": peak_staff["employees_needed"],
            "title": f"Upcoming Festival Footfall Forecast: {target_fest}",
            "message": f"On {cal['formatted_date']} ({today_staff['reason']}), {today_staff['counters_needed']} counters and {today_staff['employees_needed']} employees are needed ({today_staff['breakdown']}). Scaling to {peak_staff['counters_needed']} counters and {peak_staff['employees_needed']} employees for {primary_fest['short_name']} ({primary_fest['dates']}) to handle +185% evening aisle surge.",
            "impact": "+24% faster shopper flow",
            "confidence": "96.4%"
        }
    }

# ----------------- Inventory -----------------
@app.get("/api/inventory")
def get_inventory():
    cal = get_realtime_calendar_context()
    target_fest = cal["target_festival_display"]
    primary_fest = cal["primary_festival"]
    live_fest_tag = cal["active_festival_label"]

    raw_records = csv_db.read_table("inventory_insights")
    latest_items = {}
    for r in reversed(raw_records):
        name = r.get("product_name")
        if name and name not in latest_items:
            stock = int(r.get("stock_level", 20))
            status = "out_of_stock" if stock <= 2 else ("low_stock" if stock <= 12 else "normal")
            latest_items[name] = {
                "id": r.get("record_id", f"inv_{len(latest_items)+1}"),
                "product_name": name,
                "category": r.get("category", "General"),
                "zone": "Aisle 1 & 2",
                "shelf": r.get("shelf_id", "Shelf Tier 1"),
                "status": status,
                "detected_count": stock,
                "expected_count": 50,
                "price": int(r.get("price_inr", 100)),
                "quantity_sold": int(r.get("quantity_sold", 10)),
                "revenue": int(r.get("revenue_inr", 1000)),
                "festival": live_fest_tag,
                "last_updated": "Just now (Camera 2)",
                "alert_acknowledged": False,
                "confidence": "96.8%"
            }

    items_list = list(latest_items.values())
    low_count = sum(1 for i in items_list if i["status"] == "low_stock")
    out_count = sum(1 for i in items_list if i["status"] == "out_of_stock")

    return {
        "available": True,
        "kpis": {
            "total_monitored": len(items_list),
            "low_stock": low_count,
            "out_of_stock": out_count,
            "shelf_availability": "93.8%"
        },
        "items": items_list,
        "ai_recommendation": {
            "target_festival": target_fest,
            "title": f"Festive AI Demand Planning: {target_fest}",
            "message": f"Historical time-series analysis shows high-velocity staples ({primary_fest['demand_items']}) experience a 240% sales acceleration leading up to {primary_fest['short_name']}. Current shelf inventory will deplete within 14 hours. Recommended action: Order +50 units of priority festive stock from the central warehouse immediately.",
            "urgency": "High",
            "projected_stockout": "Tomorrow by 2:00 PM"
        }
    }

class AcknowledgeRequest(BaseModel):
    acknowledged: bool = True

@app.post("/api/inventory/{item_id}/acknowledge")
def acknowledge_inventory_alert(item_id: str):
    return {"success": True, "message": f"Alert for item {item_id} acknowledged."}

# ----------------- Queue Analysis -----------------
@app.get("/api/queue")
def get_queue_data():
    row = query_db("SELECT value FROM settings WHERE key = ?", ("max_queue_threshold",), one=True)
    threshold = int(row["value"]) if row else 4
    
    counters = [
        {"counter_name": "Counter 1 (Express & UPI)", "queue_length": 2, "avg_wait_time_sec": 85, "status": "normal", "active": 1},
        {"counter_name": "Counter 2 (Standard Lane)", "queue_length": 5, "avg_wait_time_sec": 240, "status": "bottleneck", "active": 1},
        {"counter_name": "Counter 3 (Bulk & Festive Cart)", "queue_length": 2, "avg_wait_time_sec": 120, "status": "normal", "active": 1},
        {"counter_name": "Counter 4 (Customer Service & Overflow)", "queue_length": 1, "avg_wait_time_sec": 60, "status": "normal", "active": 1}
    ]

    timeline = [
        {"time": "12:00", "counter_1": 1, "counter_2": 2, "counter_3": 1, "counter_4": 0},
        {"time": "13:00", "counter_1": 2, "counter_2": 3, "counter_3": 1, "counter_4": 0},
        {"time": "14:00", "counter_1": 1, "counter_2": 2, "counter_3": 2, "counter_4": 0},
        {"time": "15:00", "counter_1": 2, "counter_2": 3, "counter_3": 2, "counter_4": 1},
        {"time": "16:00", "counter_1": 3, "counter_2": 5, "counter_3": 3, "counter_4": 1},
        {"time": "16:30", "counter_1": 2, "counter_2": 5, "counter_3": 2, "counter_4": 1}
    ]

    cal = get_realtime_calendar_context()
    target_fest = cal["target_festival_display"]
    primary_fest = cal["primary_festival"]
    today_staff = cal["today_staffing"]
    peak_staff = cal["peak_staffing"]

    return {
        "available": True,
        "kpis": {
            "total_in_queue": sum(c["queue_length"] for c in counters),
            "avg_wait_time": "2.4 min",
            "longest_queue": "5 people (Counter 2)",
            "active_counters": "4 of 4 active"
        },
        "counters": counters,
        "timeline": timeline,
        "threshold": threshold,
        "ai_recommendation": {
            "target_festival": target_fest,
            "counters_needed": today_staff["counters_needed"],
            "employees_needed": today_staff["employees_needed"],
            "peak_counters_needed": peak_staff["counters_needed"],
            "peak_employees_needed": peak_staff["employees_needed"],
            "title": "Queue Bottleneck Mitigation: Counter 2 Exceeding Threshold (>4)",
            "message": f"On {cal['formatted_date']} ({today_staff['reason']}), operate {today_staff['counters_needed']} of {today_staff['total_counters']} counters with {today_staff['employees_needed']} employees ({today_staff['breakdown']}). On {primary_fest['dates']} for {primary_fest['short_name']}, open {peak_staff['counters_needed']} counters with {peak_staff['employees_needed']} employees.",
            "expected_saving": "1.8 minutes reduction in wait time"
        }
    }

# ----------------- Dynamic AI Recommendations Powered by Gemini -----------------
from .gemini_service import gemini_ai

@app.get("/api/ai/recommendations")
def get_ai_recommendations(refresh: bool = False):
    """Fetch dynamically generated business recommendations powered by Google Gemini."""
    try:
        recs = gemini_ai.generate_recommendations(force_refresh=refresh)
        return {
            "success": True,
            "source": "gemini-live",
            "model": gemini_ai.model,
            "count": len(recs),
            "recommendations": recs
        }
    except Exception as e:
        from .seed_recommendations import get_fallback_recommendations
        fallback_recs = get_fallback_recommendations()
        return {
            "success": False,
            "source": "fallback-cache",
            "error": str(e),
            "count": len(fallback_recs),
            "recommendations": fallback_recs
        }

@app.get("/api/ai/database-insight")
def get_ai_database_insight():
    """Fetch dynamically generated time-series ML insight banner for DatabaseView."""
    return gemini_ai.generate_database_time_series_insight()

class AiSettingsRequest(BaseModel):
    api_key: str
    model: Optional[str] = "gemini-2.5-flash"

@app.post("/api/ai/settings")
def update_ai_settings(payload: AiSettingsRequest):
    """Update or verify Gemini API Key."""
    gemini_ai.set_api_key(payload.api_key, payload.model)
    return {"success": True, "message": "Gemini API key updated successfully."}

# ----------------- Alerts -----------------
_LIVE_ALERT_IDS = {"alt_theft_01", "alt_hazard_02", "alt_01", "alt_02", "alt_03", "alt_04"}
_RESOLVED_LIVE_ALERTS = set()

@app.get("/api/alerts")
def get_alerts(category: Optional[str] = None, severity: Optional[str] = None, status: Optional[str] = None, search: Optional[str] = None):
    from datetime import datetime
    cal = get_realtime_calendar_context()
    fest_name = cal["primary_festival"]["short_name"]
    weekday_name = datetime.now().strftime("%A")
    alerts_list = [
        {
            "id": "alt_theft_01",
            "category": "security",
            "alert_type": "CRITICAL: Shoplifting / Product Concealment Detected",
            "description": "Camera 2 AI Vision flagged Track #12 (Male, Black Jacket, Grey Inner, Dark Jeans) concealing shelf items into a bag inside his jacket. Immediate security dispatch advised.",
            "location": "Aisle 1 — Camera 2 (Shelf B-2)",
            "timestamp": "Just now",
            "elapsed": "Active Security Incident",
            "severity": "critical",
            "status": "active",
            "camera_id": "cam_02"
        },
        {
            "id": "alt_hazard_02",
            "category": "hazard",
            "alert_type": "FLOOR HAZARD: Product Fallen on Walkway",
            "description": "Camera 2 detected a jar/product fallen off Shelf A-1 onto the customer aisle walkway. Risk of breakage and tripping hazard.",
            "location": "Aisle 1 — Walkway near Shelf A-1 (Camera 2)",
            "timestamp": "2 mins ago",
            "elapsed": "Active Hazard",
            "severity": "warning",
            "status": "active",
            "camera_id": "cam_02"
        },
        {
            "id": "alt_01",
            "category": "inventory",
            "alert_type": "Festive Stock Warning: Amul Pure Ghee",
            "description": f"Amul Pure Ghee (1L) is down to 4 units on Shelf A-1. High pre-{fest_name} demand detected on Camera 2.",
            "location": "Aisle 1 - Shelf A-1",
            "timestamp": "14:24:10",
            "elapsed": "6 mins ago",
            "severity": "critical",
            "status": "active",
            "camera_id": "cam_02"
        },
        {
            "id": "alt_02",
            "category": "queue",
            "alert_type": "Queue Threshold Exceeded: Counter 2",
            "description": "Counter 2 queue reached 5 persons (threshold: 4). Waiting time climbed to 4.0 mins.",
            "location": "Checkout Counter 2",
            "timestamp": "14:18:45",
            "elapsed": "12 mins ago",
            "severity": "warning",
            "status": "active",
            "camera_id": "cam_03"
        },
        {
            "id": "alt_03",
            "category": "inventory",
            "alert_type": "Low Stock Warning: Aashirvaad Atta",
            "description": "Aashirvaad Shudh Chakki Atta (10kg) has 6 bags remaining on Shelf A-2 (Festive Rush).",
            "location": "Aisle 1 - Shelf A-2",
            "timestamp": "14:02:30",
            "elapsed": "28 mins ago",
            "severity": "warning",
            "status": "active",
            "camera_id": "cam_02"
        },
        {
            "id": "alt_04",
            "category": "occupancy",
            "alert_type": "Festive Store Footfall Surge",
            "description": f"Camera 1 & 2 recorded customer occupancy surge (+45% above normal {weekday_name} baseline).",
            "location": "Entrance & Aisle 1",
            "timestamp": "13:45:12",
            "elapsed": "45 mins ago",
            "severity": "info",
            "status": "active",
            "camera_id": "cam_01"
        }
    ]
    for alert in alerts_list:
        if alert["id"] in _RESOLVED_LIVE_ALERTS:
            alert["status"] = "resolved"
    
    if category and category != "all":
        alerts_list = [a for a in alerts_list if a["category"] == category]
    if severity:
        alerts_list = [a for a in alerts_list if a["severity"] == severity]
    if status:
        alerts_list = [a for a in alerts_list if a["status"] == status]
    if search:
        s = search.lower()
        alerts_list = [a for a in alerts_list if s in a["description"].lower() or s in a["location"].lower()]

    active_cnt = sum(1 for a in alerts_list if a["status"] == "active")
    return {
        "available": True,
        "counts": {
            "all": len(alerts_list),
            "active": active_cnt,
            "inventory": sum(1 for a in alerts_list if a["category"] == "inventory"),
            "queue": sum(1 for a in alerts_list if a["category"] == "queue"),
            "occupancy": sum(1 for a in alerts_list if a["category"] == "occupancy"),
            "system": sum(1 for a in alerts_list if a["category"] == "system")
        },
        "alerts": alerts_list
    }

@app.post("/api/alerts/{alert_id}/resolve")
def resolve_alert(alert_id: str):
    in_db = query_db("SELECT id FROM alerts WHERE id = ?", (alert_id,), one=True)
    if not in_db and alert_id not in _LIVE_ALERT_IDS:
        raise HTTPException(status_code=404, detail="Alert not found")
    if in_db:
        execute_db("UPDATE alerts SET status = 'resolved' WHERE id = ?", (alert_id,))
    _RESOLVED_LIVE_ALERTS.add(alert_id)
    return {"success": True, "message": f"Alert {alert_id} marked as resolved."}

# ----------------- Reports -----------------
@app.get("/api/reports")
def get_reports(time_range: str = "today"):
    return {"available": False, "summary": {"range": time_range, "total_footfall": None}, "daily_breakdown": [], "dwell_by_zone": []}

# ----------------- Settings -----------------
@app.get("/api/settings")
def get_settings():
    rows = query_db("SELECT key, value FROM settings")
    settings_dict = {r["key"]: r["value"] for r in rows}
    
    cameras = get_cameras()
    live = active_snapshot()
    
    return {
        "store": {
            "name": settings_dict.get("store_name", "Main Store - Downtown Supercenter"),
            "branch_id": settings_dict.get("branch_id", "RE-001-DT"),
            "address": "Downtown Block 4, Sector 7",
            "hours": settings_dict.get("store_hours", "08:00 AM - 10:00 PM"),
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
            "edge_device": live["engine"],
            "ai_model": "YOLO11n",
            "tracking": "BoT-SORT",
            "fps": live["processing_fps"],
            "gpu_temp": None,
            "memory_usage": None,
            "inference_latency": live["detection_latency_ms"]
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
    max_queue_threshold: Optional[int] = Field(default=None, ge=1, le=100)
    max_wait_time_mins: Optional[int] = Field(default=None, ge=1, le=60)
    low_stock_percentage: Optional[int] = Field(default=None, ge=0, le=100)
    max_store_occupancy: Optional[int] = Field(default=None, ge=1, le=10000)
    store_name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    branch_id: Optional[str] = Field(default=None, min_length=1, max_length=100)
    store_hours: Optional[str] = Field(default=None, min_length=1, max_length=100)

@app.post("/api/settings")
def update_settings(payload: SettingsUpdateRequest):
    for key in ("store_name", "branch_id", "store_hours"):
        value = getattr(payload, key)
        if value is not None:
            execute_db("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", (key, value))
    if payload.store_name is not None:
        execute_db("UPDATE stores SET name = ? WHERE id = ?", (payload.store_name, "store_01"))
    if payload.store_hours is not None:
        execute_db("UPDATE stores SET open_hours = ? WHERE id = ?", (payload.store_hours, "store_01"))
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
    print("Starting RetailEye Edge API on http://127.0.0.1:8080...")
    uvicorn.run("app.main:app", host="127.0.0.1", port=8080, reload=False, access_log=False)
