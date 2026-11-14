// Realistic Mock Data for RetailEye - AI Visual Intelligence System Prototype

export const INITIAL_STORE_INFO = {
  name: "Main Store - Downtown Supercenter",
  branch_id: "RE-001-DT",
  location: "Downtown Block 4, Sector 7",
  status: "Online",
  open_hours: "08:00 AM - 10:00 PM",
  manager: "Shopkeeper / Admin (Downtown)",
  contact: "support@retaileye.local"
};

export const INITIAL_CAMERAS = [
  {
    id: "cam_01",
    name: "Camera 1 — Entrance",
    zone: "Entrance & Foyer",
    resolution: "1920x1080",
    fps: 30,
    status: "Active",
    detected_people: 8,
    latency_ms: 18,
    stream_url: "rtsp://edge-local:8554/cam1_entrance",
    rtsp_ready: true,
    description: "Main customer entry gate with tripwire counting overlay"
  },
  {
    id: "cam_02",
    name: "Camera 2 — Aisle",
    zone: "Aisle 1 — Groceries & Snacks",
    resolution: "1920x1080",
    fps: 30,
    status: "Active",
    detected_people: 14,
    latency_ms: 19,
    stream_url: "rtsp://edge-local:8554/cam2_aisle1",
    rtsp_ready: true,
    description: "High traffic grocery & fresh items shelf monitoring zone"
  },
  {
    id: "cam_03",
    name: "Camera 3 — Checkout",
    zone: "Checkout Counters 1-4",
    resolution: "1920x1080",
    fps: 30,
    status: "Active",
    detected_people: 5,
    latency_ms: 17,
    stream_url: "rtsp://edge-local:8554/cam3_checkout",
    rtsp_ready: true,
    description: "Multi-counter checkout queue monitoring and dwell timer"
  }
];

export const INITIAL_DASHBOARD_DATA = {
  kpis: {
    current_customers: {
      title: "Current Customers",
      value: 38,
      change: "+12% vs last hr",
      is_positive: true,
      subtext: "Real-time occupancy across 3 cameras"
    },
    footfall_today: {
      title: "Footfall Today",
      value: "1,482",
      change: "+8.4% vs yesterday",
      is_positive: true,
      subtext: "Total customer entries recorded"
    },
    avg_dwell_time: {
      title: "Average Dwell Time",
      value: "14.2 min",
      change: "-1.2m vs store avg",
      is_positive: false,
      subtext: "Average shopping duration"
    },
    queue_length: {
      title: "Queue Length",
      value: "5 people",
      change: "2 active counters",
      is_positive: true,
      subtext: "Avg wait: 2.3 min per shopper"
    },
    low_stock_items: {
      title: "Low-Stock Items",
      value: "4 alerts",
      change: "1 out of stock",
      is_positive: false,
      subtext: "Camera shelf visual alerts"
    }
  },
  footfall_trend: [
    { hour: "08:00", today: 24, yesterday: 20 },
    { hour: "09:00", today: 45, yesterday: 38 },
    { hour: "10:00", today: 88, yesterday: 74 },
    { hour: "11:00", today: 142, yesterday: 120 },
    { hour: "12:00", today: 195, yesterday: 182 },
    { hour: "13:00", today: 168, yesterday: 160 },
    { hour: "14:00", today: 122, yesterday: 135 },
    { hour: "15:00", today: 140, yesterday: 130 },
    { hour: "16:00", today: 185, yesterday: 170 },
    { hour: "17:00", today: 245, yesterday: 215 },
    { hour: "18:00", today: 290, yesterday: 260 },
    { hour: "19:00", today: 260, yesterday: 240 },
    { hour: "20:00", today: 180, yesterday: 165 },
    { hour: "21:00", today: 95, yesterday: 85 }
  ],
  zones: [
    { name: "Entrance & Foyer", visits: 482, percentage: 32, dwell: "2.1 min", level: "Normal", color: "#3b82f6" },
    { name: "Aisle 1 — Groceries", visits: 394, percentage: 26, dwell: "16.4 min", level: "High", color: "#10b981" },
    { name: "Aisle 2 — Beverages", visits: 341, percentage: 23, dwell: "11.2 min", level: "Moderate", color: "#f59e0b" },
    { name: "Checkout Zone", visits: 265, percentage: 19, dwell: "4.3 min", level: "Moderate", color: "#6366f1" }
  ],
  queue_status: {
    total_in_queue: 5,
    avg_wait: "2.3 min",
    longest_queue: "3 people (Counter 2)",
    status: "Moderate",
    counters: [
      { name: "Counter 1 (Express)", count: 1, wait: "1.2 min", status: "normal" },
      { name: "Counter 2 (Standard)", count: 3, wait: "3.5 min", status: "moderate" },
      { name: "Counter 3 (Card Pay)", count: 1, wait: "1.0 min", status: "normal" }
    ]
  },
  inventory_summary: {
    normal: 5,
    low_stock: 3,
    out_of_stock: 1
  }
};

