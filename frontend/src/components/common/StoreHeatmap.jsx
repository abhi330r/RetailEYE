import React, { useState } from 'react';
import { ShieldCheck, Info, MapPin, Eye } from 'lucide-react';

export default function StoreHeatmap({ className = '' }) {
  const [hoveredZone, setHoveredZone] = useState(null);

  const zones = [
    {
      id: 'entrance',
      name: 'Main Entrance & Foyer',
      traffic: 'High (32%)',
      footfall: 482,
      dwell: '2.1 min',
      intensity: 0.85,
      color: '#f97316', // Orange-red
      coords: { x: 50, y: 380, w: 260, h: 140 },
      type: 'Entry / Exit'
    },
    {
      id: 'aisle_1',
      name: 'Aisle 1 — Groceries & Snacks',
      traffic: 'Very High (26%)',
      footfall: 394,
      dwell: '16.4 min',
      intensity: 0.95,
      color: '#ef4444', // Red (Hottest spot)
      coords: { x: 50, y: 70, w: 260, h: 260 },
      type: 'High Engagement'
    },
    {
      id: 'aisle_2',
      name: 'Aisle 2 — Beverages & Dairy',
      traffic: 'Moderate (23%)',
      footfall: 341,
      dwell: '11.2 min',
      intensity: 0.75,
      color: '#f59e0b', // Amber
      coords: { x: 370, y: 70, w: 260, h: 260 },
      type: 'Frequent Stops'
    },
    {
      id: 'aisle_3',
      name: 'Aisle 3 — Household & Cleaning',
      traffic: 'Low-Moderate (14%)',
      footfall: 215,
      dwell: '8.5 min',
      intensity: 0.45,
      color: '#3b82f6', // Blue
      coords: { x: 690, y: 70, w: 260, h: 260 },
      type: 'Browsing'
    },
    {
      id: 'checkout',
      name: 'Checkout & Billing Area',
      traffic: 'High (19%)',
      footfall: 265,
      dwell: '4.3 min',
      intensity: 0.80,
      color: '#f97316', // Orange
      coords: { x: 370, y: 380, w: 580, h: 140 },
      type: 'Checkout Waiting'
    }
  ];

  return (
    <div className={`bg-white rounded-xl border border-slate-200 shadow-xs p-5 ${className}`}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-3 border-b border-slate-100 gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-slate-800 text-base">Store Movement Heatmap</h3>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-purple-100 text-purple-700">
              Centroid Density
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Hover over zones to inspect foot traffic density and shopper dwell concentrations.
          </p>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-2 text-xs font-medium text-slate-600 bg-slate-50 p-1.5 rounded-lg border border-slate-200">
          <span className="text-[11px] text-slate-500">Traffic:</span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span> Low
          </span>
          <span>→</span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span> Moderate
          </span>
          <span>→</span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span> High
          </span>
        </div>
      </div>

      {/* Heatmap Floor Plan Container */}
      <div className="relative mt-4 bg-slate-900 rounded-xl overflow-hidden p-4 border border-slate-800 shadow-inner">
        {/* SVG Floorplan with Glow Heatmaps */}
        <div className="w-full aspect-[16/9] max-h-[380px]">
          <svg viewBox="0 0 1000 560" className="w-full h-full">
            <defs>
              {/* Blur filter for smooth heat dispersion */}
              <filter id="heatBlur" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="30" />
              </filter>
              <radialGradient id="hotSpotAisle1" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#ef4444" stopOpacity="0.8" />
                <stop offset="60%" stopColor="#f97316" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="hotSpotEntrance" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#f97316" stopOpacity="0.75" />
                <stop offset="70%" stopColor="#f59e0b" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="hotSpotCheckout" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#f97316" stopOpacity="0.75" />
                <stop offset="60%" stopColor="#f59e0b" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
              </radialGradient>
              <pattern id="floorTiles" width="20" height="20" patternUnits="userSpaceOnUse">
                <rect width="20" height="20" fill="#0f172a" stroke="#1e293b" strokeWidth="0.5" />
              </pattern>
            </defs>

            {/* Base Grid */}
            <rect width="1000" height="560" fill="url(#floorTiles)" rx="8" />

            {/* Store Boundary Wall */}
            <rect x="20" y="20" width="960" height="520" fill="none" stroke="#475569" strokeWidth="2.5" rx="6" />

            {/* Heat Dispersions (Glow Circles) */}
            <circle cx="180" cy="180" r="140" fill="url(#hotSpotAisle1)" filter="url(#heatBlur)" />
            <circle cx="180" cy="440" r="120" fill="url(#hotSpotEntrance)" filter="url(#heatBlur)" />
            <circle cx="500" cy="190" r="110" fill="#f59e0b" fillOpacity="0.45" filter="url(#heatBlur)" />
            <circle cx="820" cy="190" r="90" fill="#3b82f6" fillOpacity="0.35" filter="url(#heatBlur)" />
            <circle cx="660" cy="440" r="150" fill="url(#hotSpotCheckout)" filter="url(#heatBlur)" />

            {/* Architectural Room Zones */}
            {zones.map((zone) => {
              const isHovered = hoveredZone?.id === zone.id;
              return (
                <g
                  key={zone.id}
                  className="cursor-pointer transition-all"
                  onMouseEnter={() => setHoveredZone(zone)}
                  onMouseLeave={() => setHoveredZone(null)}
                >
                  {/* Zone Boundary Box */}
                  <rect
                    x={zone.coords.x}
                    y={zone.coords.y}
                    width={zone.coords.w}
                    height={zone.coords.h}
                    rx="8"
                    fill={zone.color}
                    fillOpacity={isHovered ? 0.25 : 0.12}
                    stroke={zone.color}
                    strokeWidth={isHovered ? 3 : 1.5}
                    strokeDasharray={isHovered ? "none" : "6 4"}
                  />

                  {/* Zone Center Label Pill */}
                  <rect
                    x={zone.coords.x + zone.coords.w / 2 - 95}
                    y={zone.coords.y + 15}
                    width="190"
                    height="28"
                    rx="6"
                    fill="#0f172a"
                    stroke={zone.color}
                    strokeWidth="1.5"
                  />
                  <text
                    x={zone.coords.x + zone.coords.w / 2}
                    y={zone.coords.y + 33}
                    fill="#ffffff"
                    fontSize="11"
                    fontFamily="sans-serif"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    {zone.name.split(' — ')[0]}
                  </text>

                  {/* Metrics Badge */}
                  <text
                    x={zone.coords.x + zone.coords.w / 2}
                    y={zone.coords.y + zone.coords.h / 2 + 5}
                    fill={zone.color}
                    fontSize="13"
                    fontFamily="monospace"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    {zone.traffic} • {zone.dwell}
                  </text>

                  {/* Little Footprint dots */}
                  <circle cx={zone.coords.x + 30} cy={zone.coords.y + zone.coords.h - 30} r="4" fill={zone.color} opacity="0.8" />
                  <circle cx={zone.coords.x + 50} cy={zone.coords.y + zone.coords.h - 45} r="4" fill={zone.color} opacity="0.8" />
                  <circle cx={zone.coords.x + 70} cy={zone.coords.y + zone.coords.h - 30} r="4" fill={zone.color} opacity="0.8" />
                </g>
              );
            })}

            {/* Store Entry Door Vector */}
            <g transform="translate(180, 520)">
              <rect x="-40" y="-8" width="80" height="16" fill="#10b981" rx="3" />
              <text x="0" y="4" fill="#0f172a" fontSize="10" fontWeight="bold" textAnchor="middle">
                MAIN ENTRANCE
              </text>
            </g>

            {/* Checkout Gates */}
            <g transform="translate(660, 520)">
              <rect x="-60" y="-8" width="120" height="16" fill="#3b82f6" rx="3" />
              <text x="0" y="4" fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">
                STORE EXIT
              </text>
            </g>
          </svg>
        </div>

        {/* Hover Information Floating Box */}
        {hoveredZone && (
          <div className="absolute top-4 right-4 bg-slate-950/95 backdrop-blur-md p-3.5 rounded-xl border border-slate-700 text-white text-xs max-w-xs shadow-xl animate-in fade-in">
            <div className="flex items-center gap-1.5 mb-1 text-blue-400 font-bold">
              <MapPin className="w-3.5 h-3.5" />
              <span>{hoveredZone.name}</span>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-2 font-mono text-[11px]">
              <div>
                <span className="text-slate-400 block">Footfall Visits:</span>
                <span className="font-bold text-white text-sm">{hoveredZone.footfall} shoppers</span>
              </div>
              <div>
                <span className="text-slate-400 block">Avg Dwell Time:</span>
                <span className="font-bold text-emerald-400 text-sm">{hoveredZone.dwell}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Traffic Density:</span>
                <span className="font-bold text-amber-400 text-sm">{hoveredZone.traffic}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Zone Profile:</span>
                <span className="font-bold text-slate-300 text-sm">{hoveredZone.type}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Anonymous Privacy Assurance Note */}
      <div className="mt-4 p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-2.5 text-xs text-slate-600">
        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
        <p>
          <strong>Privacy-Preserving Edge Analytics:</strong> All heatmap distributions are synthesized from anonymous bounding-box centroids.
          <span className="hidden sm:inline"> No facial recognition, biometric profiles, gender estimation, or identity tagging is performed.</span>
        </p>
      </div>
    </div>
  );
}
