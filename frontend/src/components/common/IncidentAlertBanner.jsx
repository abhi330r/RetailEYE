import React from 'react';
import {
  ShieldAlert,
  AlertTriangle,
  ArrowRight,
  Check,
  X,
  Camera,
  Flame,
  Radio,
  Eye
} from 'lucide-react';

export default function IncidentAlertBanner({
  activeIncident, // 'theft' | 'fallen_product' | null
  onNavigateToCamera,
  onResolveIncident,
  onTriggerIncident
}) {
  if (!activeIncident) {
    return (
      <div className="mb-4 flex items-center justify-between bg-slate-900/90 text-slate-300 px-4 py-2 rounded-xl text-xs border border-slate-800">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span className="text-slate-400 font-mono">Edge CCTV AI Shield:</span>
          <span>Zero security breaches or floor hazards currently detected.</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onTriggerIncident('theft')}
            className="px-2.5 py-1 rounded-md bg-rose-950/80 text-rose-300 border border-rose-800/60 hover:bg-rose-900 font-semibold cursor-pointer transition flex items-center gap-1"
            title="Simulate shoplifter concealing item inside jacket"
          >
            <ShieldAlert className="w-3 h-3 text-rose-400" />
            <span>Simulate Theft (Cam 2)</span>
          </button>
          <button
            onClick={() => onTriggerIncident('fallen_product')}
            className="px-2.5 py-1 rounded-md bg-amber-950/80 text-amber-300 border border-amber-800/60 hover:bg-amber-900 font-semibold cursor-pointer transition flex items-center gap-1"
            title="Simulate product falling on walkway floor"
          >
            <AlertTriangle className="w-3 h-3 text-amber-400" />
            <span>Simulate Fallen Item (Cam 2)</span>
          </button>
        </div>
      </div>
    );
  }

  const isTheft = activeIncident === 'theft';

  return (
    <div 
      className={`mb-5 p-4 rounded-xl shadow-xl border text-white transition-all duration-300 relative overflow-hidden ${
        isTheft 
          ? 'bg-gradient-to-r from-red-600 via-rose-600 to-red-700 border-red-500 shadow-red-900/40 ring-2 ring-red-400/60 animate-pulse' 
          : 'bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 border-amber-400 shadow-amber-900/40 ring-2 ring-amber-300/60'
      }`}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Left: Incident Details */}
        <div className="flex items-start gap-3 flex-1">
          <span className="p-2.5 rounded-xl bg-white/20 backdrop-blur-xs text-white shadow-md mt-0.5 shrink-0">
            {isTheft ? <ShieldAlert className="w-6 h-6 animate-bounce" /> : <AlertTriangle className="w-6 h-6" />}
          </span>

          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-white text-slate-950 shadow-xs flex items-center gap-1">
                <Radio className="w-3 h-3 text-rose-600 animate-ping" />
                {isTheft ? 'CRITICAL SECURITY BREACH: THEFT IN PROGRESS' : 'FLOOR HAZARD & SPILLAGE ALERT'}
              </span>
              <span className="text-xs font-bold text-white/90 bg-black/20 px-2 py-0.5 rounded">
                Camera 2 — Aisle 1 (Shelf View)
              </span>
              <span className="text-[11px] font-mono text-white/80">
                AI Confidence: {isTheft ? '97.8%' : '95.4%'}
              </span>
            </div>

            <div className="text-sm text-white leading-relaxed">
              {isTheft ? (
                <div className="space-y-1.5 pt-0.5">
                  <div className="flex items-center gap-1.5 flex-wrap text-xs">
                    <span className="bg-black/40 border border-white/20 px-2 py-0.5 rounded text-[11px] font-mono font-bold text-white">
                      Track #12
                    </span>
                    <span className="bg-white/20 backdrop-blur-xs px-2 py-0.5 rounded text-[11px] font-semibold text-white">
                      👤 Gender: <strong>Male</strong>
                    </span>
                    <span className="bg-white/20 backdrop-blur-xs px-2 py-0.5 rounded text-[11px] font-semibold text-white">
                      🧥 Clothing: <strong>Black / Dark Jacket</strong> (Grey Inner)
                    </span>
                    <span className="bg-white/20 backdrop-blur-xs px-2 py-0.5 rounded text-[11px] font-semibold text-white">
                      👖 Bottom: <strong>Dark Blue Denim Jeans</strong>
                    </span>
                    <span className="bg-white/20 backdrop-blur-xs px-2 py-0.5 rounded text-[11px] font-semibold text-white">
                      🎒 Concealment: <strong>Concealed Bag inside Jacket</strong>
                    </span>
                  </div>
                  <p className="text-xs text-red-50 font-medium">
                    <strong>Suspect Alert:</strong> Person matching this visual description detected actively taking items from shelf and concealing them into a bag inside their jacket in Aisle 1.
                  </p>
                </div>
              ) : (
                <p className="text-sm font-semibold text-white leading-relaxed">
                  A product container was detected <strong>falling off Shelf A-1 directly onto the customer walkway</strong> in Aisle 1. Risk of container breakage and customer slipping hazard!
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right: Forward to Camera Screen Button */}
        <div className="flex items-center gap-2.5 self-end md:self-center shrink-0">
          <button
            onClick={() => onNavigateToCamera('cam_02')}
            className="px-5 py-2.5 rounded-xl bg-white text-slate-950 hover:bg-slate-100 font-black text-xs transition cursor-pointer shadow-lg flex items-center gap-2 transform hover:scale-105 active:scale-95"
            title="Immediately open and focus Camera 2 Live View"
          >
            <Camera className="w-4 h-4 text-rose-600" />
            <span>{isTheft ? 'OPEN LIVE CAMERA 2 SCREEN' : 'INSPECT CAMERA 2 SCREEN'}</span>
            <ArrowRight className="w-4 h-4 text-slate-950" />
          </button>

          <button
            onClick={onResolveIncident}
            className="px-3 py-2.5 rounded-xl bg-black/30 hover:bg-black/50 text-white font-semibold text-xs border border-white/30 transition cursor-pointer flex items-center gap-1"
            title="Dismiss / Mark resolved"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{isTheft ? 'Security Dispatched' : 'Floor Cleared'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
