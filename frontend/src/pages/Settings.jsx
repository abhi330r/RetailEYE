import React, { useState } from 'react';
import {
  Settings as SettingsIcon,
  Store,
  Camera,
  Sliders,
  Cpu,
  Database,
  ShieldCheck,
  Save,
  CheckCircle2,
  HardDrive,
  WifiOff,
  Server
} from 'lucide-react';

export default function Settings({ settingsData, onSaveSettings, realtimeAnalytics, cameraSnapshots = {} }) {
  const [storeName, setStoreName] = useState(settingsData?.store?.name || "Main Store - Downtown Supercenter");
  const [branchId, setBranchId] = useState(settingsData?.store?.branch_id || "RE-001-DT");
  const [storeHours, setStoreHours] = useState(settingsData?.store?.hours || "08:00 AM - 10:00 PM");

  const [queueThreshold, setQueueThreshold] = useState(settingsData?.thresholds?.max_queue_threshold || 4);
  const [waitTimeThreshold, setWaitTimeThreshold] = useState(settingsData?.thresholds?.max_wait_time_mins || 3);
  const [lowStockPercent, setLowStockPercent] = useState(settingsData?.thresholds?.low_stock_percentage || 20);
  const [maxOccupancy, setMaxOccupancy] = useState(settingsData?.thresholds?.max_store_occupancy || 50);

  const [savedToast, setSavedToast] = useState(false);

  const [saveError, setSaveError] = useState('');
  const handleSave = async (e) => {
    e.preventDefault();
    setSavedToast(false);
    setSaveError('');
    try {
    if (onSaveSettings) {
      await onSaveSettings({
        store_name: storeName, branch_id: branchId, store_hours: storeHours,
        max_queue_threshold: queueThreshold,
        max_wait_time_mins: waitTimeThreshold,
        low_stock_percentage: lowStockPercent,
        max_store_occupancy: maxOccupancy
      });
    }
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 3000);
    } catch { setSaveError("Settings could not be saved. Check the backend connection and retry."); }
  };

  const cameras = ['cam_01', 'cam_02', 'cam_03'].map((id, index) => {
    const snapshot = cameraSnapshots[id] || {};
    return { id, name: `Camera ${index + 1} — ${['Store', 'Aisle', 'Checkout'][index]}`, zone: snapshot.video?.filename || 'No video selected', rtsp: 'Local upload', fps: snapshot.stream_fps || 0, res: snapshot.video ? `${snapshot.video.width}×${snapshot.video.height}` : '—', active: ['processing','paused'].includes(snapshot.video_status) };
  });

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Top Header */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-800">System Configuration & Thresholds</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage local edge cameras, alert triggers, store identity, and local SQLite data policies.
          </p>
        </div>

        {savedToast && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Settings saved successfully!</span>
          </div>
        )}
      </div>

      {saveError && <p role="alert" className="text-sm text-rose-700">{saveError}</p>}
      <form onSubmit={handleSave} className="space-y-6">
        {/* 1. Store Information */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center gap-2 pb-3 mb-4 border-b border-slate-100">
            <Store className="w-4 h-4 text-blue-600" />
            <h3 className="font-bold text-slate-800 text-sm">Store Information</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Store / Branch Name</label>
              <input
                type="text"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Branch Code / ID</label>
              <input
                type="text"
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Operating Hours</label>
              <input
                type="text"
                value={storeHours}
                onChange={(e) => setStoreHours(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>
          </div>
        </div>

        {/* 2. Analytics Thresholds */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center gap-2 pb-3 mb-4 border-b border-slate-100">
            <Sliders className="w-4 h-4 text-blue-600" />
            <h3 className="font-bold text-slate-800 text-sm">Analytics Alert Thresholds</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-xs">
            {/* Queue Length Threshold */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <label className="font-semibold text-slate-700">Max Queue Length Alert</label>
                <span className="font-mono font-bold text-blue-600 text-sm">{queueThreshold} persons</span>
              </div>
              <input
                type="range"
                min="2"
                max="8"
                value={queueThreshold}
                onChange={(e) => setQueueThreshold(parseInt(e.target.value))}
                className="w-full accent-blue-600 cursor-pointer"
              />
              <p className="text-[11px] text-slate-400">
                Triggers notification when any cashier queue exceeds this length.
              </p>
            </div>

            {/* Waiting Time Threshold */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <label className="font-semibold text-slate-700">Max Wait Time Alert</label>
                <span className="font-mono font-bold text-blue-600 text-sm">{waitTimeThreshold} minutes</span>
              </div>
              <input
                type="range"
                min="1"
                max="6"
                value={waitTimeThreshold}
                onChange={(e) => setWaitTimeThreshold(parseInt(e.target.value))}
                className="w-full accent-blue-600 cursor-pointer"
              />
              <p className="text-[11px] text-slate-400">
                Alerts shopkeeper when average checkout dwell crosses this limit.
              </p>
            </div>

            {/* Low Shelf Stock Threshold */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <label className="font-semibold text-slate-700">Low Shelf Stock Trigger</label>
                <span className="font-mono font-bold text-amber-600 text-sm">&lt; {lowStockPercent}% capacity</span>
              </div>
              <input
                type="range"
                min="10"
                max="40"
                step="5"
                value={lowStockPercent}
                onChange={(e) => setLowStockPercent(parseInt(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer"
              />
              <p className="text-[11px] text-slate-400">
                Flags yellow warning when camera detects shelf vacancy above this percentage.
              </p>
            </div>

            {/* Max Store Occupancy */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <label className="font-semibold text-slate-700">Store Capacity Warning</label>
                <span className="font-mono font-bold text-emerald-600 text-sm">{maxOccupancy} shoppers</span>
              </div>
              <input
                type="range"
                min="20"
                max="100"
                step="5"
                value={maxOccupancy}
                onChange={(e) => setMaxOccupancy(parseInt(e.target.value))}
                className="w-full accent-emerald-600 cursor-pointer"
              />
              <p className="text-[11px] text-slate-400">
                Notifies when simultaneous in-store customer count nears peak density.
              </p>
            </div>
          </div>
        </div>

        {/* 3. Camera Configuration */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Camera className="w-4 h-4 text-blue-600" />
              <h3 className="font-bold text-slate-800 text-sm">Connected Camera Configuration</h3>
            </div>
            <span className="text-xs font-mono text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              {cameras.filter(camera => camera.active).length} Connected
            </span>
          </div>

          <div className="space-y-3">
            {cameras.map((c) => (
              <div key={c.id} className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs">
                <div>
                  <span className="font-bold text-slate-800 block text-sm">{c.name}</span>
                  <span className="text-slate-500 font-mono text-[11px]">{c.rtsp}</span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-mono bg-white px-2 py-1 rounded border border-slate-200 text-slate-600 font-semibold">
                    {c.res} @ {c.fps} FPS
                  </span>
                  <span className="px-2 py-1 rounded bg-emerald-100 text-emerald-800 font-bold uppercase text-[10px]">
                    {c.active ? 'Active' : 'Offline'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 4. System Status & Edge Diagnostics */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center gap-2 pb-3 mb-4 border-b border-slate-100">
            <Cpu className="w-4 h-4 text-blue-600" />
            <h3 className="font-bold text-slate-800 text-sm">Edge AI Diagnostics & Engine Status</h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <span className="text-[10px] text-slate-400 block font-sans">Processing Unit</span>
              <span className="font-bold text-slate-800">{realtimeAnalytics?.engine || 'CPU'}</span>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <span className="text-[10px] text-slate-400 block font-sans">AI Detection Model</span>
              <span className="font-bold text-blue-600">YOLO11n</span>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <span className="text-[10px] text-slate-400 block font-sans">Tracking Method</span>
              <span className="font-bold text-emerald-600">BoT-SORT</span>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <span className="text-[10px] text-slate-400 block font-sans">Inference Latency</span>
              <span className="font-bold text-purple-600">{realtimeAnalytics?.detection_latency_ms ?? 0} ms</span>
            </div>
          </div>
        </div>

        {/* 5. Data Storage & Privacy Policy (Prominent Requirement) */}
        <div className="bg-gradient-to-r from-slate-900 to-slate-950 text-white rounded-xl p-5 border border-slate-800 shadow-md">
          <div className="flex items-center gap-2 mb-3">
            <Database className="w-5 h-5 text-blue-400" />
            <h3 className="font-bold text-base">Local Data Storage & Privacy Policy</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-3.5 rounded-lg bg-slate-800/80 border border-slate-700">
              <div className="flex items-center gap-1.5 text-blue-400 font-bold mb-1">
                <HardDrive className="w-4 h-4" />
                <span>Database</span>
              </div>
              <p className="font-semibold text-white">SQLite — Local (retaileye.db)</p>
              <p className="text-[11px] text-slate-400 mt-1">
                Embedded high-performance local database. No cloud database dependencies.
              </p>
            </div>

            <div className="p-3.5 rounded-lg bg-slate-800/80 border border-slate-700">
              <div className="flex items-center gap-1.5 text-emerald-400 font-bold mb-1">
                <ShieldCheck className="w-4 h-4" />
                <span>Storage Policy</span>
              </div>
              <p className="font-semibold text-white">Processed / Aggregated Only</p>
              <p className="text-[11px] text-slate-400 mt-1">
                “Only processed and aggregated analytics are stored in SQLite.” Raw video recordings are NOT kept in the database.
              </p>
            </div>

            <div className="p-3.5 rounded-lg bg-slate-800/80 border border-slate-700">
              <div className="flex items-center gap-1.5 text-amber-400 font-bold mb-1">
                <WifiOff className="w-4 h-4" />
                <span>Cloud & CCTV</span>
              </div>
              <p className="font-semibold text-white">Handled by Existing CCTV / NVR</p>
              <p className="text-[11px] text-slate-400 mt-1">
                “Cloud is not required for core operation.” 100% private offline retail edge computing.
              </p>
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition shadow-md shadow-blue-500/20 cursor-pointer flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>Save Configuration</span>
          </button>
        </div>
      </form>
    </div>
  );
}
