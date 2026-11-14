import React, { useEffect, useState } from 'react';
import { Bell, ChevronDown, RotateCw, Store, Sparkles } from 'lucide-react';

export default function Topbar({ 
  pageTitle, 
  backendOnline, 
  lastUpdated, 
  isLoading, 
  storeName, 
  activeAlertsCount = 0, 
  alerts = [], 
  onNavigateToAlerts, 
  onRefreshData,
  onOpenAiRecommendations,
  pendingRecommendationsCount = 0
}) {
  const [now, setNow] = useState(() => new Date());
  const [refreshing, setRefreshing] = useState(false);
  useEffect(() => { const timer = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(timer); }, []);
  const refresh = async () => { setRefreshing(true); try { await onRefreshData?.(); } finally { setRefreshing(false); } };
  return <header className="re-topbar">
    <div className="re-page-title"><span>WORKSPACE</span><h2>{pageTitle}</h2></div>
    <div className="re-topbar-tools">
      {/* Top AI Recommendation Button */}
      <button
        type="button"
        onClick={onOpenAiRecommendations}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 text-white shadow-sm hover:from-purple-700 hover:to-blue-700 cursor-pointer transition transform hover:scale-102 border border-purple-400/30 mr-1"
        title="Open AI Business Recommendations & Executive Actions"
      >
        <Sparkles size={14} className="text-amber-300 animate-pulse" />
        <span>AI Recommendation</span>
        {pendingRecommendationsCount > 0 && (
          <span className="bg-amber-400 text-slate-950 font-black text-[10px] px-1.5 py-0.2 rounded-full shadow-2xs">
            {pendingRecommendationsCount}
          </span>
        )}
      </button>

      <label className="re-store-selector"><Store size={16} aria-hidden="true" /><select aria-label="Store branch" value="main" onChange={() => {}}><option value="main">{storeName || 'Main Store — Lucknow'}</option></select><ChevronDown size={13} aria-hidden="true" /></label>
      <time className="re-clock" dateTime={now.toISOString()}><strong>{now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</strong><span>{now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}</span></time>
      <span className={`re-connection ${backendOnline ? 'online' : 'offline'}`} title={lastUpdated ? `Last response: ${lastUpdated.toLocaleTimeString()}` : 'Waiting for the backend'}><span />{backendOnline ? 'Online' : 'Offline'}</span>
      <div className="re-header-buttons"><button type="button" className="rd-icon-button" onClick={refresh} disabled={refreshing || isLoading} aria-label="Refresh dashboard data" title="Refresh data"><RotateCw size={17} className={refreshing ? 'animate-spin' : ''} /></button><details className="re-alert-popover" onKeyDown={event => { if (event.key === 'Escape') { event.currentTarget.open = false; event.currentTarget.querySelector('summary')?.focus(); } }}><summary className="rd-icon-button re-notification" aria-label={`Notifications${activeAlertsCount ? `, ${activeAlertsCount} active` : ''}`} title="Notifications"><Bell size={18} />{activeAlertsCount > 0 && <span>{activeAlertsCount}</span>}</summary><div className="re-alert-popover-content"><strong>Recent Alerts</strong>{alerts.length ? alerts.slice(0,4).map(alert => <article key={alert.id}><span>{alert.category} · {alert.severity}</span><p>{alert.description || alert.alert_type}</p><time>{alert.timestamp || '--'}</time></article>) : <p>No alerts available</p>}<button type="button" onClick={event => { event.currentTarget.closest('details').open = false; onNavigateToAlerts?.(); }}>View all alerts →</button></div></details></div>
      <span className="re-avatar re-header-avatar" title="Store Administrator" aria-label="Store Administrator">SA</span>
    </div>
  </header>;
}
