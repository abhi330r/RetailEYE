import React, { useMemo, useState } from 'react';
import {
  Footprints,
  Users,
  Clock,
  MapPin,
  Calendar,
  Filter,
  ShieldCheck,
  TrendingUp,
  BarChart2,
  PieChart as PieIcon,
  ChevronDown,
  Sparkles
} from 'lucide-react';
import { getRealtimeCalendarSnapshot } from '../services/indianCalendarEngine';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  Cell
} from 'recharts';

import KpiCard from '../components/common/KpiCard';
import StoreHeatmap from '../components/common/StoreHeatmap';

export default function ShopperAnalytics({ analyticsData }) {
  const [timeframe, setTimeframe] = useState('today');
  const calendar = useMemo(() => getRealtimeCalendarSnapshot(), []);
  const activeFest = calendar.todayFestival || calendar.nextFestival;
  const aiRec = analyticsData?.ai_recommendation;
  const targetFestLabel = aiRec?.target_festival
    || `${activeFest.shortName} (${activeFest.shortDateLabel})`;
  const countersNeeded = aiRec?.counters_needed ?? calendar.todayOperations.countersNeeded;
  const employeesNeeded = aiRec?.employees_needed ?? calendar.todayOperations.employeesNeeded;
  const peakCounters = activeFest.operationalPlan.countersNeeded;
  const peakEmployees = activeFest.operationalPlan.employeesNeeded;
  const bannerMessage = aiRec?.message
    || `Analysis of the camera footfall time-series indicates a +185% surge in Aisle 1 (Groceries & Staples) and Aisle 3 (Festive & Gifts) between 4:00 PM and 8:30 PM ahead of ${activeFest.shortName}. On ${calendar.formattedDate}, operate ${countersNeeded} counters with ${employeesNeeded} employees (scaling to ${peakCounters} counters & ${peakEmployees} employees on ${activeFest.shortDateLabel}).`;
  const bannerConfidence = aiRec?.confidence || '96.4%';
  const bannerImpact = aiRec?.impact || '+24% faster shopper flow';

  const kpis = analyticsData?.kpis || {
    total_footfall: 1482,
    current_occupancy: 38,
    avg_dwell_time: "14.2 min",
    peak_zone: "Aisle 1 (Groceries)"
  };

  const hourly = analyticsData?.hourly_footfall || [];
  const zoneDist = analyticsData?.zone_distribution || [];

  const zoneColors = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];

  const dwellData = [
    { zone: "Aisle 1 (Groceries)", dwell: 16.4, color: "#10b981" },
    { zone: "Aisle 2 (Dairy)", dwell: 11.2, color: "#f59e0b" },
    { zone: "Aisle 3 (Household)", dwell: 8.5, color: "#3b82f6" },
    { zone: "Checkout Area", dwell: 4.3, color: "#8b5cf6" },
    { zone: "Entrance Foyer", dwell: 2.1, color: "#64748b" }
  ];

  return (
    <div className="space-y-6">
      {/* Top Header & Timeframe Filter */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-800">Shopper Behavior & Traffic Analytics</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Anonymous customer movement patterns, dwell durations, and zone engagement.
          </p>
        </div>

        {/* Timeframe Buttons */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-lg text-xs font-semibold">
          <button
            onClick={() => setTimeframe('today')}
            className={`px-3 py-1.5 rounded-md transition cursor-pointer ${
              timeframe === 'today' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Today
          </button>
          <button
            onClick={() => setTimeframe('yesterday')}
            className={`px-3 py-1.5 rounded-md transition cursor-pointer ${
              timeframe === 'yesterday' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Yesterday
          </button>
          <button
            onClick={() => setTimeframe('7d')}
            className={`px-3 py-1.5 rounded-md transition cursor-pointer ${
              timeframe === '7d' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Last 7 Days
          </button>
        </div>
      </div>

      {/* AI Festive Footfall Recommendation Banner */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white rounded-xl p-5 shadow-sm border border-blue-800">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-blue-500/20 rounded-lg text-amber-300 mt-0.5">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-300 bg-amber-500/10 px-2.5 py-0.5 rounded border border-amber-400/20">
                  AI Time-Series Footfall Forecast
                </span>
                <span className="text-xs text-slate-300">Target Festival: {targetFestLabel}</span>
              </div>
              <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-2 py-0.5 rounded">
                {bannerConfidence} Model Confidence
              </span>
            </div>
            <p className="text-sm text-slate-200 mt-2 leading-relaxed">
              <strong>Camera Time-Series Finding:</strong> {bannerMessage}
            </p>
            <div className="mt-3 flex items-center gap-4 text-xs font-medium text-slate-300 flex-wrap">
              <span className="flex items-center gap-1.5 text-amber-300">
                <TrendingUp className="w-4 h-4" /> Staffing Plan ({calendar.formattedDate}): {countersNeeded} of 4 Counters &amp; {employeesNeeded} Employees ({peakCounters} Counters / {peakEmployees} Employees on {activeFest.shortDateLabel})
              </span>
              <span className="flex items-center gap-1.5 text-blue-300">
                <ShieldCheck className="w-4 h-4" /> Expected Impact: {bannerImpact}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Total Footfall"
          value={timeframe === 'today' ? "1,482" : (timeframe === 'yesterday' ? "1,368" : "9,840")}
          change="+8.4% vs prev"
          isPositive={true}
          subtext="Total store entries"
          icon={Footprints}
          accentColor="blue"
        />
        <KpiCard
          title="Current Occupancy"
          value={38}
          change="38 / 60 max"
          isPositive={true}
          subtext="Current customers inside"
          icon={Users}
          accentColor="emerald"
        />
        <KpiCard
          title="Average Dwell Time"
          value={kpis.avg_dwell_time || "14.2 min"}
          change="-1.2 min vs avg"
          isPositive={false}
          subtext="Average shopping duration"
          icon={Clock}
          accentColor="indigo"
        />
        <KpiCard
          title="Peak Zone"
          value={kpis.peak_zone || "Aisle 1 (Groceries)"}
          change="394 visits (26%)"
          isPositive={true}
          subtext="Highest foot traffic density"
          icon={MapPin}
          accentColor="amber"
        />
      </div>

      {/* Store Movement Heatmap Section */}
      <StoreHeatmap />

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Footfall by Hour */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-slate-800 text-sm">Footfall by Hour</h3>
              <p className="text-xs text-slate-500">Hourly store traffic comparison</p>
            </div>
            <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md border border-blue-200">
              Peak: 18:00
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={hourly} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="chartHourly" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0.0} />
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
                <Area
                  type="monotone"
                  dataKey="today"
                  stroke="#2563eb"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#chartHourly)"
                  name="Shoppers"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Zone-Wise Footfall */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-slate-800 text-sm">Zone-Wise Footfall</h3>
              <p className="text-xs text-slate-500">Distribution across major store sections</p>
            </div>
            <span className="text-xs font-mono text-slate-500 font-semibold">5 Monitored Zones</span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={zoneDist} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} tickLine={false} tickFormatter={(val) => val.split(' — ')[0]} />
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
                <Bar dataKey="visits" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Visits">
                  {zoneDist.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={zoneColors[index % zoneColors.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Dwell Time by Zone */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs lg:col-span-2">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-slate-800 text-sm">Dwell Time by Zone (Minutes)</h3>
              <p className="text-xs text-slate-500">Average time customers spend in each department</p>
            </div>
            <span className="text-xs font-mono font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
              Highest: Aisle 1 (16.4m)
            </span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dwellData} layout="vertical" margin={{ top: 5, right: 20, left: 40, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                <XAxis type="number" stroke="#94a3b8" fontSize={11} tickLine={false} unit="m" />
                <YAxis dataKey="zone" type="category" stroke="#64748b" fontSize={11} tickLine={false} width={130} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderRadius: '8px',
                    border: '1px solid #334155',
                    color: '#fff',
                    fontSize: '12px'
                  }}
                  formatter={(val) => [`${val} minutes`, 'Avg Dwell']}
                />
                <Bar dataKey="dwell" fill="#10b981" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Ethical AI & Privacy Commitment Notice */}
      <div className="bg-slate-900 text-slate-200 rounded-xl p-5 border border-slate-800 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/30">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-bold text-white text-sm">Privacy-First Edge Architecture</h4>
            <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
              RetailEye adheres to rigorous privacy standards. Bounding boxes track anonymous motion vectors only.
              The system strictly avoids: <strong>No facial recognition</strong>, <strong>No identity classification</strong>, <strong>No demographic or gender estimation</strong>, and <strong>No emotion detection</strong>.
            </p>
          </div>
        </div>
        <div className="shrink-0">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 text-xs font-mono font-semibold text-emerald-400 border border-slate-700">
            ✓ 100% Anonymous Analytics
          </span>
        </div>
      </div>
    </div>
  );
}
