import React, { useMemo, useState } from 'react';
import {
  Users2,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Tv,
  ArrowUpRight,
  ShieldAlert,
  Sliders,
  Sparkles,
  Zap,
  Info
} from 'lucide-react';
import { getRealtimeCalendarSnapshot } from '../services/indianCalendarEngine';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ReferenceLine
} from 'recharts';

import KpiCard from '../components/common/KpiCard';
import CameraFeedCanvas from '../components/common/CameraFeedCanvas';

export default function QueueAnalysis({ queueData }) {
  const thresholdLimit = queueData?.threshold ?? 4;
  const calendar = useMemo(() => getRealtimeCalendarSnapshot(), []);
  const activeFest = calendar.todayFestival || calendar.nextFestival;
  const aiRec = queueData?.ai_recommendation;
  const targetFestLabel = aiRec?.target_festival
    || `${activeFest.shortName} (${activeFest.shortDateLabel})`;
  const countersNeeded = aiRec?.counters_needed ?? calendar.todayOperations.countersNeeded;
  const employeesNeeded = aiRec?.employees_needed ?? calendar.todayOperations.employeesNeeded;
  const peakCounters = activeFest.operationalPlan.countersNeeded;
  const peakEmployees = activeFest.operationalPlan.employeesNeeded;

  const kpis = queueData?.kpis || {
    total_in_queue: 5,
    avg_wait_time: "2.3 min",
    longest_queue: "3 people (Counter 2)",
    active_counters: "3 of 4 active"
  };

  const counters = queueData?.counters || [
    { counter_name: "Counter 1 (Express Checkout)", queue_length: 1, avg_wait_time_sec: 75, status: "normal", active: 1 },
    { counter_name: "Counter 2 (Standard Lane)", queue_length: 3, avg_wait_time_sec: 210, status: "moderate", active: 1 },
    { counter_name: "Counter 3 (Card / Digital Pay)", queue_length: 1, avg_wait_time_sec: 60, status: "normal", active: 1 },
    { counter_name: "Counter 4 (Customer Service / Overflow)", queue_length: 0, avg_wait_time_sec: 0, status: "normal", active: 0 }
  ];

  const timeline = queueData?.timeline || [
    { time: "12:00", counter_1: 1, counter_2: 2, counter_3: 1 },
    { time: "13:00", counter_1: 2, counter_2: 3, counter_3: 1 },
    { time: "14:00", counter_1: 1, counter_2: 1, counter_3: 0 },
    { time: "15:00", counter_1: 2, counter_2: 2, counter_3: 1 },
    { time: "16:00", counter_1: 1, counter_2: 4, counter_3: 2 },
    { time: "16:30", counter_1: 1, counter_2: 3, counter_3: 1 }
  ];

  const hasHighQueue = counters.some(c => c.queue_length >= thresholdLimit);

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-800">Queue Intelligence</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Automated cashier queue length monitoring, waiting time prediction, and bottleneck alerts.
          </p>
        </div>

        {/* Threshold Adjustment Indicator */}
        <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 text-xs">
          <Sliders className="w-3.5 h-3.5 text-blue-600" />
          <span className="text-slate-600 font-medium">Alert Threshold:</span>
          <span className="font-bold font-mono text-slate-800">&gt; {thresholdLimit} persons</span>
        </div>
      </div>

      {/* AI Festive Queue Mitigation Card */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white rounded-xl p-5 shadow-sm border border-blue-800">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-blue-500/20 rounded-lg text-amber-300 mt-0.5">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-300 bg-amber-500/10 px-2.5 py-0.5 rounded border border-amber-400/20">
                  AI Festive Bottleneck & Cashier Flow Forecast
                </span>
                <span className="text-xs text-slate-300">Target Festival: {targetFestLabel}</span>
              </div>
              <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-2 py-0.5 rounded">
                -1.8m Wait Reduction
              </span>
            </div>
            <p className="text-sm text-slate-200 mt-2 leading-relaxed">
              <strong>Camera Time-Series Analysis:</strong> {aiRec?.message || `Ahead of ${targetFestLabel} (${calendar.ritu.name}), evening rush hours (5:30 PM - 8:30 PM) with larger shopping baskets cause Counter 2 (Standard Lane) queues to breach the ${thresholdLimit}-person threshold, averaging 6.2 minutes wait time.`}
            </p>
            <div className="mt-3 flex items-center gap-4 text-xs font-medium text-slate-300 flex-wrap">
              <span className="flex items-center gap-1.5 text-amber-300">
                <Zap className="w-4 h-4" /> Recommended Action ({calendar.formattedDate}): Keep {countersNeeded} of 4 Counters &amp; {employeesNeeded} Employees active (Scale to {peakCounters} Counters &amp; {peakEmployees} Employees on {activeFest.shortDateLabel})
              </span>
              <span className="flex items-center gap-1.5 text-blue-300">
                <CheckCircle2 className="w-4 h-4" /> Expected Impact: {aiRec?.expected_saving || 'Average queue wait drops to under 2.5 minutes'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="People in Queue"
          value={kpis.total_in_queue || 5}
          change="Across all lanes"
          isPositive={true}
          subtext="Total customers waiting"
          icon={Users2}
          accentColor="blue"
        />
        <KpiCard
          title="Average Waiting Time"
          value={kpis.avg_wait_time || "2.3 min"}
          change="Optimal &lt; 3.0 min"
          isPositive={true}
          subtext="Estimated service wait"
          icon={Clock}
          accentColor="indigo"
        />
        <KpiCard
          title="Longest Queue"
          value={kpis.longest_queue?.split(' ')[0] || "3"}
          change={kpis.longest_queue || "Counter 2"}
          isPositive={false}
          subtext="Current maximum wait line"
          icon={AlertTriangle}
          accentColor="amber"
        />
        <KpiCard
          title="Active Counters"
          value={kpis.active_counters || "3 of 4"}
          change="1 standby lane"
          isPositive={true}
          subtext="Manned cashier stations"
          icon={CheckCircle2}
          accentColor="emerald"
        />
      </div>

      {/* Dynamic Threshold Alert Notice Banner */}
      {hasHighQueue ? (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 flex items-start gap-3 shadow-xs">
          <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="text-xs">
            <h4 className="font-bold text-sm text-rose-800">Queue Capacity Threshold Exceeded!</h4>
            <p className="mt-0.5 leading-relaxed">
              One or more checkout lanes have exceeded the limit of {thresholdLimit} persons. <strong>Recommendation:</strong> Promptly open Counter 4 (Overflow / Standby) to restore checkout flow to under 2.5 minutes.
            </p>
          </div>
        </div>
      ) : (
        <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 text-amber-900 flex items-center justify-between text-xs shadow-xs">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>Queue Alert Status:</strong> Moderate wait time on Counter 2 (3 shoppers, ~3.5 min). Keep Counter 2 open; Counter 1 and 3 are moving rapidly.
            </span>
          </div>
          <span className="hidden md:inline-block px-2.5 py-1 rounded bg-amber-100 font-bold font-mono text-[11px] text-amber-800">
            NORMAL / MODERATE
          </span>
        </div>
      )}

      {/* Checkout Video Feed + Counter Status Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Checkout Camera (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Tv className="w-4 h-4 text-blue-600" />
              <h3 className="font-bold text-slate-800 text-sm">Checkout Camera 3 Feed</h3>
            </div>
            <span className="text-[10px] font-mono text-slate-500 font-semibold">Overhead Checkout ROI</span>
          </div>

          <CameraFeedCanvas
            selectedCamera="cam_03"
            height="h-72 sm:h-80"
            showControls={false}
          />
        </div>

        {/* Right: Counter Status Cards (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h3 className="font-bold text-slate-800 text-sm">Lane Status Breakdown</h3>
            <span className="text-xs text-slate-400 font-mono">4 Stations</span>
          </div>

          <div className="space-y-3">
            {counters.map((c, idx) => {
              const isClosed = c.active === 0;
              const isHigh = c.queue_length >= thresholdLimit;
              const isModerate = c.status === 'moderate' || c.queue_length >= 3;
              const waitMins = (c.avg_wait_time_sec / 60).toFixed(1);

              return (
                <div
                  key={idx}
                  className={`p-3.5 rounded-xl border transition ${
                    isClosed
                      ? 'bg-slate-50 border-slate-200 opacity-60'
                      : isHigh
                      ? 'bg-rose-50/50 border-rose-300'
                      : isModerate
                      ? 'bg-amber-50/50 border-amber-300'
                      : 'bg-emerald-50/40 border-emerald-200'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-bold text-slate-800 text-xs">{c.counter_name}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                        isClosed
                          ? 'bg-slate-200 text-slate-600'
                          : isHigh
                          ? 'bg-rose-200 text-rose-800'
                          : isModerate
                          ? 'bg-amber-200 text-amber-800'
                          : 'bg-emerald-200 text-emerald-800'
                      }`}
                    >
                      {isClosed ? 'Closed' : isHigh ? 'High' : isModerate ? 'Moderate' : 'Normal'}
                    </span>
                  </div>

                  {!isClosed ? (
                    <div className="grid grid-cols-2 gap-2 text-xs font-mono pt-1">
                      <div>
                        <span className="text-slate-400 text-[10px] block font-sans">Queue Length</span>
                        <span className="font-bold text-slate-800 text-sm">{c.queue_length} people</span>
                      </div>
                      <div>
                        <span className="text-slate-400 text-[10px] block font-sans">Est. Wait Time</span>
                        <span className="font-bold text-blue-600 text-sm">{waitMins} min</span>
                      </div>
                    </div>
                  ) : (
                    <div className="text-[11px] text-slate-400">
                      Standby Lane • Ready to open during peak rush
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Queue Length Chart Over Time */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-3 mb-4 border-b border-slate-100 gap-2">
          <div>
            <h3 className="font-bold text-slate-800 text-sm">Queue Length Over Time</h3>
            <p className="text-xs text-slate-500">Hourly queue fluctuations vs Alert Threshold line</p>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1.5 font-medium text-slate-600">
              <span className="w-3 h-0.5 bg-blue-600 inline-block"></span> Counter 1
            </span>
            <span className="flex items-center gap-1.5 font-medium text-slate-600">
              <span className="w-3 h-0.5 bg-amber-500 inline-block"></span> Counter 2
            </span>
            <span className="flex items-center gap-1.5 font-medium text-slate-600">
              <span className="w-3 h-0.5 bg-emerald-500 inline-block"></span> Counter 3
            </span>
            <span className="flex items-center gap-1.5 font-medium text-rose-600">
              <span className="w-3 h-0.5 bg-rose-500 inline-block border-b border-dashed"></span> Threshold ({thresholdLimit})
            </span>
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={timeline} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="time" stroke="#94a3b8" fontSize={11} tickLine={false} />
              <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} domain={[0, 6]} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderRadius: '8px',
                  border: '1px solid #334155',
                  color: '#fff',
                  fontSize: '12px'
                }}
              />
              <ReferenceLine y={thresholdLimit} stroke="#ef4444" strokeDasharray="4 4" label={{ value: `Alert limit (${thresholdLimit})`, fill: '#ef4444', fontSize: 10 }} />
              <Line type="monotone" dataKey="counter_1" stroke="#2563eb" strokeWidth={2} name="Counter 1" dot={{ r: 3 }} />
              <Line type="monotone" dataKey="counter_2" stroke="#f59e0b" strokeWidth={2.5} name="Counter 2" dot={{ r: 4 }} />
              <Line type="monotone" dataKey="counter_3" stroke="#10b981" strokeWidth={2} name="Counter 3" dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
