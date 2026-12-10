import React, { useState, useEffect } from 'react';
import { RetailEyeAPI } from '../services/api';
import { addDays, toLocalDateKey } from '../services/indianCalendarEngine';
import {
  FileSpreadsheet,
  Download,
  Printer,
  Calendar,
  Filter,
  CheckCircle2,
  TrendingUp,
  Footprints,
  Clock,
  Users2,
  PackageMinus,
  BarChart3,
  Sparkles
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Legend
} from 'recharts';

export default function Reports({ reportsData }) {
  const [dateFilter, setDateFilter] = useState('today');
  const [report, setReport] = useState(reportsData);
  const [reportError, setReportError] = useState('');
  useEffect(() => {
    let active = true;
    let timer;
    const refresh = async () => {
      const data = await RetailEyeAPI.getReports(dateFilter);
      if (active) { setReport(data); timer = setTimeout(refresh, 5000); }
    };
    refresh();
    return () => { active = false; clearTimeout(timer); };
  }, [dateFilter]);
  const [customStart, setCustomStart] = useState(() => toLocalDateKey(addDays(new Date(), -7)));
  const [customEnd, setCustomEnd] = useState(() => toLocalDateKey(new Date()));
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedTimestamp, setGeneratedTimestamp] = useState(() => new Date().toLocaleString());

  const summary = report?.summary || {
    range: dateFilter,
    total_footfall: dateFilter === 'today' ? 1482 : (dateFilter === '7d' ? 9840 : 42150),
    avg_dwell_time: "14.2 min",
    peak_hour: "18:00 - 19:00 (290 shoppers)",
    queue_incidents: dateFilter === 'today' ? 4 : 28,
    stock_depletions: dateFilter === 'today' ? 3 : 19,
    busiest_zone: "Aisle 1 — Groceries & Snacks (26% traffic)"
  };

  const dailyData = report?.daily_breakdown || [
    { day: "Mon", footfall: 1280, avg_wait: 2.1, stock_alerts: 3 },
    { day: "Tue", footfall: 1340, avg_wait: 2.4, stock_alerts: 2 },
    { day: "Wed", footfall: 1410, avg_wait: 2.0, stock_alerts: 4 },
    { day: "Thu (Today)", footfall: 1482, avg_wait: 2.3, stock_alerts: 3 },
    { day: "Fri", footfall: 1720, avg_wait: 3.1, stock_alerts: 6 },
    { day: "Sat", footfall: 2150, avg_wait: 3.8, stock_alerts: 8 },
    { day: "Sun", footfall: 1890, avg_wait: 3.4, stock_alerts: 5 },
  ];

  const dwellByZone = report?.dwell_by_zone || [
    { zone: "Aisle 1 (Groceries)", mins: 16.4 },
    { zone: "Aisle 2 (Dairy)", mins: 11.2 },
    { zone: "Aisle 3 (Household)", mins: 8.5 },
    { zone: "Checkout Area", mins: 4.3 },
    { zone: "Entrance Foyer", mins: 2.1 },
  ];

  const handleGenerateReport = async () => {
    setIsGenerating(true);
    setReportError('');
    try {
      setReport(await RetailEyeAPI.getReports(dateFilter));
      setGeneratedTimestamp(new Date().toLocaleString());
    } catch { setReportError('Report could not be loaded. Please retry.'); }
    finally { setIsGenerating(false); }
  };

  // Download real formatted CSV
  const handleExportCSV = () => {
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "RetailEye - Visual Retail Intelligence Report\n";
    csvContent += `Generated At,${generatedTimestamp}\n`;
    csvContent += `Reporting Range,${dateFilter.toUpperCase()}\n\n`;

    csvContent += "EXECUTIVE SUMMARY\n";
    csvContent += `Total Footfall,${summary.total_footfall}\n`;
    csvContent += `Average Dwell Time,${summary.avg_dwell_time}\n`;
    csvContent += `Peak Rush Window,${summary.peak_hour}\n`;
    csvContent += `Queue Delay Breaches,${summary.queue_incidents}\n`;
    csvContent += `Stock Depletion Events,${summary.stock_depletions}\n`;
    csvContent += `Highest Traffic Zone,${summary.busiest_zone}\n\n`;

    csvContent += "DAILY BREAKDOWN\n";
    csvContent += "Day,Footfall,Average Wait Time (Min),Shelf Alerts\n";
    dailyData.forEach(row => {
      csvContent += `${row.day},${row.footfall},${row.avg_wait},${row.stock_alerts}\n`;
    });

    const encodedUri = "data:text/csv;charset=utf-8," + encodeURIComponent(csvContent.replace("data:text/csv;charset=utf-8,", ""));
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `RetailEye_Intelligence_Report_${dateFilter}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Browser print / PDF export
  const handlePrintPDF = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {reportError && <p role="alert">{reportError}</p>}
      {/* Top Header & Actions */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-800">Retail Intelligence Reports</h2>
            <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-blue-50 text-blue-700 border border-blue-200">
              Aggregated Analytics
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Compiled footfall, customer dwell, queue service levels, and shelf health metrics.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleGenerateReport}
            className={`px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition cursor-pointer flex items-center gap-1.5 ${
              isGenerating ? 'opacity-80' : ''
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isGenerating ? 'Computing Metrics...' : 'Generate Report'}</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="px-3.5 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition cursor-pointer flex items-center gap-1.5"
            title="Download CSV Spreadsheet"
          >
            <Download className="w-3.5 h-3.5 text-blue-600" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={handlePrintPDF}
            className="px-3.5 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition cursor-pointer flex items-center gap-1.5"
            title="Print or Save as PDF"
          >
            <Printer className="w-3.5 h-3.5 text-slate-600" />
            <span>Print / PDF</span>
          </button>
        </div>
      </div>

      {/* Date Range Selector Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-lg text-xs font-semibold w-full sm:w-auto">
          {[
            { id: 'today', label: 'Today' },
            { id: '7d', label: 'Last 7 Days' },
            { id: '30d', label: 'Last 30 Days' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setDateFilter(tab.id)}
              className={`px-3 py-1.5 rounded-md transition cursor-pointer ${
                dateFilter === tab.id
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {dateFilter === 'custom' && (
          <div className="flex items-center gap-2 text-xs">
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="px-2 py-1 rounded border border-slate-200 text-slate-700"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="px-2 py-1 rounded border border-slate-200 text-slate-700"
            />
          </div>
        )}

        <span className="text-xs text-slate-400 font-mono">
          Last compiled: {generatedTimestamp}
        </span>
      </div>

      {/* Executive Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-xs">
          <span className="text-xs text-slate-500 block font-semibold uppercase">Total Shoppers</span>
          <span className="text-2xl font-bold text-slate-900 font-mono mt-1 block">
            {summary.total_footfall.toLocaleString()}
          </span>
          <span className="text-[11px] text-emerald-600 font-semibold">+8.4% growth</span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-xs">
          <span className="text-xs text-slate-500 block font-semibold uppercase">Average Dwell</span>
          <span className="text-2xl font-bold text-slate-900 font-mono mt-1 block">
            {summary.avg_dwell_time}
          </span>
          <span className="text-[11px] text-slate-400 font-semibold">Store-wide avg</span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-xs">
          <span className="text-xs text-slate-500 block font-semibold uppercase">Peak Rush Window</span>
          <span className="text-base font-bold text-blue-600 font-mono mt-1.5 block">
            18:00 – 19:00
          </span>
          <span className="text-[11px] text-slate-400 font-semibold">290 peak shoppers</span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-xs">
          <span className="text-xs text-slate-500 block font-semibold uppercase">Queue Delays</span>
          <span className="text-2xl font-bold text-amber-600 font-mono mt-1 block">
            {summary.queue_incidents}
          </span>
          <span className="text-[11px] text-amber-700 font-semibold">&gt; 3 min wait events</span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-xs">
          <span className="text-xs text-slate-500 block font-semibold uppercase">Shelf Voids</span>
          <span className="text-2xl font-bold text-rose-600 font-mono mt-1 block">
            {summary.stock_depletions}
          </span>
          <span className="text-[11px] text-rose-700 font-semibold">Empty shelf alerts</span>
        </div>
      </div>

      {/* Charts: Footfall Report + Dwell Time Report */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Footfall Trend Over Period */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-slate-800 text-sm">Footfall Trend ({dateFilter.toUpperCase()})</h3>
              <p className="text-xs text-slate-500">Day-by-day customer volumes</p>
            </div>
            <span className="text-xs font-mono font-semibold text-blue-600">Peak: Saturday</span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="day" stroke="#94a3b8" fontSize={11} tickLine={false} />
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
                <Bar dataKey="footfall" fill="#2563eb" radius={[4, 4, 0, 0]} name="Footfall" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Dwell Time Report */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-slate-800 text-sm">Department Dwell-Time Report</h3>
              <p className="text-xs text-slate-500">Minutes spent per shopper per zone</p>
            </div>
            <span className="text-xs font-mono font-semibold text-emerald-600">Aisle 1 Leader</span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dwellByZone} layout="vertical" margin={{ top: 10, right: 20, left: 40, bottom: 0 }}>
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
                  formatter={(val) => [`${val} mins`, 'Avg Duration']}
                />
                <Bar dataKey="mins" fill="#10b981" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Daily Data Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100">
          <h3 className="font-bold text-slate-800 text-sm">Weekly Daily Summary Table</h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 font-semibold uppercase text-[10px]">
              <tr>
                <th className="py-3 px-4">Day</th>
                <th className="py-3 px-4">Footfall Entries</th>
                <th className="py-3 px-4">Average Wait Time</th>
                <th className="py-3 px-4">Shelf Stock Alerts</th>
                <th className="py-3 px-4">Traffic Level</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {dailyData.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50 transition">
                  <td className="py-3 px-4 font-bold text-slate-800">{row.day}</td>
                  <td className="py-3 px-4 font-mono font-semibold text-slate-800">
                    {row.footfall.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 font-mono text-blue-600 font-medium">
                    {row.avg_wait} min
                  </td>
                  <td className="py-3 px-4 font-mono text-amber-600 font-medium">
                    {row.stock_alerts} incidents
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        row.footfall > 1800
                          ? 'bg-rose-100 text-rose-700'
                          : row.footfall > 1400
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {row.footfall > 1800 ? 'High' : row.footfall > 1400 ? 'Moderate' : 'Normal'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
