import React, { useState } from 'react';
import {
  Users,
  Footprints,
  Clock,
  Users2,
  PackageMinus,
  ArrowRight,
  TrendingUp,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  Activity,
  Layers,
  ShoppingBag,
  ExternalLink,
  Cpu
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend
} from 'recharts';

import KpiCard from '../components/common/KpiCard';
import CameraFeedCanvas from '../components/common/CameraFeedCanvas';

export default function Dashboard({
  dashboardData,
  onNavigate,
  selectedCamera = 'cam_01',
  setSelectedCamera,
  realtimeAnalytics = null
}) {
  const [trendFilter, setTrendFilter] = useState('both'); // 'today', 'yesterday', 'both'

  const kpis = dashboardData?.kpis || {};
  const trendData = dashboardData?.footfall_trend || [];
  const zones = dashboardData?.zones || [];
  const queueStatus = dashboardData?.queue_status || {};
  const inventorySummary = dashboardData?.inventory_summary || {};
  const recentAlerts = dashboardData?.recent_alerts || [];

  const currentCount = realtimeAnalytics?.current_customers ?? (kpis.current_customers?.value || 0);
  const uniqueSeen = realtimeAnalytics?.unique_tracks_seen ?? 0;
  const activeTracks = realtimeAnalytics?.active_tracks ?? 0;
  const fpsValue = realtimeAnalytics?.processing_fps ?? 0.0;
  const videoStatus = (realtimeAnalytics?.video_status || 'PROCESSING').toUpperCase();
  const isVideoProcessing = realtimeAnalytics?.video_status === 'processing';

  return (
    <div className="space-y-6">
      {/* 1. TOP KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <KpiCard
          title="Current Customers"
          value={currentCount}
          change={isVideoProcessing ? `${activeTracks} active tracks` : "Live Stream"}
          isPositive={true}
          subtext="Detected in current frame"
          icon={Users}
          accentColor="blue"
          onClick={() => onNavigate('live_view')}
        />
        <KpiCard
          title="Unique Tracks Seen"
          value={uniqueSeen}
          change="Session Total"
          isPositive={true}
          subtext="Distinct tracker IDs observed"
          icon={Footprints}
          accentColor="emerald"
          onClick={() => onNavigate('live_view')}
        />
        <KpiCard
          title="Active Tracks"
          value={activeTracks}
          change="BoT-SORT"
          isPositive={true}
          subtext="Tracked persons with valid IDs"
          icon={Users2}
          accentColor="indigo"
          onClick={() => onNavigate('live_view')}
        />
        <KpiCard
          title="Processing FPS"
          value={`${fpsValue} FPS`}
          change={fpsValue > 0 ? "Real-time AI" : "Standby"}
          isPositive={fpsValue > 0}
          subtext="Actual YOLO11n inference rate"
          icon={Activity}
          accentColor="amber"
          onClick={() => onNavigate('live_view')}
        />
        <KpiCard
          title="Video Status"
          value={videoStatus}
          change={isVideoProcessing ? "YOLO11n + BoT-SORT" : "Stopped"}
          isPositive={isVideoProcessing}
          subtext="Local edge video pipeline"
          icon={Cpu}
          accentColor={isVideoProcessing ? "emerald" : "rose"}
          onClick={() => onNavigate('live_view')}
        />
      </div>

      {/* 2. MAIN DASHBOARD GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (8 cols): Live Store View + Footfall Trend */}
        <div className="lg:col-span-8 space-y-6">
          {/* A. LIVE STORE VIEW */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-800 text-base">Live Store View</h3>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-blue-100 text-blue-700">
                  AI Edge Node #1
                </span>
                <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                  isVideoProcessing ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                }`}>
                  {videoStatus}
                </span>
              </div>
              <button
                onClick={() => onNavigate('live_view')}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer"
              >
                <span>Full CCTV Wall</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Live Camera with Bounding Boxes & BoT-SORT tracking */}
            <CameraFeedCanvas
              selectedCamera={selectedCamera}
              onSelectCamera={setSelectedCamera}
              height="h-72 sm:h-84 md:h-96"
              realtimeAnalytics={realtimeAnalytics}
            />
          </div>

          {/* B. FOOTFALL TREND */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-3 mb-4 border-b border-slate-100 gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-slate-800 text-base">Footfall Trend</h3>
                  <span className="text-xs text-slate-400 font-medium">Hourly Traffic Patterns</span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">Peak hour detected between 17:00 – 19:00 (Evening Rush)</p>
              </div>

              {/* Chart Filters */}
              <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-lg text-xs font-semibold">
                <button
                  onClick={() => setTrendFilter('both')}
                  className={`px-3 py-1 rounded-md transition cursor-pointer ${
                    trendFilter === 'both' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Both
                </button>
                <button
                  onClick={() => setTrendFilter('today')}
                  className={`px-3 py-1 rounded-md transition cursor-pointer ${
                    trendFilter === 'today' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Today Only
                </button>
                <button
                  onClick={() => setTrendFilter('yesterday')}
                  className={`px-3 py-1 rounded-md transition cursor-pointer ${
                    trendFilter === 'yesterday' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Yesterday
                </button>
              </div>
            </div>

            {/* Recharts Area Chart */}
            <div className="h-64 sm:h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorToday" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="colorYesterday" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="5%" stopColor="#94a3b8" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#94a3b8" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="hour" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderRadius: '8px',
                      border: '1px solid #334155',
                      color: '#fff',
                      fontSize: '12px'
                    }}
                  />
                  {(trendFilter === 'both' || trendFilter === 'today') && (
                    <Area
                      type="monotone"
                      dataKey="today"
                      stroke="#2563eb"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#colorToday)"
                      name="Today (Shoppers)"
                    />
                  )}
                  {(trendFilter === 'both' || trendFilter === 'yesterday') && (
                    <Area
                      type="monotone"
                      dataKey="yesterday"
                      stroke="#94a3b8"
                      strokeWidth={2}
                      strokeDasharray="4 4"
                      fillOpacity={1}
                      fill="url(#colorYesterday)"
                      name="Yesterday"
                    />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Right Column (4 cols): Area-wise, Queue, Inventory, Recent Alerts */}
        <div className="lg:col-span-4 space-y-6">
          {/* C. AREA-WISE FOOTFALL */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-800 text-sm">Area-Wise Footfall</h3>
              <button
                onClick={() => onNavigate('shopper_analytics')}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
              >
                Heatmap →
              </button>
            </div>
            <div className="space-y-3">
              {zones.map((zone, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">{zone.name}</span>
                    <span className="text-slate-500 font-mono">
                      {zone.visits || zone.footfall} visits ({zone.percentage || zone.traffic_share}%)
                    </span>
                  </div>
                  {/* Progress Bar */}
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${zone.percentage || zone.traffic_share}%`,
                        backgroundColor: zone.color || '#3b82f6'
                      }}
                    ></div>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span>Avg Dwell: {zone.dwell || `${zone.avg_dwell_time_mins} min`}</span>
                    <span className="font-semibold text-slate-500">{zone.level || zone.occupancy_level} Traffic</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* D. QUEUE STATUS */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-800 text-sm">Queue Status</h3>
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-700">
                  {queueStatus.status || "Moderate"}
                </span>
              </div>
              <button
                onClick={() => onNavigate('queue_analysis')}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
              >
                Details →
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 mb-3 text-center">
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                <span className="text-[11px] text-slate-500 block">Total Waiting</span>
                <span className="text-lg font-bold text-slate-800 font-mono">
                  {queueStatus.total_in_queue || 5} people
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                <span className="text-[11px] text-slate-500 block">Avg Wait Time</span>
                <span className="text-lg font-bold text-blue-600 font-mono">
                  {queueStatus.avg_wait || "2.3 min"}
                </span>
              </div>
            </div>

            {/* Counter Lanes List */}
            <div className="space-y-2">
              {(queueStatus.counters || [
                { name: "Counter 1 (Express)", count: 1, wait: "1.2 min", status: "normal" },
                { name: "Counter 2 (Standard)", count: 3, wait: "3.5 min", status: "moderate" },
                { name: "Counter 3 (Card Pay)", count: 1, wait: "1.0 min", status: "normal" }
              ]).map((c, idx) => (
                <div key={idx} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                  <span className="font-medium text-slate-700">{c.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-800">{c.count} in line</span>
                    <span className={`w-2 h-2 rounded-full ${c.status === 'moderate' ? 'bg-amber-500' : 'bg-emerald-500'}`}></span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* E. INVENTORY ALERTS */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-800 text-sm">Inventory Alerts</h3>
              <button
                onClick={() => onNavigate('inventory')}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
              >
                Shelves →
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 mb-3 text-center text-xs">
              <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-100">
                <span className="text-[10px] text-emerald-600 block uppercase font-bold">Normal</span>
                <span className="text-base font-extrabold text-emerald-700">
                  {inventorySummary.normal || 5}
                </span>
              </div>
              <div className="p-2 rounded-lg bg-amber-50 border border-amber-100">
                <span className="text-[10px] text-amber-600 block uppercase font-bold">Low Stock</span>
                <span className="text-base font-extrabold text-amber-700">
                  {inventorySummary.low_stock || 3}
                </span>
              </div>
              <div className="p-2 rounded-lg bg-rose-50 border border-rose-100">
                <span className="text-[10px] text-rose-600 block uppercase font-bold">Out Stock</span>
                <span className="text-base font-extrabold text-rose-700">
                  {inventorySummary.out_of_stock || 1}
                </span>
              </div>
            </div>

            {/* Quick alert items */}
            <div className="space-y-2 text-xs">
              <div className="p-2 rounded-lg bg-red-50/70 border border-red-200 flex items-center justify-between">
                <div>
                  <span className="font-bold text-red-900 block">Cold Pressed Olive Oil 500ml</span>
                  <span className="text-[10px] text-red-700">Shelf Tier 3 • 0 units left</span>
                </div>
                <span className="px-1.5 py-0.5 rounded bg-red-200 text-red-800 text-[10px] font-bold uppercase">
                  Empty
                </span>
              </div>
              <div className="p-2 rounded-lg bg-amber-50/70 border border-amber-200 flex items-center justify-between">
                <div>
                  <span className="font-bold text-amber-900 block">Whole Milk 1L</span>
                  <span className="text-[10px] text-amber-700">Dairy Rack • 2 units left</span>
                </div>
                <span className="px-1.5 py-0.5 rounded bg-amber-200 text-amber-800 text-[10px] font-bold uppercase">
                  Low
                </span>
              </div>
            </div>
          </div>

          {/* F. RECENT ALERTS STREAM */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
              <div className="flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-500" />
                <h3 className="font-bold text-slate-800 text-sm">Recent Alerts</h3>
              </div>
              <button
                onClick={() => onNavigate('alerts')}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
              >
                All Alerts →
              </button>
            </div>

            <div className="space-y-2.5">
              {(recentAlerts.length > 0 ? recentAlerts : [
                {
                  alert_type: "Out of Stock Detected",
                  description: "Cold Pressed Olive Oil is completely empty on Shelf Tier 3.",
                  timestamp: "16:22",
                  severity: "critical"
                },
                {
                  alert_type: "High Queue Alert",
                  description: "Counter 2 queue exceeded 3 people for > 3 minutes.",
                  timestamp: "16:15",
                  severity: "warning"
                },
                {
                  alert_type: "Store Occupancy Surge",
                  description: "Store occupancy crossed 35 people.",
                  timestamp: "15:45",
                  severity: "info"
                }
              ]).slice(0, 3).map((alt, idx) => (
                <div key={idx} className="p-2.5 rounded-lg border border-slate-100 bg-slate-50 text-xs">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-slate-800">{alt.alert_type}</span>
                    <span className="text-[10px] text-slate-400 font-mono">{alt.timestamp}</span>
                  </div>
                  <p className="text-slate-500 text-[11px] line-clamp-1">{alt.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
