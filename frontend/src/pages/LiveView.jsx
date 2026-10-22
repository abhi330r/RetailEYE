import React, { useState } from 'react';
import {
  Camera,
  Layers,
  Activity,
  Maximize2,
  Tv,
  Cpu,
  Wifi,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  Zap
} from 'lucide-react';
import CameraFeedCanvas from '../components/common/CameraFeedCanvas';

export default function LiveView({
  cameras = [],
  selectedCamera = 'cam_01',
  setSelectedCamera,
  realtimeAnalytics = null
}) {
  const [viewMode, setViewMode] = useState('single'); // 'single' or 'grid'

  const cameraCards = [
    {
      id: "cam_01",
      name: "Camera 01 — Store (Live AI Edge)",
      zone: "Store Local Video",
      people: realtimeAnalytics?.current_customers ?? 0,
      fps: `${realtimeAnalytics?.processing_fps ?? 0.0} FPS`,
      resolution: "1920x1080",
      status: realtimeAnalytics?.video_status === 'processing' ? 'Processing' : 'Standby',
      rtsp: "http://127.0.0.1:4000/video",
      description: "Live MJPEG video stream processed by Python + OpenCV + YOLO11n + BoT-SORT"
    },
    {
      id: "cam_02",
      name: "Camera 2 — Aisle",
      zone: "Aisle 1 — Groceries & Snacks",
      people: 14,
      fps: "29.4 FPS",
      resolution: "1920x1080",
      status: "Active",
      rtsp: "rtsp://edge-local:8554/cam2_aisle1",
      description: "Visible shelf vacancy detection and shopper dwell zone monitoring"
    },
    {
      id: "cam_03",
      name: "Camera 3 — Checkout",
      zone: "Checkout Counters 1-4",
      people: 5,
      fps: "30.0 FPS",
      resolution: "1920x1080",
      status: "Active",
      rtsp: "rtsp://edge-local:8554/cam3_checkout",
      description: "Queue length delineation and cashier service time estimation"
    }
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner / Controls */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-800">CCTV Live Edge Monitoring</h2>
            <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse-live"></span>
              3 Feeds Online
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time people detection, bounding boxes, and anonymous trajectory tracking.
          </p>
        </div>

        {/* View Mode & Camera Selectors */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Mode Switcher */}
          <div className="flex items-center p-1 bg-slate-100 rounded-lg text-xs font-semibold">
            <button
              onClick={() => setViewMode('single')}
              className={`px-3 py-1.5 rounded-md transition cursor-pointer flex items-center gap-1.5 ${
                viewMode === 'single' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Active Focus</span>
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`px-3 py-1.5 rounded-md transition cursor-pointer flex items-center gap-1.5 ${
                viewMode === 'grid' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Tv className="w-3.5 h-3.5" />
              <span>Multi-Cam Wall (3x)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Primary Video Display Area */}
      {viewMode === 'single' ? (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <CameraFeedCanvas
            selectedCamera={selectedCamera}
            onSelectCamera={setSelectedCamera}
            height="h-[460px] md:h-[520px]"
            showControls={true}
            realtimeAnalytics={realtimeAnalytics}
          />
        </div>
      ) : (
        /* Multi-Cam Wall Grid View */
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {cameraCards.map((cam) => (
            <div
              key={cam.id}
              className={`bg-white rounded-xl border overflow-hidden shadow-xs transition-all ${
                selectedCamera === cam.id ? 'ring-2 ring-blue-500 border-blue-400' : 'border-slate-200'
              }`}
            >
              <div className="p-3 border-b border-slate-100 flex items-center justify-between">
                <span className="font-bold text-xs text-slate-800">{cam.name}</span>
                <span className="text-[10px] font-mono text-emerald-600 font-bold">{cam.people} People</span>
              </div>
              <CameraFeedCanvas
                selectedCamera={cam.id}
                height="h-56"
                showControls={false}
                realtimeAnalytics={cam.id === 'cam_01' ? realtimeAnalytics : null}
              />
              <div className="p-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500 font-mono text-[11px]">{cam.fps}</span>
                <button
                  onClick={() => {
                    setSelectedCamera(cam.id);
                    setViewMode('single');
                  }}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                >
                  Expand View →
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Multiple Camera Cards List */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {cameraCards.map((cam) => {
          const isSelected = selectedCamera === cam.id;
          return (
            <div
              key={cam.id}
              onClick={() => setSelectedCamera(cam.id)}
              className={`p-4 rounded-xl border bg-white transition cursor-pointer shadow-xs hover:shadow-md ${
                isSelected
                  ? 'border-blue-500 ring-1 ring-blue-500 bg-blue-50/20'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                    isSelected ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                  }`}>
                    <Camera className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-800">{cam.name}</h4>
                    <span className="text-[11px] text-slate-500">{cam.zone}</span>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-100 text-emerald-700">
                  {cam.status}
                </span>
              </div>

              <p className="text-xs text-slate-600 mb-3">{cam.description}</p>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-center font-mono text-[11px]">
                <div>
                  <span className="text-slate-400 block text-[10px]">Tracked</span>
                  <span className="font-bold text-slate-800">{cam.people} in frame</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">FPS</span>
                  <span className="font-bold text-emerald-600">{cam.fps}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Resolution</span>
                  <span className="font-bold text-slate-600">{cam.resolution}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edge AI Pipeline Architecture Notice */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-xl p-5 border border-slate-700 shadow-md">
        <div className="flex items-center gap-2 mb-2">
          <Zap className="w-5 h-5 text-amber-400" />
          <h3 className="font-bold text-base">Edge AI Pipeline Architecture (YOLO + BoT-SORT)</h3>
          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
            Local Edge Stream Active
          </span>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed mb-4 max-w-4xl">
          RetailEye connects to local CCTV video or RTSP sources without cloud uploads. The video frames are processed locally via OpenCV, detected using YOLO, tracked with BoT-SORT, streamed by FastAPI, and rendered directly in RetailEye Live View.
        </p>

        {/* Pipeline steps visualization matching exact flow */}
        <div className="grid grid-cols-2 sm:grid-cols-5 md:grid-cols-9 gap-2 text-center text-xs font-mono">
          <div className="p-2.5 rounded bg-slate-800/80 border border-slate-700">
            <span className="text-[10px] text-slate-400 block">Step 1</span>
            <span className="font-bold text-blue-400">Local CCTV</span>
            <span className="text-[10px] text-slate-500 block">Video / RTSP</span>
          </div>
          <div className="hidden md:flex items-center justify-center text-slate-500 font-bold">→</div>
          <div className="p-2.5 rounded bg-slate-800/80 border border-slate-700">
            <span className="text-[10px] text-slate-400 block">Step 2</span>
            <span className="font-bold text-emerald-400">Python/OpenCV</span>
            <span className="text-[10px] text-slate-500 block">Frame Decoder</span>
          </div>
          <div className="hidden md:flex items-center justify-center text-slate-500 font-bold">→</div>
          <div className="p-2.5 rounded bg-slate-800/80 border border-slate-700">
            <span className="text-[10px] text-slate-400 block">Step 3</span>
            <span className="font-bold text-amber-400">YOLO</span>
            <span className="text-[10px] text-slate-500 block">Object Detection</span>
          </div>
          <div className="hidden md:flex items-center justify-center text-slate-500 font-bold">→</div>
          <div className="p-2.5 rounded bg-slate-800/80 border border-slate-700">
            <span className="text-[10px] text-slate-400 block">Step 4</span>
            <span className="font-bold text-purple-400">BoT-SORT</span>
            <span className="text-[10px] text-slate-500 block">Object Tracker</span>
          </div>
          <div className="hidden md:flex items-center justify-center text-slate-500 font-bold">→</div>
          <div className="p-2.5 rounded bg-slate-800/80 border border-slate-700 col-span-2 sm:col-span-1">
            <span className="text-[10px] text-slate-400 block">Step 5</span>
            <span className="font-bold text-cyan-400">FastAPI</span>
            <span className="text-[10px] text-slate-500 block">:4000/video</span>
          </div>
        </div>
      </div>
    </div>
  );
}
