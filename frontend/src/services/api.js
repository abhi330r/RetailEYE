import {
  INITIAL_STORE_INFO,
  INITIAL_CAMERAS,
  INITIAL_DASHBOARD_DATA,
  INITIAL_INVENTORY_ITEMS,
  INITIAL_ALERTS,
  INITIAL_SETTINGS
} from './mockData';
import { getRealtimeCalendarSnapshot } from './indianCalendarEngine';

const BASE_URL = '/api';

// Safe fetch with fallback to mock data
async function safeFetch(url, fallbackData, options = {}) {
  try {
    const res = await fetch(`${BASE_URL}${url}`, {
      cache: "no-store",
      ...options,
      signal: options.signal ? AbortSignal.any([options.signal, AbortSignal.timeout(5000)]) : AbortSignal.timeout(5000),
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      }
    });
    if (!res.ok) {
      throw new Error(`HTTP error! status: ${res.status}`);
    }
    return await res.json();
  } catch (err) {
    if (options.method && options.method !== "GET") throw err;
    return fallbackData;
  }
}

export const RetailEyeAPI = {
  // System Status
  async getStatus() {
    return safeFetch('/status', {
      status: 'Online',
      store: INITIAL_STORE_INFO,
      cameras_count: INITIAL_CAMERAS.length,
      active_alerts_count: INITIAL_ALERTS.filter(a => a.status === 'active').length,
      edge_engine: {
        fps: 29.4,
        latency_ms: 16.2,
        model: 'YOLO11n-Retail (CPU)',
        tracker: 'BoT-SORT'
      }
    });
  },

  // Real-Time Video Processing & Tracking Analytics
  async getCurrentAnalytics(options = {}) {
    return safeFetch('/analytics/current', {
      current_customers: 0,
      active_tracks: 0,
      unique_tracks_seen: 0,
      processing_fps: 0.0,
      video_status: 'offline', stream_fps: 0, error_message: null
    }, options);
  },

  // Dashboard Overview
  async getDashboardOverview() {
    return safeFetch('/dashboard/overview', INITIAL_DASHBOARD_DATA);
  },

  // Cameras
  async getCameras() {
    return safeFetch('/cameras', INITIAL_CAMERAS);
  },

  // Shopper Analytics
  async getShopperAnalytics(timeframe = 'today') {
    return safeFetch(`/analytics?timeframe=${timeframe}`, {
      kpis: {
        total_footfall: 1482,
        current_occupancy: 38,
        avg_dwell_time: "14.2 min",
        peak_zone: "Aisle 1 (Groceries)"
      },
      hourly_footfall: INITIAL_DASHBOARD_DATA.footfall_trend,
      zone_distribution: INITIAL_DASHBOARD_DATA.zones,
      heatmap: [
        { id: "zone_ent", name: "Main Entrance", x: 8, y: 68, width: 26, height: 26, intensity: 0.85, label: "Entrance Foyer" },
        { id: "zone_a1", name: "Aisle 1 (Produce & Groceries)", x: 8, y: 12, width: 38, height: 48, intensity: 0.95, label: "Aisle 1 - Groceries" },
        { id: "zone_a2", name: "Aisle 2 (Dairy & Beverages)", x: 54, y: 12, width: 38, height: 32, intensity: 0.72, label: "Aisle 2 - Dairy" },
        { id: "zone_a3", name: "Aisle 3 (Household & Essentials)", x: 54, y: 48, width: 38, height: 24, intensity: 0.42, label: "Aisle 3 - Cleaning" },
        { id: "zone_chk", name: "Checkout Counters 1-4", x: 42, y: 76, width: 50, height: 18, intensity: 0.78, label: "Checkout Lanes" }
      ]
    });
  },

  // Inventory
  async getInventory() {
    const total = INITIAL_INVENTORY_ITEMS.length;
    const low = INITIAL_INVENTORY_ITEMS.filter(i => i.status === 'low_stock').length;
    const out = INITIAL_INVENTORY_ITEMS.filter(i => i.status === 'out_of_stock').length;
    const normal = total - low - out;
    const avail = Math.round(((normal + low * 0.5) / total) * 100);

    return safeFetch('/inventory', {
      kpis: {
        total_monitored: total,
        low_stock: low,
        out_of_stock: out,
        shelf_availability: `${avail}%`
      },
      items: INITIAL_INVENTORY_ITEMS,
      monitored_shelves: [
        {
          id: "shelf_a",
          name: "Shelf Rack A — Aisle 1 (Breakfast Grains & Condiments)",
          camera: "Camera 2 — Aisle",
          tiers: [
            { tier: "Tier 1 (Top)", product: "Crispy Oat Crunch Cereal 400g", status: "normal", count: 14, capacity: 16, box_color: "#10b981" },
            { tier: "Tier 2 (Eye-Level)", product: "Italian Fusilli Durum Pasta 500g", status: "normal", count: 11, capacity: 12, box_color: "#10b981" },
            { tier: "Tier 3 (Middle)", product: "Cold Pressed Olive Oil 500ml", status: "out_of_stock", count: 0, capacity: 8, box_color: "#ef4444" }
          ]
        },
        {
          id: "shelf_b",
          name: "Shelf Rack B — Aisle 2 (Dairy & Healthy Spreads)",
          camera: "Camera 2 — Aisle",
          tiers: [
            { tier: "Tier 1 (Top)", product: "Sparkling Mineral Water 750ml", status: "normal", count: 18, capacity: 20, box_color: "#10b981" },
            { tier: "Tier 2 (Eye-Level)", product: "Organic Farm Whole Milk 1L", status: "low_stock", count: 2, capacity: 12, box_color: "#f59e0b" },
            { tier: "Tier 3 (Middle)", product: "Organic Roasted Almond Butter 250g", status: "low_stock", count: 1, capacity: 8, box_color: "#f59e0b" }
          ]
        }
      ]
    });
  },

  async acknowledgeInventory(itemId) {
    return safeFetch(`/inventory/${itemId}/acknowledge`, { success: true }, { method: 'POST' });
  },

  // Queue
  async getQueueData() {
    return safeFetch('/queue', {
      kpis: {
        total_in_queue: 5,
        avg_wait_time: "2.3 min",
        longest_queue: "3 people (Counter 2)",
        active_counters: "3 of 4 active"
      },
      counters: [
        { counter_name: "Counter 1 (Express Checkout)", queue_length: 1, avg_wait_time_sec: 75, status: "normal", active: 1 },
        { counter_name: "Counter 2 (Standard Lane)", queue_length: 3, avg_wait_time_sec: 210, status: "moderate", active: 1 },
        { counter_name: "Counter 3 (Card / Digital Pay)", queue_length: 1, avg_wait_time_sec: 60, status: "normal", active: 1 },
        { counter_name: "Counter 4 (Customer Service)", queue_length: 0, avg_wait_time_sec: 0, status: "normal", active: 0 }
      ],
      timeline: [
        { time: "12:00", counter_1: 1, counter_2: 2, counter_3: 1, threshold: 4 },
        { time: "13:00", counter_1: 2, counter_2: 3, counter_3: 1, threshold: 4 },
        { time: "14:00", counter_1: 1, counter_2: 1, counter_3: 0, threshold: 4 },
        { time: "15:00", counter_1: 2, counter_2: 2, counter_3: 1, threshold: 4 },
        { time: "16:00", counter_1: 1, counter_2: 4, counter_3: 2, threshold: 4 },
        { time: "16:30", counter_1: 1, counter_2: 3, counter_3: 1, threshold: 4 },
      ],
      threshold: 4,
      recommendation: "Recommendation: Counter 2 queue is at 3 persons. Keep Counter 2 open; Counter 1 wait time is optimal (< 2 min)."
    });
  },

  // Alerts
  async getAlerts() {
    return safeFetch('/alerts', {
      counts: {
        all: INITIAL_ALERTS.length,
        active: INITIAL_ALERTS.filter(a => a.status === 'active').length,
        inventory: INITIAL_ALERTS.filter(a => a.category === 'inventory').length,
        queue: INITIAL_ALERTS.filter(a => a.category === 'queue').length,
        occupancy: INITIAL_ALERTS.filter(a => a.category === 'occupancy').length,
        system: INITIAL_ALERTS.filter(a => a.category === 'system').length,
      },
      alerts: INITIAL_ALERTS
    });
  },

  async resolveAlert(alertId) {
    return safeFetch(`/alerts/${alertId}/resolve`, { success: true }, { method: 'POST' });
  },

  // Reports
  async getReports(timeRange = 'today') {
    return safeFetch(`/reports?time_range=${timeRange}`, {
      summary: {
        range: timeRange,
        total_footfall: timeRange === 'today' ? 1482 : (timeRange === '7d' ? 9840 : 42150),
        avg_dwell_time: "14.2 min",
        peak_hour: "18:00 - 19:00 (290 shoppers)",
        queue_incidents: timeRange === 'today' ? 4 : 28,
        stock_depletions: timeRange === 'today' ? 3 : 19,
        busiest_zone: "Aisle 1 — Groceries & Snacks (26% traffic)"
      },
      daily_breakdown: [
        { day: "Mon", footfall: 1280, avg_wait: 2.1, stock_alerts: 3 },
        { day: "Tue", footfall: 1340, avg_wait: 2.4, stock_alerts: 2 },
        { day: "Wed", footfall: 1410, avg_wait: 2.0, stock_alerts: 4 },
        { day: "Thu (Today)", footfall: 1482, avg_wait: 2.3, stock_alerts: 3 },
        { day: "Fri", footfall: 1720, avg_wait: 3.1, stock_alerts: 6 },
        { day: "Sat", footfall: 2150, avg_wait: 3.8, stock_alerts: 8 },
        { day: "Sun", footfall: 1890, avg_wait: 3.4, stock_alerts: 5 },
      ],
      dwell_by_zone: [
        { zone: "Aisle 1 (Groceries)", mins: 16.4 },
        { zone: "Aisle 2 (Beverages)", mins: 11.2 },
        { zone: "Aisle 3 (Household)", mins: 8.5 },
        { zone: "Checkout Area", mins: 4.3 },
        { zone: "Entrance Foyer", mins: 2.1 },
      ]
    });
  },

  // Settings
  async getSettings() {
    return safeFetch('/settings', INITIAL_SETTINGS);
  },

  async updateSettings(settings) {
    return safeFetch('/settings', { success: true }, {
      method: 'POST',
      body: JSON.stringify(settings)
    });
  },

  // Database & Live Camera Feeds
  async getDatabaseTables() {
    return safeFetch('/database/tables', { tables: [] });
  },

  async queryDatabaseTable(tableName, params = {}) {
    const query = new URLSearchParams(params).toString();
    return safeFetch(`/database/${tableName}${query ? '?' + query : ''}`, {
      table: tableName,
      total_records: 0,
      records: []
    });
  },

  async getLiveStreamEvent() {
    return safeFetch('/database/live-stream', null);
  },

  // Dynamic Gemini AI Recommendations & Insights
  async getAiRecommendations(refresh = false) {
    return safeFetch(`/ai/recommendations${refresh ? '?refresh=true' : ''}`, {
      success: true,
      source: 'fallback',
      recommendations: []
    });
  },

  async getAiDatabaseInsight() {
    const cal = getRealtimeCalendarSnapshot();
    const active = cal.todayFestival || cal.nextFestival;
    return safeFetch('/ai/database-insight', {
      upcoming_festival: `${active.shortName} (${active.shortDateLabel})`,
      banner_text: `By analyzing the Date, Time, and Festival columns across these camera tables for ${cal.formattedDate}, our machine learning pipeline forecasts elevated demand ahead of ${active.shortName} (${active.shortDateLabel}) alongside peak evening checkout lines exceeding 4 shoppers. Restock recommendations and cashier allocations have been automatically fed into your Shopper Analytics, Inventory Insights, and Queue Monitoring dashboards.`
    });
  }
};
