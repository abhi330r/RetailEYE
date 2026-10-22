import React, { useState, useEffect } from 'react';
import {
  Bell,
  Store,
  ChevronDown,
  User,
  CheckCircle2,
  AlertTriangle,
  RotateCw,
  Sparkles
} from 'lucide-react';

export default function Topbar({
  pageTitle,
  activeAlertsCount = 4,
  alerts = [],
  onNavigateToAlerts,
  onRefreshData
}) {
  const [currentDateStr, setCurrentDateStr] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const [selectedStore, setSelectedStore] = useState('Main Store - Downtown');
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const options = {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      };
      setCurrentDateStr(now.toLocaleDateString('en-US', options));
    };
    updateTime();
    const interval = setInterval(updateTime, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleManualRefresh = () => {
    setIsRefreshing(true);
    if (onRefreshData) onRefreshData();
    setTimeout(() => setIsRefreshing(false), 600);
  };

  return (
    <header className="h-16 bg-white border-b border-slate-200/90 px-6 flex items-center justify-between sticky top-0 z-30 shadow-xs">
      {/* Page Title & Breadcrumb */}
      <div className="flex items-center gap-3">
        <h2 className="text-xl font-bold text-slate-800 tracking-tight">{pageTitle}</h2>
        <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
          Live Visual Feed
        </span>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-3">
        {/* Current Date & Time */}
        <div className="hidden lg:flex flex-col text-right">
          <span className="text-xs font-semibold text-slate-700">{currentDateStr}</span>
          <span className="text-[10px] text-slate-400 font-medium">Local Edge Synchronized</span>
        </div>

        <div className="h-6 w-px bg-slate-200 hidden lg:block mx-1"></div>

        {/* Store Selector */}
        <div className="relative">
          <button
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-slate-300 bg-slate-50 text-slate-700 text-xs font-semibold transition cursor-pointer"
            onClick={() => {}}
            title="Switch store branch"
          >
            <Store className="w-3.5 h-3.5 text-blue-600" />
            <span className="max-w-[140px] truncate">{selectedStore}</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>
        </div>

        {/* System Status Badge */}
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse-live"></span>
          <span className="hidden sm:inline">System:</span>
          <span>Online</span>
        </div>

        {/* Refresh button */}
        <button
          onClick={handleManualRefresh}
          className={`p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition cursor-pointer ${
            isRefreshing ? 'animate-spin text-blue-600' : ''
          }`}
          title="Refresh Data"
        >
          <RotateCw className="w-4 h-4" />
        </button>

        {/* Notifications Icon & Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 relative transition cursor-pointer"
            title="View Alerts"
          >
            <Bell className="w-4 h-4" />
            {activeAlertsCount > 0 && (
              <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-rose-500 rounded-full ring-2 ring-white"></span>
            )}
          </button>

          {/* Notifications Dropdown Panel */}
          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl shadow-xl border border-slate-200 overflow-hidden z-50">
              <div className="p-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-blue-600" />
                  <span className="font-bold text-sm text-slate-800">Recent Alerts</span>
                </div>
                <span className="text-xs px-2 py-0.5 rounded-full font-bold bg-rose-100 text-rose-700">
                  {activeAlertsCount} Active
                </span>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                {alerts.slice(0, 4).map((alt) => (
                  <div key={alt.id} className="p-3 hover:bg-slate-50 transition text-xs">
                    <div className="flex items-center justify-between mb-1">
                      <span className={`font-semibold px-1.5 py-0.5 rounded text-[10px] uppercase ${
                        alt.severity === 'critical' ? 'bg-red-100 text-red-700' :
                        alt.severity === 'warning' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'
                      }`}>
                        {alt.category}
                      </span>
                      <span className="text-slate-400 text-[10px]">{alt.elapsed || alt.timestamp}</span>
                    </div>
                    <p className="font-medium text-slate-800">{alt.alert_type}</p>
                    <p className="text-slate-500 line-clamp-1 mt-0.5">{alt.description}</p>
                  </div>
                ))}
              </div>
              <div className="p-2.5 bg-slate-50 border-t border-slate-100 text-center">
                <button
                  onClick={() => {
                    setShowNotifications(false);
                    if (onNavigateToAlerts) onNavigateToAlerts();
                  }}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                >
                  View All Alerts Center →
                </button>
              </div>
            </div>
          )}
        </div>

        {/* User / Profile Icon */}
        <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
          <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs ring-1 ring-blue-300">
            <User className="w-4 h-4" />
          </div>
          <div className="hidden xl:block text-left text-xs">
            <span className="font-bold text-slate-800 block leading-tight">Store Admin</span>
            <span className="text-slate-400 text-[10px]">Shopkeeper</span>
          </div>
        </div>
      </div>
    </header>
  );
}
