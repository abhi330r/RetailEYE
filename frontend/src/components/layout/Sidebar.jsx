import React from 'react';
import { LayoutDashboard, Video, BarChart3, Boxes, Users2, Bell, FileText, Settings, Eye, ChevronsUpDown, Database, CalendarDays, SunMedium } from 'lucide-react';

export default function Sidebar({ activePage, setActivePage, activeAlertsCount = 0 }) {
  const items = [
    ['dashboard', 'Dashboard', LayoutDashboard], ['live_view', 'Live View', Video],
    ['database', 'Database', Database],
    ['indian_calendar', 'Indian Calendar', CalendarDays],
    ['shopper_analytics', 'Shopper Analytics', BarChart3], ['inventory', 'Inventory Insights', Boxes],
    ['queue_analysis', 'Queue Monitoring', Users2], ['alerts', 'Alerts', Bell],
    ['reports', 'Reports', FileText], ['settings', 'Settings', Settings],
  ];
  return <aside className="re-sidebar">
    <div className="re-brand"><span className="re-brand-icon"><Eye size={23} /></span><div className="re-brand-copy"><strong>RetailEye<span>AI</span></strong><p>AI-Powered Visual<br />Retail Intelligence</p></div></div>
    <div className="re-nav-label">WORKSPACE</div>
    <nav aria-label="Main navigation">{items.map(([id, label, Icon]) => <button type="button" key={id} onClick={() => setActivePage(id)} className={activePage === id ? 'is-active' : ''} aria-current={activePage === id ? 'page' : undefined} aria-label={label} title={label}><Icon size={18} aria-hidden="true" /><span>{label}</span>{id === 'alerts' && activeAlertsCount > 0 && <small>{activeAlertsCount}</small>}</button>)}</nav>
    
    {/* Indian Festival Upcoming Banner in Sidebar */}
    <div 
      onClick={() => setActivePage('indian_calendar')}
      className="mx-2 my-2.5 p-2.5 rounded-xl bg-gradient-to-r from-orange-950/60 via-amber-950/40 to-orange-950/60 border border-orange-500/30 cursor-pointer hover:border-orange-400 transition shadow-xs group"
      title="Click to view full Indian Festive Calendar"
    >
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-orange-200 font-bold text-[11px]">
          <SunMedium size={13} className="text-orange-400 animate-spin-slow" />
          <span>Chhath: Kharna</span>
        </span>
        <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-orange-500 text-white uppercase shadow-xs">Today</span>
      </div>
      <p className="text-[10px] text-orange-300/90 mt-1 leading-tight font-medium">
        Next: <strong className="text-orange-100">Sandhya Arghya</strong> (Tomorrow)
      </p>
    </div>

    <div className="re-sidebar-bottom"><span className="re-avatar">SA</span><div><strong>Store Administrator</strong><span>Administrator</span></div><ChevronsUpDown size={14} aria-hidden="true" /></div>
  </aside>;
}
