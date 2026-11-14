import React from 'react';
import { Activity, ArrowRight, Bell, Camera, Check, ChevronRight, Fingerprint, ScanLine, Users, Video } from 'lucide-react';
import CameraFeedCanvas from '../components/common/CameraFeedCanvas';
import { monitoringMetrics } from '../services/monitoring';
import { useVideoSession } from '../services/VideoSessionContext';
import { liveMetrics } from '../services/liveMetrics';
import './dashboard.css';

const CAMERA_LABELS = { cam_01: 'Camera 1 — Entrance', cam_02: 'Camera 2 — Aisle (Groceries)', cam_03: 'Camera 3 — Checkout' };
const STATUS_LABELS = { empty: 'No Video', ready: 'Ready', processing: 'Processing', paused: 'Paused', stopped: 'Stopped', completed: 'Completed', error: 'Error', offline: 'Offline' };
const number = value => Number.isFinite(value) ? value.toLocaleString('en-IN') : '--';


function StatusBadge({ status, initializing = false }) {
  return <span className={`rd-status rd-status-${status || 'empty'}`}><span />{initializing ? 'Starting' : STATUS_LABELS[status] || 'No Video'}</span>;
}

function MetricCard({ title, value, description, icon: Icon, tone = 'blue', badge, status }) {
  return <article className={`rd-metric rd-tone-${tone}`}>
    <div className="rd-metric-label"><span>{title}</span><Icon size={17} aria-hidden="true" /></div>
    <div className={`rd-metric-value ${status ? 'rd-metric-text' : ''}`}>{value}{badge && <span className="rd-metric-badge">{badge}</span>}</div>
    <p>{description}</p>
  </article>;
}

function CameraOverviewCard({ id, snapshot, online, onView }) {
  const metrics = monitoringMetrics(snapshot, online);
  return <article className="rd-camera-card" aria-label={CAMERA_LABELS[id]}>
    <div className="rd-camera-heading"><Camera size={16} aria-hidden="true" /><h3>{CAMERA_LABELS[id]}</h3><span className="rd-camera-number">{id.toUpperCase()}</span></div>
    <div className="rd-camera-details rd-camera-connection"><StatusBadge status={online ? snapshot?.video_status : 'offline'} initializing={snapshot?.initializing} /><span>{online ? 'Server connected' : 'Server offline'}</span></div>
    <CameraFeedCanvas key={id} selectedCamera={id} realtimeAnalytics={snapshot} showControls={false} presentation="dashboard" height="rd-camera-thumbnail" emptyContent={!snapshot?.video_id && <div className="rd-empty-feed p-6 text-center"><Camera className="mx-auto mb-3" /><p>No Video Selected</p><p className="mt-2 text-xs">Select a video in Live View.</p></div>} />
    <dl className="rd-camera-ai">
      <div><dt>Live People</dt><dd>{metrics.people}</dd></div>
      <div><dt>Unique IDs (Session)</dt><dd>{metrics.unique}</dd></div>
      <div><dt>Detection FPS</dt><dd>{metrics.detectionFps}</dd></div>
      <div className="rd-camera-ids"><dt>Active Tracking IDs</dt><dd>{metrics.available ? metrics.ids.length ? metrics.ids.map(id => `#${id}`).join(', ') : 'None' : '--'}</dd></div>
    </dl>
    <button type="button" className="rd-camera-view" onClick={() => onView(id)}>Open in Live View<ArrowRight size={15} aria-hidden="true" /></button>
  </article>;
}

export default function Dashboard({ onNavigate, selectedCamera = 'cam_02', setSelectedCamera, realtimeAnalytics, alerts = [], alertsAvailable = false }) {
  const root = useVideoSession(selectedCamera);
  const analytics = root?.analytics || realtimeAnalytics;
  const online = root?.backendOnline === true;
  const measured = online && analytics?.has_frame;
  const live = liveMetrics(analytics);
  const status = analytics?.video_status || 'empty';
  const recentAlerts = online && alertsAvailable ? alerts.slice(0, 4) : [];
  const viewCamera = id => { setSelectedCamera?.(id); onNavigate('live_view'); };
  return <div className="rd-dashboard">
    <div className="rd-page-intro"><div><span className="rd-eyebrow">STORE INTELLIGENCE</span><h1>Store overview</h1></div><button type="button" className="rd-button rd-button-light" onClick={() => onNavigate('live_view')}><Video size={15} />Open Live View<ArrowRight size={15} /></button></div>
    <section className="rd-metrics" aria-label="Selected camera analytics">
      <MetricCard title="Live People Count" value={measured ? number(analytics.current_customers) : '--'} description="People detected in latest frame" icon={Users} />
      <MetricCard title="Unique IDs (Session)" value={measured ? number(analytics.unique_tracks_seen) : '--'} description="Session tracking, not daily footfall" icon={Fingerprint} tone="teal" />
      <MetricCard title="Active Tracks" value={measured ? number(analytics.active_tracks) : '--'} description="People with assigned tracking IDs" icon={ScanLine} tone="teal" badge="BoT-SORT" />
      <MetricCard title="Detection FPS" value={measured ? number(Number(live.detectionFps)) : '--'} description="Actual YOLO inference performance" icon={Activity} badge={measured ? 'FPS' : null} />
      <MetricCard title="Video Status" value={<StatusBadge status={status} initializing={analytics?.initializing} />} description={`Camera ${selectedCamera.slice(-1)} · Local video session`} icon={Video} tone="neutral" status />
    </section>
    <section aria-labelledby="cameras-title"><div className="rd-section-heading"><div><h2 id="cameras-title">Camera overview</h2><span>Independent video sessions</span></div><button type="button" className="rd-text-button" onClick={() => onNavigate('live_view')}>View all cameras<ArrowRight size={15} /></button></div><div className="rd-camera-grid">{Object.keys(CAMERA_LABELS).map(id => <CameraOverviewCard key={id} id={id} snapshot={root?.cameraSnapshots[id]} online={online} onView={viewCamera} />)}</div></section>
    <section className="rd-panel rd-alerts" aria-labelledby="alerts-title"><header className="rd-panel-header"><div className="rd-alert-heading"><Bell size={18} aria-hidden="true" /><h2 id="alerts-title">Recent Alerts</h2></div><button type="button" className="rd-text-button" onClick={() => onNavigate('alerts')}>View all alerts<ChevronRight size={15} /></button></header>{recentAlerts.length ? <div className="rd-alert-list">{recentAlerts.map(alert => <article key={alert.id} className="rd-alert-row"><time>{alert.timestamp || '--'}</time><div><strong>{alert.alert_type}</strong><p>{alert.description}</p></div><span className={`rd-alert-severity rd-severity-${alert.severity}`}>{alert.severity}</span><span>{alert.category}</span></article>)}</div> : <div className="rd-alert-empty"><span className="rd-empty-icon"><Check size={18} /></span><div><strong>No alerts available</strong><p>Events will appear here when provided by the alert system.</p></div></div>}</section>
    <footer className="rd-dashboard-footer"><span>RetailEye · Visual Retail Intelligence</span><span><span className={online ? 'rd-connected-dot' : 'rd-disconnected-dot'} />{online ? 'Connected to local processing server' : 'Processing server offline'}</span></footer>
  </div>;
}