export const INITIAL_INVENTORY_ITEMS = [
  {
    id: "inv_01",
    product_name: "Crispy Oat Crunch Cereal 400g",
    category: "Breakfast & Grains",
    zone: "Aisle 1",
    shelf: "Shelf Tier 1 (Top)",
    status: "normal",
    detected_count: 14,
    expected_count: 16,
    last_updated: "2 mins ago",
    alert_acknowledged: false,
    confidence: "96.4%"
  },
  {
    id: "inv_02",
    product_name: "Organic Farm Whole Milk 1L",
    category: "Dairy & Refrigerated",
    zone: "Aisle 2",
    shelf: "Shelf Tier 2 (Eye-Level)",
    status: "low_stock",
    detected_count: 2,
    expected_count: 12,
    last_updated: "4 mins ago",
    alert_acknowledged: false,
    confidence: "94.8%"
  },
  {
    id: "inv_03",
    product_name: "Cold Pressed Olive Oil 500ml",
    category: "Oils & Condiments",
    zone: "Aisle 1",
    shelf: "Shelf Tier 3 (Middle)",
    status: "out_of_stock",
    detected_count: 0,
    expected_count: 8,
    last_updated: "8 mins ago",
    alert_acknowledged: false,
    confidence: "98.1%"
  },
  {
    id: "inv_04",
    product_name: "Italian Fusilli Durum Pasta 500g",
    category: "Grains & Pasta",
    zone: "Aisle 1",
    shelf: "Shelf Tier 2 (Eye-Level)",
    status: "normal",
    detected_count: 11,
    expected_count: 12,
    last_updated: "12 mins ago",
    alert_acknowledged: false,
    confidence: "95.2%"
  },
  {
    id: "inv_05",
    product_name: "Sparkling Mineral Water 750ml",
    category: "Beverages",
    zone: "Aisle 2",
    shelf: "Shelf Tier 1 (Top)",
    status: "normal",
    detected_count: 18,
    expected_count: 20,
    last_updated: "15 mins ago",
    alert_acknowledged: false,
    confidence: "97.0%"
  },
  {
    id: "inv_06",
    product_name: "Organic Roasted Almond Butter 250g",
    category: "Spreads",
    zone: "Aisle 1",
    shelf: "Shelf Tier 3 (Middle)",
    status: "low_stock",
    detected_count: 1,
    expected_count: 8,
    last_updated: "18 mins ago",
    alert_acknowledged: false,
    confidence: "92.6%"
  },
  {
    id: "inv_07",
    product_name: "Premium Arabica Coffee Beans 250g",
    category: "Hot Beverages",
    zone: "Aisle 2",
    shelf: "Shelf Tier 2 (Eye-Level)",
    status: "normal",
    detected_count: 9,
    expected_count: 10,
    last_updated: "22 mins ago",
    alert_acknowledged: false,
    confidence: "96.1%"
  },
  {
    id: "inv_08",
    product_name: "Pure Honey Clover Blend 500g",
    category: "Spreads & Sweeteners",
    zone: "Aisle 1",
    shelf: "Shelf Tier 1 (Top)",
    status: "normal",
    detected_count: 7,
    expected_count: 8,
    last_updated: "25 mins ago",
    alert_acknowledged: false,
    confidence: "93.9%"
  },
  {
    id: "inv_09",
    product_name: "Dark Chocolate 85% Cocoa Bar",
    category: "Confectionery",
    zone: "Checkout",
    shelf: "Front Display Tier 1",
    status: "low_stock",
    detected_count: 3,
    expected_count: 20,
    last_updated: "30 mins ago",
    alert_acknowledged: false,
    confidence: "91.5%"
  }
];

