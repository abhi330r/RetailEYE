# RetailEye — AI-Powered Visual Retail Intelligence System

> **College Prototype Project**  
> *"Existing CCTV + Edge AI = Actionable Retail Intelligence"*

RetailEye is a clean, minimal, and professional laptop-first web dashboard designed for shopkeepers and retail managers. It transforms ordinary CCTV cameras into intelligent sensors that report real-time footfall, customer dwell times, checkout queue delays, and visible shelf availability—without requiring expensive cloud subscriptions or invasive facial recognition.

---

## 🌟 Key Highlights & Design Principles

- **Laptop-First UI/UX**: Modern SaaS dashboard with a dark navy sidebar, clean white cards, subtle borders, and intuitive color-coded statuses (Green for normal, Amber for warning, Red for alerts).
- **Edge-First & Offline Privacy**: All analytics are computed locally. No video recordings are stored in the SQLite database, and no personal biometric identification (no facial recognition, gender estimation, or emotion analysis) is used.
- **RTSP Architecture-Ready**: Structured so the mock inference layer can seamlessly connect to live RTSP streams from an existing NVR.
- **Resilient Full-Stack Architecture**: Python FastAPI backend with local SQLite (`retaileye.db`) and a React + Vite + Tailwind CSS frontend with interactive Recharts visualizations.

---

## 🖥️ System Architecture

```
Existing CCTV Cameras / Local NVR (RTSP Streams)
                    ↓
   OpenCV Frame Decoder & Stream Ingestion
                    ↓
  YOLOv8 Edge Object Detection (Person & SKU Boxes)
                    ↓
ByteTrack Multi-Object Anonymous Tracking Algorithm
                    ↓
Aggregated Spatial Analytics Engine (Dwell, Queues, Voids)
                    ↓
            FastAPI Backend Service
                    ↓
          SQLite Local Database (`retaileye.db`)
                    ↓
     RetailEye Web Dashboard (React + Recharts)
```

---

## 📂 Project Structure

```
RetailEye/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── database.py       # SQLite connection, schema definition & init
│   │   ├── main.py           # FastAPI application endpoints
│   │   └── seed_data.py      # Realistic retail prototype seed generator
│   ├── retaileye.db          # Embedded local SQLite database
│   ├── requirements.txt      # Python dependencies (fastapi, uvicorn, pydantic)
│   └── run.py                # Server launcher script
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/
│   │   │   │   ├── CameraFeedCanvas.jsx  # Simulated CCTV feed with YOLO overlays
│   │   │   │   ├── KpiCard.jsx           # Reusable metric card with indicators
│   │   │   │   ├── ShelfVisualizer.jsx   # Visual shelf vacancy & ROI detection
│   │   │   │   └── StoreHeatmap.jsx      # Interactive floorplan movement heatmap
│   │   │   └── layout/
│   │   │       ├── Sidebar.jsx           # Dark navy sidebar with 8 modules
│   │   │       └── Topbar.jsx            # Store selector, system status & alerts
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx             # Home screen with KPIs, video & trend
│   │   │   ├── LiveView.jsx              # Dedicated CCTV monitoring wall
│   │   │   ├── ShopperAnalytics.jsx      # Footfall & zone engagement analytics
│   │   │   ├── Inventory.jsx             # Visible shelf monitoring & stock alerts
│   │   │   ├── QueueAnalysis.jsx         # Checkout queues & wait-time metrics
│   │   │   ├── Alerts.jsx                # Centralized alert management hub
│   │   │   ├── Reports.jsx               # Exportable reports (CSV & printable)
│   │   │   └── Settings.jsx              # Thresholds, hardware status & policy
│   │   ├── services/
│   │   │   ├── api.js                    # API client with seamless fallback
│   │   │   └── mockData.js               # High-fidelity prototype dataset
│   │   ├── App.jsx                       # Root view coordinator
│   │   ├── main.jsx
│   │   └── index.css                     # Tailwind CSS & typography setup
│   ├── index.html
│   ├── vite.config.js                    # Vite configuration with API proxy
│   └── package.json
└── README.md
```

---

## 🗄️ Database Schema (`retaileye.db`)

The SQLite database is kept deliberately lightweight and stores only structured aggregated analytics:

1. **`stores`**: ID, store name, location, total cameras, status, operating hours.
2. **`cameras`**: ID, store ID, name, assigned zone, resolution, FPS, status, RTSP stream URL.
3. **`footfall_events`**: Timestamp, hour, people entered, people exited, current occupancy.
4. **`zone_metrics`**: Zone name, footfall count, average dwell time (mins), occupancy level, traffic intensity.
5. **`inventory_status`**: Product name, category, zone, shelf tier, status (`normal`, `low_stock`, `out_of_stock`), detected count, capacity, acknowledged flag.
6. **`queue_metrics`**: Counter name, queue length, average wait time (seconds), lane status (`normal`, `moderate`, `high`), active status.
7. **`alerts`**: Category (`inventory`, `queue`, `occupancy`, `system`), alert type, description, location, timestamp, severity (`critical`, `warning`, `info`), status (`active`, `resolved`).
8. **`settings`**: Key-value store for alert thresholds, hardware profiles, and retention rules.

---

## 🚀 How to Run the Prototype

### 1. Prerequisites
- **Python 3.10+**
- **Node.js 18+** and `npm`

