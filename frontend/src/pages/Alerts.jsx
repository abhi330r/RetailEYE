import React, { useState } from 'react';
import {
  AlertTriangle,
  AlertCircle,
  Info,
  CheckCircle2,
  Search,
  Filter,
  Check,
  Camera,
  RotateCcw,
  ShieldAlert,
  Boxes,
  Users2,
  Activity,
  Cpu
} from 'lucide-react';

export default function Alerts({
  alerts = [],
  onResolveAlert,
  onNavigateToCamera
}) {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedSeverity, setSelectedSeverity] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Category config
  const categories = [
    { id: 'all', label: 'All Alerts', icon: AlertTriangle },
    { id: 'security', label: 'Theft & Shoplifting', icon: ShieldAlert },
    { id: 'hazard', label: 'Floor Hazards', icon: AlertCircle },
    { id: 'inventory', label: 'Inventory', icon: Boxes },
    { id: 'queue', label: 'Queue', icon: Users2 },
    { id: 'occupancy', label: 'Occupancy', icon: Activity },
    { id: 'system', label: 'System', icon: Cpu },
  ];

  const filteredAlerts = alerts.filter(alt => {
    const matchesCat = selectedCategory === 'all' || alt.category === selectedCategory;
    const matchesSev = selectedSeverity === 'all' || alt.severity === selectedSeverity;
    const matchesStat = selectedStatus === 'all' || alt.status === selectedStatus;
    const matchesSearch = alt.alert_type.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          alt.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          alt.location.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSev && matchesStat && matchesSearch;
  });

  const activeCount = alerts.filter(a => a.status === 'active').length;
  const criticalCount = alerts.filter(a => a.severity === 'critical' && a.status === 'active').length;

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-800">Centralized Store Alert Hub</h2>
            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-700">
              {activeCount} Active
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Automated alerts triggered by visual inference across inventory, queues, and store capacity.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 text-xs">
            <span className="text-slate-500">Critical Priority:</span>
            <span className="font-bold text-rose-600 font-mono">{criticalCount} Pending</span>
          </div>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {categories.map((cat) => {
          const Icon = cat.icon;
          const isSelected = selectedCategory === cat.id;
          const count = cat.id === 'all' ? alerts.length : alerts.filter(a => a.category === cat.id).length;

          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer border shrink-0 ${
                isSelected
                  ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{cat.label}</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
              }`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search & Secondary Filter Controls */}
      <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            placeholder="Search alerts, locations, description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          />
        </div>

        {/* Severity & Status filters */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Status */}
          <div className="flex items-center p-1 bg-slate-100 rounded-lg text-xs font-semibold">
            {['all', 'active', 'resolved'].map((st) => (
              <button
                key={st}
                onClick={() => setSelectedStatus(st)}
                className={`px-3 py-1 rounded-md transition cursor-pointer capitalize ${
                  selectedStatus === st ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {/* Severity */}
          <select
            value={selectedSeverity}
            onChange={(e) => setSelectedSeverity(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:border-blue-500 cursor-pointer"
          >
            <option value="all">All Severities</option>
            <option value="critical">Critical Only</option>
            <option value="warning">Warning Only</option>
            <option value="info">Info Only</option>
          </select>
        </div>
      </div>

      {/* Alerts List */}
      <div className="space-y-3">
        {filteredAlerts.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-xs">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
            <h4 className="font-bold text-slate-800 text-base">No Matching Alerts</h4>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
              All store conditions in this category are operating normally within specified thresholds.
            </p>
          </div>
        ) : (
          filteredAlerts.map((alt) => {
            const isResolved = alt.status === 'resolved';
            const isCritical = alt.severity === 'critical';
            const isWarning = alt.severity === 'warning';

            return (
              <div
                key={alt.id}
                className={`bg-white rounded-xl border p-4.5 transition-all shadow-xs ${
                  isResolved
                    ? 'border-slate-200 opacity-60 bg-slate-50/50'
                    : isCritical
                    ? 'border-red-300 bg-red-50/15'
                    : isWarning
                    ? 'border-amber-300 bg-amber-50/15'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  {/* Left: Badges & Description */}
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Category Badge */}
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                        {alt.category}
                      </span>

                      {/* Severity Badge */}
                      <span
                        className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full flex items-center gap-1 ${
                          isCritical
                            ? 'bg-rose-100 text-rose-800 border border-rose-200'
                            : isWarning
                            ? 'bg-amber-100 text-amber-800 border border-amber-200'
                            : 'bg-blue-100 text-blue-800 border border-blue-200'
                        }`}
                      >
                        {isCritical && <AlertCircle className="w-2.5 h-2.5" />}
                        {isWarning && <AlertTriangle className="w-2.5 h-2.5" />}
                        {!isCritical && !isWarning && <Info className="w-2.5 h-2.5" />}
                        <span>{alt.severity}</span>
                      </span>

                      {/* Status Badge */}
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                          isResolved
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-rose-50 text-rose-600 border border-rose-200'
                        }`}
                      >
                        {alt.status}
                      </span>

                      {/* Location & Time */}
                      <span className="text-xs text-slate-400">•</span>
                      <span className="text-xs font-semibold text-slate-700">{alt.location}</span>
                      <span className="text-xs text-slate-400">•</span>
                      <span className="text-xs text-slate-400 font-mono">{alt.elapsed || alt.timestamp}</span>
                    </div>

                    <h4 className="font-bold text-sm text-slate-900">{alt.alert_type}</h4>
                    <p className="text-xs text-slate-600 leading-relaxed">{alt.description}</p>
                  </div>

                  {/* Right Actions */}
                  <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                    {alt.camera_id && (
                      <button
                        onClick={() => onNavigateToCamera && onNavigateToCamera(alt.camera_id)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-medium text-slate-700 transition cursor-pointer flex items-center gap-1.5"
                        title="View CCTV Feed"
                      >
                        <Camera className="w-3.5 h-3.5 text-blue-600" />
                        <span>Feed</span>
                      </button>
                    )}

                    {!isResolved ? (
                      <button
                        onClick={() => onResolveAlert && onResolveAlert(alt.id)}
                        className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition cursor-pointer shadow-xs flex items-center gap-1.5"
                      >
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                        <span>Mark as Resolved</span>
                      </button>
                    ) : (
                      <span className="text-xs font-medium text-emerald-600 flex items-center gap-1 px-3 py-1.5 bg-emerald-50 rounded-lg border border-emerald-100">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Resolved</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