export const INITIAL_ALERTS = [
  {
    id: "alt_theft_01",
    category: "security",
    alert_type: "CRITICAL: Shoplifting / Product Concealment in Jacket",
    description: "Camera 2 AI Vision flagged Track #12 (Male, Black Jacket, Grey Inner, Dark Jeans) concealing shelf items into a bag inside his jacket. Immediate security dispatch advised.",
    location: "Aisle 1 — Camera 2 (Shelf B-2)",
    timestamp: "Just now",
    elapsed: "Active Security Incident",
    severity: "critical",
    status: "active",
    camera_id: "cam_02",
    is_theft: true
  },
  {
    id: "alt_hazard_02",
    category: "hazard",
    alert_type: "FLOOR HAZARD: Product Fallen on Walkway",
    description: "Camera 2 detected a jar/product fallen off Shelf A-1 onto the customer aisle walkway. Risk of breakage and tripping hazard.",
    location: "Aisle 1 — Walkway near Shelf A-1 (Camera 2)",
    timestamp: "2 mins ago",
    elapsed: "Active Hazard",
    severity: "warning",
    status: "active",
    camera_id: "cam_02",
    is_fallen_product: true
  },
  {
    id: "alt_01",
    category: "inventory",
    alert_type: "Out of Stock Detected",
    description: "Cold Pressed Olive Oil 500ml is completely empty on Shelf Tier 3. Gap detected on Camera 2.",
    location: "Aisle 1 - Shelf B3",
    timestamp: "16:22:10",
    elapsed: "8 mins ago",
    severity: "critical",
    status: "active",
    camera_id: "cam_02"
  },
  {
    id: "alt_02",
    category: "queue",
    alert_type: "High Queue Threshold Exceeded",
    description: "Counter 2 queue reached 4 persons (avg wait time 3.5 min). Consider opening Counter 4.",
    location: "Checkout Counter 2",
    timestamp: "16:15:45",
    elapsed: "14 mins ago",
    severity: "warning",
    status: "active",
    camera_id: "cam_03"
  },
  {
    id: "alt_03",
    category: "inventory",
    alert_type: "Low Stock Warning",
    description: "Organic Farm Whole Milk 1L only has 2 units remaining on shelf (threshold: 20%).",
    location: "Aisle 2 - Dairy Rack",
    timestamp: "16:02:30",
    elapsed: "28 mins ago",
    severity: "warning",
    status: "active",
    camera_id: "cam_02"
  },
  {
    id: "alt_04",
    category: "occupancy",
    alert_type: "High Store Occupancy Surge",
    description: "Store occupancy crossed 35 people (current: 38). Store optimal threshold is 45.",
    location: "Main Entrance",
    timestamp: "15:45:12",
    elapsed: "45 mins ago",
    severity: "info",
    status: "active",
    camera_id: "cam_01"
  },
  {
    id: "alt_05",
    category: "inventory",
    alert_type: "Low Stock Warning",
    description: "Organic Roasted Almond Butter down to 1 unit on Shelf Tier 3.",
    location: "Aisle 1 - Spreads Shelf",
    timestamp: "15:10:05",
    elapsed: "1h 20m ago",
    severity: "warning",
    status: "active",
    camera_id: "cam_02"
  },
  {
    id: "alt_06",
    category: "queue",
    alert_type: "Queue Cleared Successfully",
    description: "Counter 1 rush resolved. Wait time normalized to 1.2 min.",
    location: "Checkout Counter 1",
    timestamp: "14:30:00",
    elapsed: "2h ago",
    severity: "info",
    status: "resolved",
    camera_id: "cam_03"
  },
  {
    id: "alt_07",
    category: "system",
    alert_type: "Edge AI Camera FPS Stable",
    description: "Local edge inference running smoothly at 29.8 FPS with zero dropped frames.",
    location: "System Engine",
    timestamp: "14:00:00",
    elapsed: "2h 30m ago",
    severity: "info",
    status: "resolved",
    camera_id: "cam_01"
  },
  {
    id: "alt_08",
    category: "inventory",
    alert_type: "Restock Completed",
    description: "Crispy Oat Crunch Cereal restocked from backroom. Detected 14/16 units.",
    location: "Aisle 1 - Shelf Tier 1",
    timestamp: "13:15:00",
    elapsed: "3h 15m ago",
    severity: "info",
    status: "resolved",
    camera_id: "cam_02"
  }
];

export const INITIAL_SETTINGS = {
  store: {
    name: "Main Store - Downtown Supercenter",
    branch_id: "RE-001-DT",
    address: "Downtown Block 4, Sector 7",
    hours: "08:00 AM - 10:00 PM",
    manager: "Store Admin (Downtown)",
    contact: "support@retaileye.local"
  },
  thresholds: {
    max_queue_threshold: 4,
    max_wait_time_mins: 3,
    low_stock_percentage: 20,
    max_store_occupancy: 50
  },
  system_status: {
    edge_device: "Local CPU / NPU (DirectML & ONNX Runtime)",
    ai_model: "YOLOv8n-Retail (3.2M params, FP16 Quantized)",
    tracking: "ByteTrack (Kalman Filter + Hungarian Algorithm)",
    fps: "29.4 FPS",
    gpu_temp: "46°C",
    memory_usage: "1.4 GB / 8.0 GB",
    inference_latency: "16.2 ms"
  },
  storage_policy: {
    database: "SQLite — Local (retaileye.db)",
    policy: "Only processed and aggregated analytics are stored.",
    cctv_recording: "Handled by existing CCTV/NVR hardware.",
    cloud_usage: "Not required for core operation. 100% offline edge privacy.",
    retention_days: "30"
  }
};
