import React from 'react';
import { LayoutDashboard, Video, BarChart3, Boxes, Users2, Bell, FileText, Settings, Eye, ChevronsUpDown } from 'lucide-react';

export default function Sidebar({ activePage, setActivePage, activeAlertsCount = 0 }) {
  const items = [
    ['dashboard', 'Dashboard', LayoutDashboard], ['live_view', 'Live View', Video],
    ['shopper_analytics', 'Shopper Analytics', BarChart3], ['inventory', 'Inventory Insights', Boxes],
    ['queue_analysis', 'Queue Monitoring', Users2], ['alerts', 'Alerts', Bell],
    ['reports', 'Reports', FileText], ['settings', 'Settings', Settings],
  ];
  return <aside className="re-sidebar">
    <div className="re-brand"><span className="re-brand-icon"><Eye size={23} /></span><div className="re-brand-copy"><strong>RetailEye<span>AI</span></strong><p>AI-Powered Visual<br />Retail Intelligence</p></div></div>
    <div className="re-nav-label">WORKSPACE</div>
    <nav aria-label="Main navigation">{items.map(([id, label, Icon]) => <button type="button" key={id} onClick={() => setActivePage(id)} className={activePage === id ? 'is-active' : ''} aria-current={activePage === id ? 'page' : undefined} aria-label={label} title={label}><Icon size={18} aria-hidden="true" /><span>{label}</span>{id === 'alerts' && activeAlertsCount > 0 && <small>{activeAlertsCount}</small>}</button>)}</nav>
    <div className="re-sidebar-bottom"><span className="re-avatar">SA</span><div><strong>Store Administrator</strong><span>Administrator</span></div><ChevronsUpDown size={14} aria-hidden="true" /></div>
  </aside>;
}
