import React from 'react';
import {
  LayoutDashboard,
  Video,
  BarChart3,
  Boxes,
  Users2,
  AlertTriangle,
  FileSpreadsheet,
  Settings,
  Eye,
  ShieldCheck,
  Cpu
} from 'lucide-react';

export default function Sidebar({ activePage, setActivePage, activeAlertsCount = 4 }) {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'live_view', label: 'Live View', icon: Video, badge: 'LIVE' },
    { id: 'shopper_analytics', label: 'Shopper Analytics', icon: BarChart3 },
    { id: 'inventory', label: 'Inventory', icon: Boxes },
    { id: 'queue_analysis', label: 'Queue Analysis', icon: Users2 },
    { id: 'alerts', label: 'Alerts', icon: AlertTriangle, count: activeAlertsCount },
    { id: 'reports', label: 'Reports', icon: FileSpreadsheet },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col shrink-0 border-r border-slate-800 select-none min-h-screen">
      {/* Brand Header */}
      <div className="p-5 border-b border-slate-800/80 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 flex items-center justify-center text-white shadow-lg shadow-blue-500/20 ring-1 ring-white/20">
          <Eye className="w-6 h-6 stroke-[2.2]" />
        </div>
        <div>
          <div className="flex items-center gap-1.5">
            <h1 className="text-white font-bold text-lg tracking-tight">RetailEye</h1>
            <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400 border border-blue-500/30">AI</span>
          </div>
          <p className="text-xs text-slate-400 font-medium">Visual Intelligence System</p>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 py-4 px-3 space-y-1">
        <div className="px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Intelligence Modules
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActivePage(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                isActive
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-red-500/20 text-red-400 border border-red-500/30 animate-pulse">
                  {item.badge}
                </span>
              )}
              {item.count > 0 && !item.badge && (
                <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                  isActive ? 'bg-white text-blue-700' : 'bg-rose-500 text-white'
                }`}>
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* College Prototype Banner */}
      <div className="mx-3 my-2 p-2.5 rounded-lg bg-slate-800/40 border border-slate-700/60 text-[11px] text-slate-400">
        <div className="flex items-center gap-1.5 text-blue-400 font-semibold mb-0.5">
          <Cpu className="w-3.5 h-3.5" />
          <span>College Prototype</span>
        </div>
        <p className="text-[10px] text-slate-400 leading-tight">
          Existing CCTV + Edge AI Pipeline
        </p>
      </div>

      {/* Bottom Status Card */}
      <div className="p-4 border-t border-slate-800/80 bg-slate-950/40 text-xs">
        <div className="flex items-center justify-between mb-2">
          <span className="text-slate-400 font-medium">Store</span>
          <span className="text-white font-semibold truncate max-w-[130px]">Main Store</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-400 font-medium">System Status</span>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse-live"></span>
            <span className="text-emerald-400 font-semibold text-xs">Online</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