### 2. Running the Backend
From the project root:
```bash
# Activate virtual environment
.\backend_venv\Scripts\activate

# Or install dependencies directly
pip install -r backend/requirements.txt

# Run database seeder (already populated)
python backend/app/seed_data.py

# Start FastAPI server
python backend/run.py
```
*FastAPI server runs on:* `http://127.0.0.1:4000`  
*Interactive Swagger docs available at:* `http://127.0.0.1:4000/docs`

### 3. Running the Frontend
In a new terminal:
```bash
cd frontend
npm install
npm run dev
```
*Web dashboard opens at:* `http://localhost:3000/`

---

## 📱 Navigation & Features Walkthrough

### 1. Dashboard (Home Screen)
- **Top KPIs**: Current Customers (38), Footfall Today (1,482), Average Dwell Time (14.2 min), Queue Length (5 people), Low-Stock Items (4 alerts).
- **Live Store View**: Large simulated CCTV canvas with YOLO bounding boxes, tracking ID tags, live FPS counter, and people counter.
- **Footfall Trend**: Recharts Area Chart comparing hourly traffic (Today vs. Yesterday).
- **Area-Wise Footfall**: Percentage progress bars across Entrance, Aisle 1, Aisle 2, and Checkout.
- **Queue Status**: Live breakdown of Counter 1, 2, and 3 waiting lines.
- **Recent Alerts Stream**: Real-time ticker of active store events.

### 2. Live View
- Dedicated CCTV monitoring interface with quick camera switching:
  - **Camera 1 — Entrance** (Entry gate with tripwire in/out overlay)
  - **Camera 2 — Aisle** (Grocery aisle shelf monitoring)
  - **Camera 3 — Checkout** (Checkout lanes & queue ROI)
- **Multi-Cam Wall Grid**: View all 3 camera feeds simultaneously side-by-side.
- **Overlay Controls**: Toggle YOLO Bounding Boxes, Anonymous Tracking IDs, and Dwell Time tags.

### 3. Shopper Analytics
- **Store Movement Heatmap**: Interactive visual 2D retail floor plan highlighting traffic density:
  - Blue (Low Traffic) → Amber (Moderate Traffic) → Red (High Engagement Hotspots).
  - Hovering over any zone displays footfall visits, dwell time, and traffic share.
- **Analytical Charts**: Footfall by hour, zone-wise foot traffic distribution, and department dwell-time rankings.
- **Privacy Commitment**: Clear notice detailing anonymous centroid tracking.

### 4. Inventory (Shelf Intelligence)
- **Shelf Monitoring Visualizer**: Interactive rack visualizer (Shelf Rack A & Rack B) showing individual product slots, stock levels, and empty gap voids detected by Camera 2.
- **Inventory Table**: Complete SKU list with category, shelf tier, status badges, detected units vs capacity, and last updated time.
- **Actions**: "View on Camera" (opens inspection modal) and "Acknowledge Alert" (marks notifications acknowledged).

### 5. Queue Analysis
- **Checkout Camera Feed**: Live view focused on cashier counter lines.
- **Lane Breakdown**: Real-time status cards for Counter 1 (Express), Counter 2 (Standard), Counter 3 (Card), and Counter 4 (Standby).
- **Automatic Alert**: Warning banner when queue length nears or exceeds the shopkeeper's threshold (e.g. > 4 people).
- **Queue Timeline Chart**: Multi-line chart comparing lane queue lengths over time against the threshold line.

### 6. Alerts Hub
- Centralized management for all retail alerts with category filters (**Inventory**, **Queue**, **Occupancy**, **System**), severity filters (**Critical**, **Warning**, **Info**), and search.
- Interactive **"Mark as Resolved"** action button that updates the database and decreases the badge count in the sidebar and topbar.

### 7. Reports
- Date range filters (**Today**, **Last 7 Days**, **Last 30 Days**, **Custom Range**).
- Executive summary metrics, daily footfall breakdowns, and zone engagement reports.
- **Instant Actions**:
  - **"Generate Report"**: Recomputes all operational metrics.
  - **"Export CSV"**: Generates and downloads a clean `.csv` spreadsheet file directly in the browser.
  - **"Print / PDF"**: Clean print formatting tailored for executive paper/PDF distribution.

### 8. Settings
- **Store Information**: Manage store name, branch code, and hours.
- **Analytics Thresholds**: Adjust sliders for Max Queue Length (default 4), Max Wait Time (default 3 min), Low Stock Alert Percentage (default 20%), and Max Store Occupancy (default 50).
- **Hardware Diagnostics**: CPU/NPU inference latency (16.2 ms), 29.4 FPS, model name.
- **Data Storage Policy**: Explicit card confirming local SQLite storage (`retaileye.db`), zero cloud requirement, and that raw video recordings stay on the shopkeeper's NVR.

---

## 🔒 Privacy & Compliance Architecture

| Feature | RetailEye Implementation |
|---|---|
| **Facial Recognition** | ❌ **Disabled / Not Used** |
| **Identity / Name Profiling** | ❌ **Disabled / Not Used** |
| **Demographic / Gender Inference** | ❌ **Disabled / Not Used** |
| **Emotion Detection** | ❌ **Disabled / Not Used** |
| **Centroid Trajectory Tracking** | ✅ **100% Anonymous (ByteTrack ID tags)** |
| **Database Storage** | ✅ **Local SQLite Only (Aggregated metrics only)** |
| **Cloud Dependency** | ❌ **Zero Cloud Uploads (Runs fully offline)** |

---

*RetailEye — College Prototype | Built with React, Tailwind CSS, Recharts, Python FastAPI, and SQLite.*
