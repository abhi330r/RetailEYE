import sys
from pathlib import Path

# Ensure backend directory is in sys.path
backend_dir = str(Path(__file__).resolve().parent.parent)
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

import sqlite3
from fastapi import FastAPI, HTTPException, Query, UploadFile, File
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from app.database import DB_PATH, get_db, init_db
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
    """Initialize storage. Processing starts only through the explicit start API."""
    init_db()
    video_sessions.cleanup_expired()
    execute_db("INSERT OR IGNORE INTO stores (id,name,location,total_cameras,status,open_hours) VALUES ('store_01','My Store','',1,'Online','')")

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

# ----------------- Shopper Analytics -----------------
@app.get("/api/analytics")
def get_analytics(timeframe: str = "today"):
    live = active_snapshot()
    return {"source": "uploaded_video", "available": False, "kpis": {"total_footfall": None, "current_occupancy": live["current_customers"], "avg_dwell_time": None, "peak_zone": None}, "hourly_footfall": [], "zone_distribution": [], "heatmap": []}

# ----------------- Inventory -----------------
@app.get("/api/inventory")
def get_inventory():
    return {"available": False, "kpis": {"total_monitored": None, "low_stock": None, "out_of_stock": None, "shelf_availability": None}, "items": [], "monitored_shelves": []}

class AcknowledgeRequest(BaseModel):
    acknowledged: bool = True

@app.post("/api/inventory/{item_id}/acknowledge")
def acknowledge_inventory_alert(item_id: str):
    if not query_db("SELECT id FROM inventory_status WHERE id = ?", (item_id,), one=True):
        raise HTTPException(status_code=404, detail="Inventory item not found")
    execute_db("UPDATE inventory_status SET alert_acknowledged = 1 WHERE id = ?", (item_id,))
    return {"success": True, "message": f"Alert for item {item_id} acknowledged."}

# ----------------- Queue Analysis -----------------
@app.get("/api/queue")
def get_queue_data():
    row = query_db("SELECT value FROM settings WHERE key = ?", ("max_queue_threshold",), one=True)
    return {"available": False, "kpis": {}, "counters": [], "timeline": [], "threshold": int(row["value"]) if row else 4, "recommendation": None}

# ----------------- Alerts -----------------
@app.get("/api/alerts")
def get_alerts(category: Optional[str] = None, severity: Optional[str] = None, status: Optional[str] = None, search: Optional[str] = None):
    return {"available": False, "counts": {key: 0 for key in ("all", "active", "inventory", "queue", "occupancy", "system")}, "alerts": []}

@app.post("/api/alerts/{alert_id}/resolve")
def resolve_alert(alert_id: str):
    if not query_db("SELECT id FROM alerts WHERE id = ?", (alert_id,), one=True):
        raise HTTPException(status_code=404, detail="Alert not found")
    execute_db("UPDATE alerts SET status = 'resolved' WHERE id = ?", (alert_id,))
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
