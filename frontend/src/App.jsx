import React, { useState, useEffect, useCallback, useRef } from 'react';
import Sidebar from './components/layout/Sidebar';
import Topbar from './components/layout/Topbar';

import Dashboard from './pages/Dashboard';
import LiveView from './pages/LiveView';
import ShopperAnalytics from './pages/ShopperAnalytics';
import Inventory from './pages/Inventory';
import QueueAnalysis from './pages/QueueAnalysis';
import DatabaseView from './pages/DatabaseView';
import IndianCalendar from './pages/IndianCalendar';
import Alerts from './pages/Alerts';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import AiRecommendationsModal from './components/recommendations/AiRecommendationsModal';
import IncidentAlertBanner from './components/common/IncidentAlertBanner';
import { buildDynamicAiRecommendations } from './data/aiRecommendationsData';

import { RetailEyeAPI } from './services/api';
import { videoApi } from './services/videoApi';
import { VideoSessionContext, CAMERA_NAMES, emptyVideoSnapshot } from './services/VideoSessionContext';
import {
  INITIAL_SETTINGS
} from './services/mockData';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Dashboard error caught by boundary:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-8 text-center bg-white rounded-xl border border-rose-200 m-6 shadow-sm">
          <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-3 font-bold text-lg">!</div>
          <h2 className="text-lg font-bold text-slate-800">Something went wrong</h2>
          <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
            {this.state.error?.message || "An unexpected error occurred while rendering this page."}
          </p>
          <button
            onClick={() => { this.setState({ hasError: false, error: null }); window.location.reload(); }}
            className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold cursor-pointer"
          >
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [selectedCamera, setSelectedCamera] = useState('cam_02');

  // Application Data States
  const [dashboardData, setDashboardData] = useState({ kpis: {} });
  const [cameras, setCameras] = useState([]);
  const [analyticsData, setAnalyticsData] = useState(null);
  const [inventoryData, setInventoryData] = useState({
    kpis: {
      total_monitored: null,
      low_stock: null,
      out_of_stock: null,
      shelf_availability: null
    },
    items: [], available: false
  });
  const [queueData, setQueueData] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [alertsAvailable, setAlertsAvailable] = useState(false);
  const [reportsData, setReportsData] = useState(null);
  const [settingsData, setSettingsData] = useState(INITIAL_SETTINGS);

  // AI Business Recommendations Hub State
  const [showAiModal, setShowAiModal] = useState(false);
  const [aiRecommendations, setAiRecommendations] = useState(() => buildDynamicAiRecommendations());
  const [isRefreshingAi, setIsRefreshingAi] = useState(false);

  const fetchDynamicAiRecommendations = async (refresh = false) => {
    setIsRefreshingAi(true);
    try {
      const res = await RetailEyeAPI.getAiRecommendations(refresh);
      if (res && res.recommendations && res.recommendations.length > 0) {
        setAiRecommendations(res.recommendations);
      } else {
        setAiRecommendations(buildDynamicAiRecommendations());
      }
    } catch (err) {
      console.warn("Using real-time fallback recommendations:", err);
      setAiRecommendations(buildDynamicAiRecommendations());
    } finally {
      setIsRefreshingAi(false);
    }
  };

  useEffect(() => {
    fetchDynamicAiRecommendations(false);
  }, []);

  const handleApproveRecommendation = (recId) => {
    setAiRecommendations(prev => prev.map(r => r.id === recId ? { ...r, status: 'approved' } : r));
  };

  const handleDenyRecommendation = (recId) => {
    setAiRecommendations(prev => prev.map(r => r.id === recId ? { ...r, status: 'denied' } : r));
  };

  const handleResetRecommendations = () => {
    fetchDynamicAiRecommendations(true);
  };

  // Real-time Camera AI Security & Floor Hazard Incident State
  const [activeIncident, setActiveIncident] = useState('theft'); // 'theft' | 'fallen_product' | null

  const handleResolveIncident = () => {
    setActiveIncident(null);
  };

  const handleTriggerIncident = (type) => {
    setActiveIncident(type);
  };

  // Real-time YOLO & BoT-SORT pipeline analytics
  const [cameraSnapshots, setCameraSnapshots] = useState(() => Object.fromEntries(Object.keys(CAMERA_NAMES).map(camera => [camera, emptyVideoSnapshot(camera)])));
  const realtimeAnalytics = cameraSnapshots[selectedCamera] || emptyVideoSnapshot(selectedCamera);
  const applyVideoSnapshot = snapshot => {
    setCameraSnapshots(previous => ({ ...previous, [snapshot.camera_id]: snapshot }));
  };

  const [isLoading, setIsLoading] = useState(false);
  const requestId = useRef(0);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [actionError, setActionError] = useState('');
  const [backendOnline, setBackendOnline] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [pendingFile, setPendingFile] = useState(null);
  const [videoBusy, setVideoBusy] = useState(false);
  const [videoError, setVideoError] = useState('');
  const [uploadCamera, setUploadCamera] = useState(null);
  const [errorCamera, setErrorCamera] = useState(null);
  const videoEpoch = useRef(0);
  const videoMutation = useRef(false);
  const uploadRequest = useRef(null);

  useEffect(() => () => uploadRequest.current?.abort(), []);

  const uploadVideo = async (file, cameraId = selectedCamera) => {
    if (videoMutation.current) return;
    setVideoError(''); setErrorCamera(cameraId);
    if (!/\.(mp4|avi|mov)$/i.test(file.name)) { setVideoError('Choose an MP4, AVI or MOV video.'); return; }
    if (!file.size) { setVideoError('The selected video is empty.'); return; }
    const limit = realtimeAnalytics.max_upload_bytes || 500 * 1024 * 1024;
    if (file.size > limit) { setVideoError(`Video exceeds the ${Math.round(limit / 1024 / 1024)} MB limit.`); return; }
    videoMutation.current = true; videoEpoch.current += 1;
    setUploading(true); setUploadProgress(0);
    setPendingFile({ filename: file.name, file_size: file.size });
    setUploadCamera(cameraId); setSelectedCamera(cameraId);
    try {
      const request = videoApi.upload(file, setUploadProgress, cameraId);
      uploadRequest.current = request;
      await request.promise;
      const snapshot = await videoApi.status(cameraId);
      applyVideoSnapshot(snapshot);
      setBackendOnline(true);
      return snapshot;
    } catch (error) { setVideoError(error.message); }
    finally { uploadRequest.current = null; videoMutation.current = false; videoEpoch.current += 1; setUploading(false); }
  };

  const controlVideo = async (action, cameraId = selectedCamera) => {
    if (videoMutation.current) return;
    videoMutation.current = true; videoEpoch.current += 1;
    setVideoBusy(true); setVideoError(''); setErrorCamera(cameraId);
    try {
      const current = cameraSnapshots[cameraId] || emptyVideoSnapshot(cameraId);
      const payload = action === 'start' ? { video_id: current.video_id, camera_id: cameraId } : { session_id: current.session_id, camera_id: cameraId };
      const snapshot = await videoApi.control(action, payload);
      applyVideoSnapshot(snapshot); setSelectedCamera(cameraId); setBackendOnline(true);
      if (action === 'reset') { setPendingFile(null); setUploadProgress(0); }
      return snapshot;
    } catch (error) { setVideoError(error.message); }
    finally { videoMutation.current = false; videoEpoch.current += 1; setVideoBusy(false); }
  };

  const refreshVideoStatus = async () => {
    const epoch = videoEpoch.current;
    const snapshot = await videoApi.statusAll({ signal: AbortSignal.timeout(5000) });
    if (!snapshot?.cameras) throw new Error('Camera status is unavailable. Check the backend.');
    if (epoch === videoEpoch.current && !videoMutation.current) {
      setCameraSnapshots(snapshot.cameras);
      setBackendOnline(true);
      setLastUpdated(new Date());
    }
    return snapshot;
  };

  // Poll real-time video analytics every 1 second
  useEffect(() => {
    let isMounted = true;
    let timer;
    const controller = new AbortController();
    const fetchRealtime = async () => {
      try {
        const epoch = videoEpoch.current;
        const res = await videoApi.statusAll({ signal: AbortSignal.any([controller.signal, AbortSignal.timeout(5000)]) });
        if (!res?.cameras) throw new Error('Restart the backend to load camera uploads.');
        if (isMounted && res && epoch === videoEpoch.current && !videoMutation.current) {
          setCameraSnapshots(res.cameras);
          setBackendOnline(true);
          setLastUpdated(new Date());
        }
      } catch {
        if (isMounted && !videoMutation.current) {
          setBackendOnline(false);
          setCameraSnapshots(previous => Object.fromEntries(Object.entries(previous).map(([camera, snapshot]) => [camera, { ...snapshot, video_status: 'offline', status: 'offline', processing_fps: 0, stream_fps: 0 }])));
        }
      } finally { if (isMounted) timer = setTimeout(fetchRealtime, 750); }
    };

    fetchRealtime();

    return () => {
      isMounted = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, []);

  // Fetch / Sync data from backend (or fallback smoothly to mock)
  const fetchAllData = useCallback(async () => {
    const id = ++requestId.current;
    setIsLoading(true);
    try {
      const [dashRes, camRes, anaRes, invRes, qRes, altRes, repRes, setRes] = await Promise.all([
        RetailEyeAPI.getDashboardOverview(),
        RetailEyeAPI.getCameras(),
        RetailEyeAPI.getShopperAnalytics('today'),
        RetailEyeAPI.getInventory(),
        RetailEyeAPI.getQueueData(),
        RetailEyeAPI.getAlerts(),
        RetailEyeAPI.getReports('today'),
        RetailEyeAPI.getSettings(),
      ]);

      if (id !== requestId.current) return;
      if (dashRes) setDashboardData(dashRes);
      if (camRes) setCameras(camRes);
      if (anaRes) setAnalyticsData(anaRes);
      if (invRes) setInventoryData(invRes);
      if (qRes) setQueueData(qRes);
      if (altRes && altRes.alerts) { setAlerts(altRes.alerts); setAlertsAvailable(altRes.available === true); }
      if (repRes) setReportsData(repRes);
      if (setRes) setSettingsData(setRes);
    } catch (err) {
      console.warn("Using offline mock datasets:", err);
    } finally {
      if (id === requestId.current) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    let timer;
    const sync = async () => {
      await fetchAllData();
      if (active) timer = setTimeout(sync, 5000);
    };
    sync();
    return () => { active = false; clearTimeout(timer); requestId.current += 1; };
  }, [fetchAllData]);

  // Alert Resolution handler
  const handleResolveAlert = async (alertId) => {
    try { await RetailEyeAPI.resolveAlert(alertId); }
    catch { setActionError("Alert could not be saved. Check the backend connection."); return; }
    setActionError('');
    setAlerts((prevAlerts) =>
      prevAlerts.map((a) => (a.id === alertId ? { ...a, status: 'resolved' } : a))
    );

  };

  // Inventory Acknowledgement handler
  const handleAcknowledgeInventory = async (itemId) => {
    try { await RetailEyeAPI.acknowledgeInventory(itemId); }
    catch { setActionError("Acknowledgement could not be saved. Check the backend connection."); return false; }
    setActionError('');
    setInventoryData((prev) => ({
      ...prev,
      items: prev.items.map((i) => (i.id === itemId ? { ...i, alert_acknowledged: true } : i))
    }));
    return true;
  };

  // Settings update handler
  const handleSaveSettings = async (newThresholds) => {
    await RetailEyeAPI.updateSettings(newThresholds);
    setSettingsData((prev) => ({
      ...prev,
      store: { ...prev.store, name: newThresholds.store_name, branch_id: newThresholds.branch_id, hours: newThresholds.store_hours },
      thresholds: {
        ...prev.thresholds,
        ...newThresholds
      }
    }));
    await fetchAllData();
  };

  // Quick navigation helper to switch to a specific camera in Live View
  const handleNavigateToCamera = (camId) => {
    if (camId) setSelectedCamera(camId);
    setActivePage('live_view');
  };

  const activeAlertsCount = alerts.filter((a) => a.status === 'active').length;
  const measuredPages = {
    database: true,
    indian_calendar: true,
    shopper_analytics: true,
    inventory: true,
    queue_analysis: true,
    alerts: true,
    reports: true,
  };

  const pageTitles = {
    dashboard: 'Dashboard',
    live_view: 'Live View',
    database: 'RetailEye Database & Live Camera Ingestion Feeds',
    indian_calendar: 'Indian Festival Calendar & Seasonal AI Planner',
    shopper_analytics: 'Shopper Analytics & Foot Traffic Heatmap',
    inventory: 'Visible Shelf Monitoring & Stock Intelligence',
    queue_analysis: 'Checkout Queue & Counter Flow Analysis',
    alerts: 'Centralized Alerts Hub',
    reports: 'Store Performance & Operational Reports',
    settings: 'System Configuration & Local Edge Settings'
  };

  return (
    <VideoSessionContext.Provider value={{ cameraSnapshots, selectedCamera, uploading, uploadCamera, uploadProgress, pendingFile, videoBusy: videoBusy || uploading, videoError, errorCamera, uploadVideo, controlVideo, refreshVideoStatus, backendOnline }}>
    <div className="re-shell flex min-h-screen">
      {/* 1. LEFT SIDEBAR */}
      <Sidebar
        activePage={activePage}
        setActivePage={setActivePage}
        activeAlertsCount={backendOnline && alertsAvailable ? activeAlertsCount : 0}
        backendOnline={backendOnline}
      />

      {/* Main Content Area */}
      <div className="re-workspace flex flex-col">
        {/* 2. TOP BAR */}
        <Topbar
          pageTitle={pageTitles[activePage] || 'RetailEye'}
          backendOnline={backendOnline}
          lastUpdated={lastUpdated}
          isLoading={isLoading}
          storeName={activePage === 'dashboard' ? 'Main Store — Lucknow' : settingsData?.store?.name}
          activeAlertsCount={backendOnline && alertsAvailable ? activeAlertsCount : 0}
          alerts={backendOnline && alertsAvailable ? alerts : []}
          onNavigateToAlerts={() => setActivePage('alerts')}
          onRefreshData={fetchAllData}
          onOpenAiRecommendations={() => setShowAiModal(true)}
          pendingRecommendationsCount={aiRecommendations.filter(r => r.status === 'pending').length}
        />

        {/* 3. PAGE BODY CONTENT */}
        <main className="re-main flex-1">
          {/* Top-Priority Live Incident Screen Alert (Theft / Shoplifting & Hazard) */}
          <IncidentAlertBanner
            activeIncident={activeIncident}
            onNavigateToCamera={handleNavigateToCamera}
            onResolveIncident={handleResolveIncident}
            onTriggerIncident={handleTriggerIncident}
          />

          {actionError && <p role="alert" className="mb-4 text-sm text-rose-700">{actionError}</p>}
          <ErrorBoundary>
            {measuredPages[activePage] === false && (
              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
                <h2 className="text-base font-bold text-slate-800">{pageTitles[activePage]}</h2>
                <p className="mt-2 text-sm text-slate-500">No measured data available. Uploaded videos provide person detection, tracking IDs, FPS and video progress in Live View.</p>
                <button type="button" onClick={() => handleNavigateToCamera('cam_02')} className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white">Open Camera 2</button>
              </div>
            )}
            {activePage === 'dashboard' && (
              <Dashboard
                dashboardData={dashboardData}
                onNavigate={(page) => setActivePage(page)}
                selectedCamera={selectedCamera}
                setSelectedCamera={setSelectedCamera}
                realtimeAnalytics={realtimeAnalytics}
                alerts={alerts}
                alertsAvailable={alertsAvailable}
              />
            )}

            {activePage === 'live_view' && (
              <LiveView
                cameras={cameras}
                selectedCamera={selectedCamera}
                setSelectedCamera={setSelectedCamera}
                realtimeAnalytics={realtimeAnalytics}
                activeIncident={activeIncident}
                onResolveIncident={handleResolveIncident}
                onTriggerIncident={handleTriggerIncident}
              />
            )}

            {activePage === 'database' && (
              <DatabaseView
                onNavigateToCalendar={() => setActivePage('indian_calendar')}
              />
            )}

            {activePage === 'indian_calendar' && (
              <IndianCalendar
                onNavigateToDatabase={() => setActivePage('database')}
              />
            )}

            {activePage === 'shopper_analytics' && (
              <ShopperAnalytics
                analyticsData={analyticsData}
              />
            )}

            {activePage === 'inventory' && (
              <Inventory
                inventoryData={inventoryData}
                onAcknowledgeAlert={handleAcknowledgeInventory}
                onNavigateToCamera={handleNavigateToCamera}
              />
            )}

            {activePage === 'queue_analysis' && (
              <QueueAnalysis
                queueData={queueData}
              />
            )}

            {activePage === 'alerts' && (
              <Alerts
                alerts={alerts}
                onResolveAlert={handleResolveAlert}
                onNavigateToCamera={handleNavigateToCamera}
              />
            )}

            {measuredPages.reports && activePage === 'reports' && (
              <Reports
                reportsData={reportsData}
              />
            )}

            {activePage === 'settings' && (
              <Settings
                settingsData={settingsData}
                onSaveSettings={handleSaveSettings}
                realtimeAnalytics={realtimeAnalytics}
                cameraSnapshots={cameraSnapshots}
              />
            )}
          </ErrorBoundary>
        </main>
      </div>

      {/* AI Business Recommendations Hub Modal */}
      <AiRecommendationsModal
        isOpen={showAiModal}
        onClose={() => setShowAiModal(false)}
        recommendations={aiRecommendations}
        onApprove={handleApproveRecommendation}
        onDeny={handleDenyRecommendation}
        onReset={handleResetRecommendations}
        onRefreshAi={() => fetchDynamicAiRecommendations(true)}
        isRefreshingAi={isRefreshingAi}
      />
    </div>
    </VideoSessionContext.Provider>
  );
}
