import React, { useState, useEffect } from 'react';
import {
  Camera,
  Activity,
  Layers,
  RefreshCw,
  Tag,
  Users,
  Cpu,
  AlertTriangle,
  CheckCircle2
} from 'lucide-react';

export default function CameraFeedCanvas({
  selectedCamera = 'cam_01',
  onSelectCamera,
  className = '',
  height = 'h-96',
  showControls = true,
  realtimeAnalytics = null
}) {
  const [showBoxes, setShowBoxes] = useState(true);
  const [showIds, setShowIds] = useState(true);
  const [showDwell, setShowDwell] = useState(true);
  const [fallbackFps, setFallbackFps] = useState(30.0);
  const [currentTime, setCurrentTime] = useState('');
  const [camId, setCamId] = useState(selectedCamera);
  const [isStreamConnected, setIsStreamConnected] = useState(true);
  const [streamRetryKey, setStreamRetryKey] = useState(0);

  // Local analytics state if not passed from parent
  const [localAnalytics, setLocalAnalytics] = useState({
    current_customers: 0,
    active_tracks: 0,
    unique_tracks_seen: 0,
    processing_fps: 0.0,
    video_status: 'stopped'
  });

  const handleRetryStream = () => {
    setIsStreamConnected(true);
    setStreamRetryKey((k) => k + 1);
  };

  useEffect(() => {
    setCamId(selectedCamera);
  }, [selectedCamera]);

  // Update clock
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentTime(now.toTimeString().split(' ')[0]);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Poll /api/analytics/current if not passed from props
  useEffect(() => {
    if (realtimeAnalytics) {
      setLocalAnalytics(realtimeAnalytics);
      return;
    }

    let isMounted = true;
    const fetchAnalytics = async () => {
      try {
        const res = await fetch('/api/analytics/current');
        if (res.ok) {
          const data = await res.json();
          if (isMounted) setLocalAnalytics(data);
        }
      } catch (err) {
        // Silently handle offline backend
      }
    };

    fetchAnalytics();
    const interval = setInterval(fetchAnalytics, 1000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [realtimeAnalytics]);

  const activeAnalytics = realtimeAnalytics || localAnalytics;
  const liveFps = camId === 'cam_01' ? activeAnalytics.processing_fps : fallbackFps;
  const livePeopleCount = camId === 'cam_01' ? activeAnalytics.current_customers : 8;

  // Camera presets
  const cameraMeta = {
    cam_01: {
      name: "Camera 01 — Entrance (Live AI Edge)",
      displayName: "Camera 01",
      zone: "Entrance Gate",
      peopleCount: 8,
      inCount: 1482,
      outCount: 1444,
      bgGradient: "from-slate-900 via-slate-800 to-slate-900"
    },
    cam_02: {
      name: "Camera 2 — Aisle (Groceries)",
      displayName: "Camera 2",
      zone: "Aisle 1 & Fresh Produce",
      peopleCount: 14,
      inCount: 890,
      outCount: 876,
      bgGradient: "from-slate-900 via-slate-850 to-slate-900"
    },
    cam_03: {
      name: "Camera 3 — Checkout Lanes",
      displayName: "Camera 3",
      zone: "Checkout Counters 1-4",
      peopleCount: 5,
      inCount: 654,
      outCount: 649,
      bgGradient: "from-slate-900 via-slate-800 to-slate-950"
    }
  };

  const currentMeta = cameraMeta[camId] || cameraMeta.cam_01;

  // Simulated bounding box actors based on camera
  const actors = {
    cam_01: [
      { id: 102, x: 22, y: 38, w: 10, h: 28, label: "Person 96%", dwell: "18s", color: "#10b981", dir: "Entering" },
      { id: 104, x: 38, y: 44, w: 11, h: 32, label: "Person 93%", dwell: "42s", color: "#10b981", dir: "Entering" },
      { id: 105, x: 62, y: 32, w: 9, h: 26, label: "Person 89%", dwell: "1m 12s", color: "#3b82f6", dir: "Browsing" },
      { id: 108, x: 78, y: 50, w: 12, h: 34, label: "Person 95%", dwell: "24s", color: "#f59e0b", dir: "Exiting" },
    ],
    cam_02: [
      { id: 201, x: 18, y: 36, w: 12, h: 34, label: "Person 95%", dwell: "3m 40s", color: "#10b981", dir: "At Shelf A" },
      { id: 204, x: 34, y: 42, w: 11, h: 32, label: "Person 92%", dwell: "1m 15s", color: "#3b82f6", dir: "Browsing" },
      { id: 207, x: 52, y: 38, w: 12, h: 35, label: "Person 97%", dwell: "4m 20s", color: "#f59e0b", dir: "At Shelf B" },
      { id: 211, x: 74, y: 45, w: 13, h: 36, label: "Person 91%", dwell: "2m 05s", color: "#10b981", dir: "In Transit" },
    ],
    cam_03: [
      { id: 301, x: 26, y: 40, w: 11, h: 32, label: "Person 96%", dwell: "1m 10s", color: "#10b981", dir: "Lane 1" },
      { id: 303, x: 48, y: 35, w: 10, h: 30, label: "Person 94%", dwell: "3m 35s", color: "#f59e0b", dir: "Lane 2 (#1)" },
      { id: 305, x: 54, y: 46, w: 11, h: 32, label: "Person 92%", dwell: "2m 15s", color: "#f59e0b", dir: "Lane 2 (#2)" },
      { id: 308, x: 60, y: 56, w: 12, h: 33, label: "Person 89%", dwell: "55s", color: "#f59e0b", dir: "Lane 2 (#3)" },
      { id: 312, x: 78, y: 42, w: 10, h: 30, label: "Person 95%", dwell: "1m 00s", color: "#10b981", dir: "Lane 3" },
    ]
  };

  const currentActors = actors[camId] || actors.cam_01;

  return (
    <div className={`relative bg-slate-950 rounded-xl overflow-hidden border border-slate-800 shadow-md ${className}`}>
      {/* CCTV Top Overlay Banner */}
      <div className="absolute top-0 left-0 right-0 p-3 bg-gradient-to-b from-black/90 via-black/50 to-transparent z-20 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {/* LIVE / PROCESSING Badge */}
          {camId === 'cam_01' ? (
            <span className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded text-white font-extrabold text-[11px] tracking-wider uppercase shadow-xs ${
              activeAnalytics.video_status === 'processing'
                ? 'bg-emerald-600'
                : activeAnalytics.video_status === 'error'
                ? 'bg-rose-600'
                : 'bg-amber-600'
            }`}>
              <span className={`w-2 h-2 rounded-full bg-white ${activeAnalytics.video_status === 'processing' ? 'animate-pulse' : ''}`}></span>
              {activeAnalytics.video_status === 'processing' ? 'LIVE / PROCESSING' : activeAnalytics.video_status.toUpperCase()}
            </span>
          ) : (
            <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-rose-600 text-white font-extrabold text-[11px] tracking-wider uppercase shadow-xs">
              <span className="w-2 h-2 rounded-full bg-white animate-pulse"></span>
              LIVE
            </span>
          )}

          {/* Camera Info */}
          <div className="text-white font-semibold flex items-center gap-1.5">
            <Camera className="w-3.5 h-3.5 text-blue-400" />
            <span>{camId === 'cam_01' ? 'Camera 01 — Store Local Video' : currentMeta.name}</span>
          </div>

          <span className="hidden sm:inline-block text-slate-400">|</span>
          <span className="hidden sm:inline-block text-slate-300 font-mono text-[11px]">{currentMeta.zone}</span>

          {/* Connection Status */}
          {camId === 'cam_01' && (
            <span className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
              isStreamConnected && activeAnalytics.video_status === 'processing'
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${
                isStreamConnected && activeAnalytics.video_status === 'processing' ? 'bg-emerald-400' : 'bg-amber-400 animate-ping'
              }`}></span>
              {isStreamConnected && activeAnalytics.video_status === 'processing' ? 'Connected (127.0.0.1:4000)' : 'Reconnecting...'}
            </span>
          )}

          {/* AI Processing Status */}
          <div className="hidden sm:flex items-center gap-1.5 px-2 py-0.5 rounded bg-blue-500/20 border border-blue-500/30 text-blue-300 text-[11px] font-mono">
            <Cpu className="w-3 h-3 text-blue-400" />
            <span>{camId === 'cam_01' ? 'AI: YOLO11n + BoT-SORT' : 'AI Processing Active'}</span>
          </div>
        </div>

        {/* Live System Diagnostics */}
        <div className="flex items-center gap-3 text-slate-300 font-mono text-[11px]">
          <div className="flex items-center gap-1 text-emerald-400 font-semibold">
            <Activity className="w-3.5 h-3.5" />
            <span>{liveFps} FPS</span>
          </div>
          <span className="hidden md:inline text-slate-400">1080p</span>
          <span className="text-slate-200 bg-slate-900/80 px-2 py-0.5 rounded border border-slate-700/80">
            {currentTime || '00:00:00'}
          </span>
        </div>
      </div>

      {/* Screen Aspect / Canvas Container */}
      <div className={`w-full ${height} relative overflow-hidden flex items-center justify-center bg-slate-950`}>
        {camId === 'cam_01' ? (
          <div className="relative w-full h-full flex items-center justify-center bg-black">
            <img
              key={`stream-${streamRetryKey}`}
              src={`/video?t=${streamRetryKey}`}
              alt="RetailEye AI Live Feed"
              className="w-full h-full object-contain select-none"
              onLoad={() => setIsStreamConnected(true)}
              onError={() => setIsStreamConnected(false)}
            />

            {/* Offline or Reconnecting Fallback Overlay */}
            {!isStreamConnected && (
              <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center text-slate-300 z-10">
                <AlertTriangle className="w-10 h-10 text-amber-400 mb-2 animate-bounce" />
                <h4 className="text-base font-bold text-white">Stream Unavailable</h4>
                <p className="text-xs text-slate-400 mt-1 max-w-md">
                  Waiting for MJPEG video stream on <code className="text-blue-400 font-mono">http://127.0.0.1:4000/video</code>. Ensure backend is running.
                </p>
                <button
                  onClick={handleRetryStream}
                  className="mt-3 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-sm transition"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry Connection
                </button>
              </div>
            )}
          </div>
        ) : (
          /* Synthetic Architectural Retail Environment Drawing */
          <svg
            viewBox="0 0 1000 600"
            className="w-full h-full object-cover select-none"
            preserveAspectRatio="none"
          >
          <defs>
            <linearGradient id="floorGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#1e293b" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
            <linearGradient id="shelfGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="100%" stopColor="#1e293b" />
            </linearGradient>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#334155" strokeWidth="0.4" strokeOpacity="0.4" />
            </pattern>
          </defs>

          {/* Perspective Store Floor Grid */}
          <rect width="1000" height="600" fill="url(#floorGrad)" />
          <rect width="1000" height="600" fill="url(#grid)" />

          {/* Perspective Store Walls and Infrastructure depending on Camera */}
          {camId === 'cam_01' && (
            <g opacity="0.8">
              {/* Glass Entrance Gate */}
              <polygon points="150,0 850,0 950,220 50,220" fill="#0f172a" stroke="#475569" strokeWidth="1.5" />
              <line x1="500" y1="0" x2="500" y2="220" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="4 2" />
              <text x="500" y="45" fill="#38bdf8" textAnchor="middle" fontSize="14" fontFamily="monospace">
                AUTOMATIC SLIDING DOORS [ENTRY SENSOR ACTIVE]
              </text>
              {/* Tripwire Counting Line */}
              <line x1="80" y1="260" x2="920" y2="260" stroke="#10b981" strokeWidth="2" strokeDasharray="6 4" opacity="0.8" />
              <rect x="420" y="248" width="160" height="22" rx="4" fill="#10b981" opacity="0.9" />
              <text x="500" y="263" fill="#0f172a" textAnchor="middle" fontSize="11" fontWeight="bold">
                TRIPWIRE IN/OUT BOUNDARY
              </text>
            </g>
          )}

          {camId === 'cam_02' && (
            <g opacity="0.85">
              {/* Left Shelf Rack A */}
              <polygon points="0,60 220,120 220,580 0,600" fill="url(#shelfGrad)" stroke="#64748b" strokeWidth="1.5" />
              <line x1="0" y1="200" x2="220" y2="230" stroke="#94a3b8" strokeWidth="2" />
              <line x1="0" y1="340" x2="220" y2="360" stroke="#94a3b8" strokeWidth="2" />
              <line x1="0" y1="460" x2="220" y2="470" stroke="#94a3b8" strokeWidth="2" />
              <text x="90" y="100" fill="#cbd5e1" fontSize="14" fontWeight="bold">SHELF RACK A</text>

              {/* Right Shelf Rack B */}
              <polygon points="1000,60 780,120 780,580 1000,600" fill="url(#shelfGrad)" stroke="#64748b" strokeWidth="1.5" />
              <line x1="1000" y1="200" x2="780" y2="230" stroke="#94a3b8" strokeWidth="2" />
              <line x1="1000" y1="340" x2="780" y2="360" stroke="#94a3b8" strokeWidth="2" />
              <line x1="1000" y1="460" x2="780" y2="470" stroke="#94a3b8" strokeWidth="2" />
              <text x="890" y="100" fill="#cbd5e1" fontSize="14" fontWeight="bold">SHELF RACK B</text>

              {/* Overhead Aisle Marker */}
              <rect x="380" y="30" width="240" height="35" rx="4" fill="#1e293b" stroke="#3b82f6" strokeWidth="1.5" />
              <text x="500" y="53" fill="#60a5fa" textAnchor="middle" fontSize="13" fontWeight="bold">
                AISLE 1: GROCERIES & BREAKFAST
              </text>
            </g>
          )}

          {camId === 'cam_03' && (
            <g opacity="0.85">
              {/* Checkout Counters 1, 2, 3 */}
              {/* Counter 1 */}
              <polygon points="120,200 320,200 340,480 100,480" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
              <rect x="150" y="170" width="140" height="26" rx="4" fill="#0f172a" stroke="#10b981" strokeWidth="1" />
              <text x="220" y="187" fill="#34d399" textAnchor="middle" fontSize="12" fontWeight="bold">LANE 1 (EXPRESS)</text>

              {/* Counter 2 */}
              <polygon points="400,200 600,200 620,480 380,480" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
              <rect x="430" y="170" width="140" height="26" rx="4" fill="#0f172a" stroke="#f59e0b" strokeWidth="1" />
              <text x="500" y="187" fill="#fbbf24" textAnchor="middle" fontSize="12" fontWeight="bold">LANE 2 (STANDARD)</text>

              {/* Counter 3 */}
              <polygon points="680,200 880,200 900,480 660,480" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
              <rect x="710" y="170" width="140" height="26" rx="4" fill="#0f172a" stroke="#3b82f6" strokeWidth="1" />
              <text x="780" y="187" fill="#60a5fa" textAnchor="middle" fontSize="12" fontWeight="bold">LANE 3 (CARD ONLY)</text>

              {/* Delineated Queue Staging Zone */}
              <rect x="360" y="240" width="280" height="300" fill="none" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="5 5" opacity="0.6" />
              <text x="500" y="555" fill="#f59e0b" textAnchor="middle" fontSize="11" fontWeight="bold">
                QUEUE ROI ZONE: 3 CUSTOMERS DETECTED
              </text>
            </g>
          )}

          {/* Render Human Silhouettes / Actors */}
          {currentActors.map((actor) => {
            const px = actor.x * 10;
            const py = actor.y * 6;
            const pw = actor.w * 10;
            const ph = actor.h * 6;
            const cx = px + pw / 2;

            return (
              <g key={actor.id} opacity="0.95">
                {/* Simulated person body avatar */}
                <ellipse cx={cx} cy={py + ph * 0.22} rx={pw * 0.22} ry={pw * 0.26} fill="#475569" />
                <path
                  d={`M ${cx - pw * 0.35} ${py + ph} L ${cx - pw * 0.25} ${py + ph * 0.38} Q ${cx} ${py + ph * 0.32} ${cx + pw * 0.25} ${py + ph * 0.38} L ${cx + pw * 0.35} ${py + ph} Z`}
                  fill="#334155"
                />

                {/* AI Detection Bounding Box */}
                {showBoxes && (
                  <rect
                    x={px}
                    y={py}
                    width={pw}
                    height={ph}
                    fill={actor.color}
                    fillOpacity="0.08"
                    stroke={actor.color}
                    strokeWidth="2"
                    rx="3"
                  />
                )}

                {/* AI Label & Tracking Tag */}
                {showBoxes && (
                  <g>
                    {/* Top Tag */}
                    <rect
                      x={px}
                      y={py - 22}
                      width={showIds ? 130 : 95}
                      height="20"
                      rx="3"
                      fill="#0f172a"
                      stroke={actor.color}
                      strokeWidth="1.5"
                    />
                    <text
                      x={px + 6}
                      y={py - 8}
                      fill="#ffffff"
                      fontSize="11"
                      fontFamily="monospace"
                      fontWeight="bold"
                    >
                      {showIds ? `#${actor.id} ` : ''}{actor.label}
                    </text>

                    {/* Dwell Time Subtag */}
                    {showDwell && (
                      <>
                        <rect
                          x={px}
                          y={py + ph + 4}
                          width="90"
                          height="18"
                          rx="3"
                          fill="#0f172a"
                          opacity="0.9"
                          stroke="#64748b"
                          strokeWidth="1"
                        />
                        <text
                          x={px + 6}
                          y={py + ph + 17}
                          fill="#94a3b8"
                          fontSize="10"
                          fontFamily="monospace"
                        >
                          Dwell: {actor.dwell}
                        </text>
                      </>
                    )}
                  </g>
                )}
              </g>
            );
          })}
          </svg>
        )}

        {/* Scanline CRT overlay effect */}
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-transparent via-cyan-500/5 to-transparent h-12 w-full scanline z-10"></div>

        {/* Floating Metrics Pill on Canvas (bottom right) */}
        <div className="absolute bottom-3 right-3 bg-slate-900/90 backdrop-blur-md px-3 py-1.5 rounded-lg border border-slate-700/80 text-white flex items-center gap-3 md:gap-4 text-xs font-mono shadow-lg z-20">
          <div className="flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-slate-400">People Count:</span>
            <span className="font-bold text-white">{livePeopleCount} Detected</span>
          </div>
          {camId === 'cam_01' ? (
            <>
              <div className="hidden sm:flex items-center gap-1.5 border-l border-slate-700 pl-3">
                <Cpu className="w-3.5 h-3.5 text-blue-400" />
                <span className="text-slate-400">Active Tracks:</span>
                <span className="font-bold text-blue-400">{activeAnalytics.active_tracks}</span>
              </div>
              <div className="hidden md:flex items-center gap-1.5 border-l border-slate-700 pl-3">
                <span className="text-slate-400">Unique Seen:</span>
                <span className="font-bold text-emerald-400">{activeAnalytics.unique_tracks_seen}</span>
              </div>
            </>
          ) : (
            <>
              <div className="hidden sm:flex items-center gap-1.5 border-l border-slate-700 pl-3">
                <span className="text-slate-400">Confidence:</span>
                <span className="font-bold text-emerald-400">&gt; 92%</span>
              </div>
              <div className="hidden md:flex items-center gap-1.5 border-l border-slate-700 pl-3">
                <span className="text-slate-400">Inference:</span>
                <span className="font-bold text-blue-400">16.2 ms</span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Bottom Camera Toolbar */}
      {showControls && (
        <div className="p-3 bg-slate-900 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* Camera Selector Pills */}
          <div className="flex items-center gap-1.5">
            {Object.keys(cameraMeta).map((key) => {
              const cam = cameraMeta[key];
              const isSelected = camId === key;
              return (
                <button
                  key={key}
                  onClick={() => {
                    setCamId(key);
                    if (onSelectCamera) onSelectCamera(key);
                  }}
                  className={`px-3 py-1.5 rounded-lg font-medium transition cursor-pointer flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700'
                  }`}
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>{key === 'cam_01' ? 'Camera 01 (Live AI)' : cam.displayName || cam.name.split(' — ')[0]}</span>
                </button>
              );
            })}
          </div>

          {/* Toggle Controls or Stream Controls depending on Camera */}
          {camId === 'cam_01' ? (
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1.5 rounded-md font-mono text-emerald-300 bg-emerald-500/20 border border-emerald-500/30 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>AI Ingest: YOLO + BoT-SORT Active</span>
              </span>
              <button
                onClick={handleRetryStream}
                className="px-2.5 py-1.5 rounded-md font-medium transition flex items-center gap-1.5 cursor-pointer bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 border border-slate-700"
                title="Reload Stream"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reload</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowBoxes(!showBoxes)}
                className={`px-2.5 py-1.5 rounded-md font-medium transition flex items-center gap-1.5 cursor-pointer ${
                  showBoxes
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'bg-slate-800 text-slate-400 border border-slate-700'
                }`}
                title="Toggle YOLO Bounding Boxes"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Bounding Boxes: {showBoxes ? 'ON' : 'OFF'}</span>
              </button>

              <button
                onClick={() => setShowIds(!showIds)}
                className={`px-2.5 py-1.5 rounded-md font-medium transition flex items-center gap-1.5 cursor-pointer ${
                  showIds
                    ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                    : 'bg-slate-800 text-slate-400 border border-slate-700'
                }`}
                title="Toggle Anonymous Tracking IDs"
              >
                <Tag className="w-3.5 h-3.5" />
                <span>Track IDs: {showIds ? 'ON' : 'OFF'}</span>
              </button>

              <button
                onClick={() => setShowDwell(!showDwell)}
                className={`hidden sm:flex px-2.5 py-1.5 rounded-md font-medium transition items-center gap-1.5 cursor-pointer ${
                  showDwell
                    ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                    : 'bg-slate-800 text-slate-400 border border-slate-700'
                }`}
                title="Toggle Dwell Time Tags"
              >
                <Activity className="w-3.5 h-3.5" />
                <span>Dwell Tags</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
