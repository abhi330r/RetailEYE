import React, { useEffect, useMemo, useState } from 'react';
import { LayoutDashboard, Video, BarChart3, Boxes, Users2, Bell, FileText, Settings, Eye, ChevronsUpDown, Database, CalendarDays, SunMedium } from 'lucide-react';
import { getRealtimeCalendarSnapshot } from '../../services/indianCalendarEngine';

export default function Sidebar({ activePage, setActivePage, activeAlertsCount = 0 }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const updateClock = () => setNow(new Date());
    const timer = setInterval(updateClock, 60000);
    window.addEventListener('focus', updateClock);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', updateClock);
    };
  }, []);

  const calendar = useMemo(() => getRealtimeCalendarSnapshot(now), [now]);
  const featured = calendar.todayFestival || calendar.nextFestival;
  const following = calendar.todayFestival ? calendar.nextFestival : calendar.secondFestival;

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

    {/* Real-Time Indian Festival Upcoming Banner in Sidebar */}
    <div
      onClick={() => setActivePage('indian_calendar')}
      className="mx-2 my-2.5 p-2.5 rounded-xl bg-gradient-to-r from-orange-950/60 via-amber-950/40 to-orange-950/60 border border-orange-500/30 cursor-pointer hover:border-orange-400 transition shadow-xs group"
      title="Click to view full Indian Festive Calendar"
    >
      <div className="flex items-center justify-between gap-1.5">
        <span className="flex items-center gap-1.5 text-orange-200 font-bold text-[11px] min-w-0">
          <SunMedium size={13} className="text-orange-400 animate-spin-slow shrink-0" />
          <span className="truncate">{featured?.shortName || 'Festival Radar'}</span>
        </span>
        <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-orange-500 text-white uppercase shadow-xs shrink-0">
          {featured?.relativeLabel || 'Soon'}
        </span>
      </div>
      <p className="text-[10px] text-orange-300/90 mt-1 leading-tight font-medium truncate">
        {following
          ? <>Next: <strong className="text-orange-100">{following.shortName}</strong> ({following.shortDateLabel})</>
          : <>{calendar.panchang.fullTithi}</>}
      </p>
    </div>

    <div className="re-sidebar-bottom"><span className="re-avatar">SA</span><div><strong>Store Administrator</strong><span>Administrator</span></div><ChevronsUpDown size={14} aria-hidden="true" /></div>
  </aside>;
}
