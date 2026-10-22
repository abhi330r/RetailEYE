import React, { useState } from 'react';
import {
  Boxes,
  Camera,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  Eye,
  Info
} from 'lucide-react';

export default function ShelfVisualizer({ onSelectProduct }) {
  const [selectedRack, setSelectedRack] = useState('rack_a');

  const racks = {
    rack_a: {
      title: "Shelf Rack A — Aisle 1 (Grains & Condiments)",
      camera: "Camera 2 — Aisle",
      tiers: [
        {
          id: 'tier_1',
          name: 'Tier 1 (Top Shelf)',
          product: 'Crispy Oat Crunch Cereal 400g',
          status: 'normal',
          detected: 14,
          capacity: 16,
          confidence: '96.4%',
          color: '#10b981',
          itemsVisual: [true, true, true, true, true, true, true, true, true, true, true, true, true, true, false, false],
          boxLabel: 'Normal Stock (14/16)'
        },
        {
          id: 'tier_2',
          name: 'Tier 2 (Eye-Level)',
          product: 'Italian Fusilli Durum Pasta 500g',
          status: 'normal',
          detected: 11,
          capacity: 12,
          confidence: '95.2%',
          color: '#10b981',
          itemsVisual: [true, true, true, true, true, true, true, true, true, true, true, false],
          boxLabel: 'Normal Stock (11/12)'
        },
        {
          id: 'tier_3',
          name: 'Tier 3 (Middle/Lower)',
          product: 'Cold Pressed Olive Oil 500ml',
          status: 'out_of_stock',
          detected: 0,
          capacity: 8,
          confidence: '98.1%',
          color: '#ef4444',
          itemsVisual: [false, false, false, false, false, false, false, false],
          boxLabel: 'OUT OF STOCK GAP (0/8)'
        }
      ]
    },
    rack_b: {
      title: "Shelf Rack B — Aisle 2 (Dairy & Healthy Spreads)",
      camera: "Camera 2 — Aisle",
      tiers: [
        {
          id: 'tier_1',
          name: 'Tier 1 (Top Shelf)',
          product: 'Sparkling Mineral Water 750ml',
          status: 'normal',
          detected: 18,
          capacity: 20,
          confidence: '97.0%',
          color: '#10b981',
          itemsVisual: [true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, false, false],
          boxLabel: 'Normal Stock (18/20)'
        },
        {
          id: 'tier_2',
          name: 'Tier 2 (Eye-Level)',
          product: 'Organic Farm Whole Milk 1L',
          status: 'low_stock',
          detected: 2,
          capacity: 12,
          confidence: '94.8%',
          color: '#f59e0b',
          itemsVisual: [true, true, false, false, false, false, false, false, false, false, false, false],
          boxLabel: 'LOW STOCK ALERT (2/12)'
        },
        {
          id: 'tier_3',
          name: 'Tier 3 (Middle)',
          product: 'Organic Roasted Almond Butter 250g',
          status: 'low_stock',
          detected: 1,
          capacity: 8,
          confidence: '92.6%',
          color: '#f59e0b',
          itemsVisual: [true, false, false, false, false, false, false, false],
          boxLabel: 'LOW STOCK ALERT (1/8)'
        }
      ]
    }
  };

  const currentRack = racks[selectedRack] || racks.rack_a;

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5">
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-slate-800 text-base">Visible Shelf Monitoring</h3>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-blue-100 text-blue-700">
              Camera AI ROI
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Detects shelf vacancy and stock presence in camera line-of-sight.
          </p>
        </div>

        {/* Rack Switcher Buttons */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-lg text-xs font-semibold">
          <button
            onClick={() => setSelectedRack('rack_a')}
            className={`px-3 py-1.5 rounded-md transition cursor-pointer ${
              selectedRack === 'rack_a'
                ? 'bg-white text-blue-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Shelf Rack A
          </button>
          <button
            onClick={() => setSelectedRack('rack_b')}
            className={`px-3 py-1.5 rounded-md transition cursor-pointer ${
              selectedRack === 'rack_b'
                ? 'bg-white text-blue-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Shelf Rack B
          </button>
        </div>
      </div>

      {/* Info & Camera Bar */}
      <div className="py-2.5 px-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-xs text-slate-600">
        <div className="flex items-center gap-1.5">
          <Camera className="w-3.5 h-3.5 text-blue-600" />
          <span className="font-semibold text-slate-700">{currentRack.camera}</span>
          <span className="text-slate-400">•</span>
          <span className="font-mono text-[11px] text-slate-500">Angle: 45° Overhead Shelf View</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Normal
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-amber-500"></span> Low Stock
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-rose-500"></span> Out of Stock
          </span>
        </div>
      </div>

      {/* Shelf Representation Area */}
      <div className="space-y-4 pt-4">
        {currentRack.tiers.map((tier) => {
          const isOut = tier.status === 'out_of_stock';
          const isLow = tier.status === 'low_stock';
          const fillPercent = Math.round((tier.detected / tier.capacity) * 100);

          return (
            <div
              key={tier.id}
              className={`p-3.5 rounded-xl border transition-all ${
                isOut
                  ? 'border-red-300 bg-red-50/20'
                  : isLow
                  ? 'border-amber-300 bg-amber-50/20'
                  : 'border-slate-200 bg-slate-50/50'
              }`}
            >
              {/* Tier Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200">
                    {tier.name}
                  </span>
                  <span className="font-bold text-sm text-slate-800">{tier.product}</span>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full flex items-center gap-1 ${
                      isOut
                        ? 'bg-rose-100 text-rose-700 border border-rose-200'
                        : isLow
                        ? 'bg-amber-100 text-amber-700 border border-amber-200'
                        : 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                    }`}
                  >
                    {isOut && <AlertCircle className="w-3 h-3" />}
                    {isLow && <AlertTriangle className="w-3 h-3" />}
                    {!isOut && !isLow && <CheckCircle2 className="w-3 h-3" />}
                    <span>{tier.boxLabel}</span>
                  </span>

                  <span className="text-[11px] font-mono text-slate-500">
                    AI Conf: {tier.confidence}
                  </span>
                </div>
              </div>

              {/* Physical Shelf Rack Simulation (Visual Slot Bar) */}
              <div className="relative bg-slate-900 rounded-lg p-3 border border-slate-800 shadow-inner overflow-hidden">
                {/* Shelf Backboard Grid */}
                <div className="absolute inset-0 bg-gradient-to-b from-slate-950 to-slate-900 opacity-90"></div>

                <div className="relative z-10">
                  <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono mb-2">
                    <span>Shelf Visual Presence: {tier.detected} / {tier.capacity} Units</span>
                    <span className={isOut ? 'text-rose-400 font-bold' : isLow ? 'text-amber-400 font-bold' : 'text-emerald-400 font-bold'}>
                      {fillPercent}% Availability
                    </span>
                  </div>

                  {/* Render Visual Products on Shelf */}
                  <div className="grid grid-cols-8 sm:grid-cols-12 md:grid-cols-16 gap-1.5 h-14 bg-slate-800/80 p-2 rounded border border-slate-700/80 items-end">
                    {tier.itemsVisual.map((hasItem, idx) => (
                      <div
                        key={idx}
                        className={`h-full rounded-sm flex items-center justify-center transition-all ${
                          hasItem
                            ? isLow
                              ? 'bg-gradient-to-t from-amber-600 to-amber-400 shadow-xs'
                              : 'bg-gradient-to-t from-emerald-600 to-emerald-400 shadow-xs'
                            : 'bg-slate-900 border border-dashed border-rose-500/40'
                        }`}
                        title={hasItem ? `Item Unit #${idx + 1} Detected` : `Empty Slot #${idx + 1}`}
                      >
                        {hasItem ? (
                          <div className="w-1.5 h-6 bg-white/30 rounded-xs"></div>
                        ) : (
                          <span className="text-[9px] text-rose-400/80 font-mono">0</span>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Empty Gap Alert Highlight if out of stock */}
                  {isOut && (
                    <div className="mt-2 py-1 px-2.5 rounded bg-rose-950/80 border border-rose-500/60 text-rose-300 text-xs flex items-center gap-2">
                      <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      <span>
                        <strong>Visual Void Detected:</strong> Shelf tier is completely vacant. Trigger replenishment notification to floor staff.
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Camera-Based Shelf Notice */}
      <div className="mt-4 p-3 bg-blue-50/70 border border-blue-200/80 rounded-lg flex items-start gap-2 text-xs text-blue-900">
        <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
        <p>
          <strong>Computer Vision Scope:</strong> The inventory intelligence displays <em>visible front-facing shelf stock</em> in the CCTV camera’s line-of-sight. It is designed for prompt shelf restock triggers, not warehouse back-room ledger counts.
        </p>
      </div>
    </div>
  );
}
