import React, { useState, useEffect } from 'react';
import Sidebar from './components/layout/Sidebar';
import Topbar from './components/layout/Topbar';

import Dashboard from './pages/Dashboard';
import LiveView from './pages/LiveView';
import ShopperAnalytics from './pages/ShopperAnalytics';
import Inventory from './pages/Inventory';
import QueueAnalysis from './pages/QueueAnalysis';
import Alerts from './pages/Alerts';
import Reports from './pages/Reports';
import Settings from './pages/Settings';

import { RetailEyeAPI } from './services/api';
import {
  INITIAL_CAMERAS,
  INITIAL_DASHBOARD_DATA,
  INITIAL_INVENTORY_ITEMS,
  INITIAL_ALERTS,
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
  const [selectedCamera, setSelectedCamera] = useState('cam_01');

  // Application Data States
  const [dashboardData, setDashboardData] = useState(INITIAL_DASHBOARD_DATA);
  const [cameras, setCameras] = useState(INITIAL_CAMERAS);
  const [analyticsData, setAnalyticsData] = useState(null);
  const [inventoryData, setInventoryData] = useState({
    kpis: {
      total_monitored: INITIAL_INVENTORY_ITEMS.length,
      low_stock: 3,
      out_of_stock: 1,
      shelf_availability: "94.2%"
    },
    items: INITIAL_INVENTORY_ITEMS
  });
  const [queueData, setQueueData] = useState(null);
  const [alerts, setAlerts] = useState(INITIAL_ALERTS);
  const [reportsData, setReportsData] = useState(null);
  const [settingsData, setSettingsData] = useState(INITIAL_SETTINGS);

  // Real-time YOLO & BoT-SORT pipeline analytics
  const [realtimeAnalytics, setRealtimeAnalytics] = useState({
    current_customers: 0,
    active_tracks: 0,
    unique_tracks_seen: 0,
    processing_fps: 0.0,
    video_status: 'processing'
  });

  const [isLoading, setIsLoading] = useState(false);

  // Poll real-time video analytics every 1 second
  useEffect(() => {
    let isMounted = true;
    const fetchRealtime = async () => {
      try {
        const res = await RetailEyeAPI.getCurrentAnalytics();
        if (isMounted && res) {
          setRealtimeAnalytics(res);
        }
      } catch (err) {
        // Silently handle network errors without crashing
      }
    };

    fetchRealtime();
    const interval = setInterval(fetchRealtime, 1000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  // Fetch / Sync data from backend (or fallback smoothly to mock)
  const fetchAllData = async () => {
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

      if (dashRes) setDashboardData(dashRes);
      if (camRes) setCameras(camRes);
      if (anaRes) setAnalyticsData(anaRes);
      if (invRes) setInventoryData(invRes);
      if (qRes) setQueueData(qRes);
      if (altRes && altRes.alerts) setAlerts(altRes.alerts);
      if (repRes) setReportsData(repRes);
      if (setRes) setSettingsData(setRes);
    } catch (err) {
      console.warn("Using offline mock datasets:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // Alert Resolution handler
  const handleResolveAlert = async (alertId) => {
    setAlerts((prevAlerts) =>
      prevAlerts.map((a) => (a.id === alertId ? { ...a, status: 'resolved' } : a))
    );
    await RetailEyeAPI.resolveAlert(alertId);
  };

  // Inventory Acknowledgement handler
  const handleAcknowledgeInventory = async (itemId) => {
    setInventoryData((prev) => ({
      ...prev,
      items: prev.items.map((i) => (i.id === itemId ? { ...i, alert_acknowledged: true } : i))
    }));
    await RetailEyeAPI.acknowledgeInventory(itemId);
  };

  // Settings update handler
  const handleSaveSettings = async (newThresholds) => {
    setSettingsData((prev) => ({
      ...prev,
      thresholds: {
        ...prev.thresholds,
        ...newThresholds
      }
    }));
    await RetailEyeAPI.updateSettings(newThresholds);
  };

  // Quick navigation helper to switch to a specific camera in Live View
  const handleNavigateToCamera = (camId) => {
    if (camId) setSelectedCamera(camId);
    setActivePage('live_view');
  };

  const activeAlertsCount = alerts.filter((a) => a.status === 'active').length;

  const pageTitles = {
    dashboard: 'Store Overview & Real-Time Intelligence',
    live_view: 'CCTV Live View & Object Tracking Wall',
    shopper_analytics: 'Shopper Analytics & Foot Traffic Heatmap',
    inventory: 'Visible Shelf Monitoring & Stock Intelligence',
    queue_analysis: 'Checkout Queue & Counter Flow Analysis',
    alerts: 'Centralized Alerts Hub',
    reports: 'Store Performance & Operational Reports',
    settings: 'System Configuration & Local Edge Settings'
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 font-sans">
      {/* 1. LEFT SIDEBAR */}
      <Sidebar
        activePage={activePage}
        setActivePage={setActivePage}
        activeAlertsCount={activeAlertsCount}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* 2. TOP BAR */}
        <Topbar
          pageTitle={pageTitles[activePage] || 'RetailEye'}
          activeAlertsCount={activeAlertsCount}
          alerts={alerts}
          onNavigateToAlerts={() => setActivePage('alerts')}
          onRefreshData={fetchAllData}
        />

        {/* 3. PAGE BODY CONTENT */}
        <main className="flex-1 p-5 md:p-7 overflow-y-auto">
          <ErrorBoundary>
            {activePage === 'dashboard' && (
              <Dashboard
                dashboardData={dashboardData}
                onNavigate={(page) => setActivePage(page)}
                selectedCamera={selectedCamera}
                setSelectedCamera={setSelectedCamera}
                realtimeAnalytics={realtimeAnalytics}
              />
            )}

            {activePage === 'live_view' && (
              <LiveView
                cameras={cameras}
                selectedCamera={selectedCamera}
                setSelectedCamera={setSelectedCamera}
                realtimeAnalytics={realtimeAnalytics}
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

            {activePage === 'reports' && (
              <Reports
                reportsData={reportsData}
              />
            )}

            {activePage === 'settings' && (
              <Settings
                settingsData={settingsData}
                onSaveSettings={handleSaveSettings}
              />
            )}
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
