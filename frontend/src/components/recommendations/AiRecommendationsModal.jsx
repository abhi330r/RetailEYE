import React, { useMemo, useState } from 'react';
import {
  Sparkles,
  X,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Flame,
  TrendingUp,
  Percent,
  Users2,
  Clock,
  Boxes,
  ShoppingCart,
  ChevronRight,
  ShieldAlert,
  ArrowRight,
  DollarSign,
  CloudSun,
  Eye,
  Store,
  Calendar,
  Layers,
  RotateCcw
} from 'lucide-react';
import { getRealtimeCalendarSnapshot } from '../../services/indianCalendarEngine';

export default function AiRecommendationsModal({ 
  isOpen, 
  onClose, 
  recommendations, 
  onApprove, 
  onDeny, 
  onReset,
  onRefreshAi,
  isRefreshingAi
}) {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [activeDetailRec, setActiveDetailRec] = useState(null);
  const calendar = useMemo(() => getRealtimeCalendarSnapshot(), [isOpen]);
  const primaryFest = calendar.todayFestival || calendar.nextFestival;
  const secondaryFest = calendar.todayFestival ? calendar.nextFestival : calendar.secondFestival;

  if (!isOpen) return null;

  const categories = [
    { id: 'all', label: 'All Recommendations', match: () => true },
    { id: 'inventory_restock', label: 'Stock Sourcing', match: (c) => c === 'inventory_restock' },
    { id: 'clearance_discount', label: 'Clearance & Discounts', match: (c) => c === 'clearance_discount' },
    { id: 'counter_queue', label: 'Counter Optimization', match: (c) => c === 'counter_queue' },
    { id: 'staffing_manpower', label: 'Staffing Allocation', match: (c) => c === 'staffing_manpower' || c === 'staffing' },
    { id: 'layout_density', label: 'Shelf Congestion', match: (c) => c === 'layout_density' || c === 'shelf_congestion' },
    { id: 'seasonal_shift', label: `${calendar.ritu.name.split(' ')[0]} Shift`, match: (c) => c === 'seasonal_shift' },
  ];

  const activeCategory = categories.find(c => c.id === selectedCategory) || categories[0];
  const filteredRecs = recommendations.filter(r => activeCategory.match(r.category));

  const pendingCount = recommendations.filter(r => r.status === 'pending').length;
  const approvedCount = recommendations.filter(r => r.status === 'approved').length;
  const deniedCount = recommendations.filter(r => r.status === 'denied').length;

  const getUrgencyBadge = (urgency, label) => {
    if (urgency === 'critical') {
      return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-rose-100 text-rose-800 border border-rose-300 animate-pulse"><Flame className="w-3 h-3 text-rose-600" />{label}</span>;
    }
    if (urgency === 'high') {
      return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-100 text-amber-800 border border-amber-300"><AlertTriangle className="w-3 h-3 text-amber-600" />{label}</span>;
    }
    return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-blue-100 text-blue-800 border border-blue-200"><TrendingUp className="w-3 h-3 text-blue-600" />{label}</span>;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/75 backdrop-blur-xs animate-in fade-in duration-200">
      <div 
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 1. Modal Top Bar */}
        <div className="p-5 border-b border-slate-200 bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 text-white flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="p-2.5 bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 rounded-xl shadow-md mt-0.5">
              <Sparkles className="w-6 h-6" />
            </span>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-xl font-bold tracking-tight text-white">AI Executive Recommendations & Business Actions</h2>
                <span className="bg-amber-400/20 text-amber-300 text-xs px-2.5 py-0.5 rounded-full font-semibold border border-amber-400/30">
                  Store Owner Decision Center
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
                Autonomous real-time directives synthesized from 3 edge cameras, time-series history, upcoming Indian festivals ({primaryFest.shortName}{secondaryFest ? ` & ${secondaryFest.shortName}` : ''}), and {calendar.ritu.name} dynamics.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition cursor-pointer"
            title="Close Recommendations Hub (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 2. Key Metrics & Action Tracker Bar */}
        <div className="bg-slate-50 px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="font-semibold text-slate-700">Decisions Tracker:</span>
            <span className="px-2.5 py-1 rounded-md bg-amber-100 text-amber-800 font-bold border border-amber-200">
              {pendingCount} Pending
            </span>
            <span className="px-2.5 py-1 rounded-md bg-emerald-100 text-emerald-800 font-bold border border-emerald-200">
              {approvedCount} Approved
            </span>
            {deniedCount > 0 && (
              <span className="px-2.5 py-1 rounded-md bg-rose-100 text-rose-800 font-bold border border-rose-200">
                {deniedCount} Denied
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 text-slate-600 font-medium">
            <span className="flex items-center gap-1.5 text-indigo-700 font-bold bg-indigo-50 border border-indigo-200 px-2.5 py-1 rounded-lg text-xs shadow-xs">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              <span>Gemini 2.5 Flash Engine</span>
            </span>

            {onRefreshAi && (
              <button
                onClick={onRefreshAi}
                disabled={isRefreshingAi}
                className="px-3 py-1 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-xs cursor-pointer shadow-xs transition flex items-center gap-1.5 disabled:opacity-60"
                title="Query Google Gemini to analyze current CSV camera feeds and re-generate dynamic recommendations"
              >
                <Sparkles className={`w-3.5 h-3.5 ${isRefreshingAi ? 'animate-spin' : ''}`} />
                <span>{isRefreshingAi ? 'Gemini Analyzing Store Feeds...' : '✨ Regenerate with Gemini AI'}</span>
              </button>
            )}

            <button
              onClick={onReset}
              className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 font-semibold text-xs cursor-pointer transition flex items-center gap-1"
              title="Reset decisions tracker"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* 2b. Real-Time Day & Occasion Counter/Employee Allocation Strip */}
        <div className="px-5 py-2.5 bg-indigo-50/70 border-b border-indigo-200/80 grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
          <div className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-lg border border-indigo-200/70">
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 block">
                Today · {calendar.formattedDate} ({calendar.todayOperations.reasonLabel})
              </span>
              <span className="text-[11px] text-slate-600 truncate block">
                {calendar.todayOperations.breakdownText}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-bold">
                {calendar.todayOperations.countersNeeded}/{calendar.todayOperations.totalCounters} Counters
              </span>
              <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">
                {calendar.todayOperations.employeesNeeded} Employees
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-lg border border-amber-200/80">
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 block">
                {primaryFest.shortDateLabel} · Due to {primaryFest.shortName}
              </span>
              <span className="text-[11px] text-slate-600 truncate block">
                {primaryFest.operationalPlan.breakdownText}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold">
                {primaryFest.operationalPlan.countersNeeded}/{primaryFest.operationalPlan.totalCounters} Counters
              </span>
              <span className="px-2 py-0.5 rounded bg-orange-100 text-orange-900 font-bold">
                {primaryFest.operationalPlan.employeesNeeded} Employees
              </span>
            </div>
          </div>
        </div>

        {/* 3. Category Filter Tabs */}
        <div className="px-5 pt-3 pb-2 border-b border-slate-200 flex items-center gap-2 overflow-x-auto bg-white">
          {categories.map(cat => {
            const count = recommendations.filter(r => cat.match(r.category)).length;

            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                  selectedCategory === cat.id
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                }`}
              >
                <span>{cat.label}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                  selectedCategory === cat.id ? 'bg-blue-700 text-white' : 'bg-slate-200 text-slate-700'
                }`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* 4. Recommendation Cards Container */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50/50">
          {filteredRecs.map((rec) => {
            const isApproved = rec.status === 'approved';
            const isDenied = rec.status === 'denied';
            const isPending = rec.status === 'pending';

            return (
              <div 
                key={rec.id}
                className={`bg-white rounded-xl border p-5 shadow-xs transition-all hover:shadow-md cursor-pointer ${
                  isApproved ? 'border-emerald-300 ring-1 ring-emerald-400/50 bg-emerald-50/10' :
                  (isDenied ? 'border-slate-300 opacity-75 bg-slate-50' : 'border-slate-200 hover:border-blue-400')
                }`}
                onClick={() => setActiveDetailRec(rec)}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      {getUrgencyBadge(rec.urgency, rec.urgencyLabel)}
                      <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                        {rec.categoryLabel}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {rec.timestamp}
                      </span>

                      {/* Approval Status Badge */}
                      {isApproved && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          Approved by Store Admin
                        </span>
                      )}
                      {isDenied && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
                          <XCircle className="w-3.5 h-3.5 text-rose-600" />
                          Denied by Store Admin
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition">
                      {rec.title}
                    </h3>

                    <p className="text-xs text-slate-600 leading-relaxed">
                      {rec.summary}
                    </p>

                    {(rec.details?.countersNeeded || rec.details?.employeesNeeded) && (
                      <div className="flex items-center gap-2 flex-wrap pt-0.5 text-[11px]">
                        {rec.details.countersNeeded && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200 font-semibold">
                            Counters Needed: {rec.details.countersNeeded}
                          </span>
                        )}
                        {rec.details.employeesNeeded && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">
                            Employees Needed: {rec.details.employeesNeeded}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Financial & Operational Highlight Bar */}
                    {rec.details.financialBreakdown && (
                      <div className="mt-2.5 p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs flex items-center justify-between flex-wrap gap-2">
                        {rec.details.financialBreakdown.discountProvided ? (
                          <div className="flex items-center gap-3 flex-wrap">
                            <span className="text-slate-500">Actual Cost (CP): <strong className="text-slate-800">{rec.details.financialBreakdown.costPricePerUnit}</strong></span>
                            <span className="text-slate-500">MRP: <strong className="text-slate-800">{rec.details.financialBreakdown.mrpPerUnit}</strong></span>
                            <span className="font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                              {rec.details.financialBreakdown.discountProvided} ➔ SP: {rec.details.financialBreakdown.discountedSellingPrice}
                            </span>
                            <span className="font-bold text-emerald-700">
                              {rec.details.financialBreakdown.profitPerUnit}
                            </span>
                          </div>
                        ) : rec.details.financialBreakdown.orderCost ? (
                          <div className="flex items-center gap-3 flex-wrap">
                            <span className="text-slate-500">Order Investment: <strong className="text-slate-800">{rec.details.financialBreakdown.orderCost}</strong></span>
                            <span className="text-slate-500">Projected Revenue: <strong className="text-slate-800">{rec.details.financialBreakdown.projectedRevenue}</strong></span>
                            <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                              {rec.details.financialBreakdown.projectedProfit}
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-3 flex-wrap">
                            <span className="font-bold text-blue-700">
                              {rec.details.financialBreakdown.projectedWaitReduction || rec.details.financialBreakdown.projectedRevenueProtection || rec.details.financialBreakdown.deadStockPrevention}
                            </span>
                          </div>
                        )}

                        <span className="text-[11px] text-blue-600 font-semibold flex items-center gap-1 hover:underline">
                          View Rationale & Math <ChevronRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Actions for Store Owner */}
                  <div 
                    className="flex lg:flex-col items-center gap-2 border-t lg:border-t-0 lg:border-l border-slate-100 pt-3 lg:pt-0 lg:pl-4 self-end lg:self-center"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      onClick={() => onApprove(rec.id)}
                      className={`w-full px-4 py-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-xs ${
                        isApproved
                          ? 'bg-emerald-600 text-white cursor-default'
                          : 'bg-emerald-500 hover:bg-emerald-600 text-white'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{isApproved ? 'Approved' : 'Approve Action'}</span>
                    </button>

                    <button
                      onClick={() => onDeny(rec.id)}
                      className={`w-full px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                        isDenied
                          ? 'bg-rose-100 text-rose-800 border border-rose-300'
                          : 'bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-700 border border-slate-200'
                      }`}
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>{isDenied ? 'Denied' : 'Deny'}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* 5. Modal Footer */}
        <div className="p-4 border-t border-slate-200 bg-white flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Real-time AI Business Model connected to RetailEye Edge Cameras 1, 2 & 3.</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onReset}
              className="px-3 py-1.5 rounded-lg text-slate-600 hover:text-slate-900 border border-slate-200 hover:bg-slate-50 transition cursor-pointer flex items-center gap-1"
              title="Reset all approvals to pending for demo"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Decisions</span>
            </button>
            <button
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg bg-slate-900 text-white hover:bg-slate-800 font-semibold cursor-pointer transition shadow-xs"
            >
              Done
            </button>
          </div>
        </div>
      </div>

      {/* 6. In-Depth Detail & Justification Inspector Drawer / Modal */}
      {activeDetailRec && (
        <div 
          className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-xs animate-in zoom-in-95 duration-150"
          onClick={() => setActiveDetailRec(null)}
        >
          <div 
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Top */}
            <div className="p-5 border-b border-slate-200 bg-slate-900 text-white flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  {getUrgencyBadge(activeDetailRec.urgency, activeDetailRec.urgencyLabel)}
                  <span className="text-xs font-semibold text-slate-300">
                    {activeDetailRec.categoryLabel}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white">
                  {activeDetailRec.title}
                </h3>
              </div>
              <button 
                onClick={() => setActiveDetailRec(null)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Body Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs text-slate-700">
              {/* Context Tag Cloud */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Upcoming Event</span>
                  <span className="font-semibold text-slate-800">{activeDetailRec.details.targetFestival}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Weather Context</span>
                  <span className="font-semibold text-slate-800">{activeDetailRec.details.seasonWeather}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Camera Source</span>
                  <span className="font-semibold text-blue-700">{activeDetailRec.details.cameraSource}</span>
                </div>
                {(activeDetailRec.details.countersNeeded || activeDetailRec.details.employeesNeeded) && (
                  <>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Counters Needed</span>
                      <span className="font-semibold text-indigo-700">{activeDetailRec.details.countersNeeded || `${calendar.todayOperations.countersNeeded} of 4 Counters`}</span>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Employees Needed</span>
                      <span className="font-semibold text-emerald-700">{activeDetailRec.details.employeesNeeded || `${calendar.todayOperations.employeesNeeded} Employees`}</span>
                    </div>
                  </>
                )}
              </div>

              {activeDetailRec.details.occasionSummary && (
                <div className="bg-indigo-50/70 p-3 rounded-xl border border-indigo-200 text-indigo-950 font-medium">
                  {activeDetailRec.details.occasionSummary}
                </div>
              )}

              {/* 1. Computer Vision & Data Evidence */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-1.5 mb-2">
                  <Eye className="w-4 h-4 text-blue-600" />
                  Camera Observation & Data Evidence
                </h4>
                <div className="bg-blue-50/70 p-3.5 rounded-xl border border-blue-200 text-slate-800 leading-relaxed">
                  {activeDetailRec.details.evidence}
                </div>
              </div>

              {/* 2. Rationale & Justification */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-1.5 mb-2">
                  <Sparkles className="w-4 h-4 text-amber-600" />
                  Business Rationale & Cause-and-Effect Analysis
                </h4>
                <div className="bg-amber-50/60 p-3.5 rounded-xl border border-amber-200 text-slate-800 leading-relaxed">
                  {activeDetailRec.details.reasonJustification}
                </div>
              </div>

              {/* 3. Comprehensive Financial Math & Pricing Breakdown */}
              {activeDetailRec.details.financialBreakdown && (
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-1.5 mb-2">
                    <DollarSign className="w-4 h-4 text-emerald-600" />
                    Financial Audit & Pricing Math (Cost, MRP, Discount, Profit/Loss)
                  </h4>
                  <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <tbody className="divide-y divide-slate-100">
                        {Object.entries(activeDetailRec.details.financialBreakdown).map(([key, value]) => {
                          const formattedKey = key
                            .replace(/([A-Z])/g, ' $1')
                            .replace(/^./, str => str.toUpperCase());

                          const isProfit = key.toLowerCase().includes('profit') || key.toLowerCase().includes('gain') || key.toLowerCase().includes('retained');
                          const isRisk = key.toLowerCase().includes('risk') || key.toLowerCase().includes('loss');

                          return (
                            <tr key={key} className={isRisk ? 'bg-rose-50/50' : (isProfit ? 'bg-emerald-50/30' : '')}>
                              <td className="py-2.5 px-4 font-semibold text-slate-600 w-1/3">
                                {formattedKey}
                              </td>
                              <td className={`py-2.5 px-4 font-mono font-bold ${
                                isProfit ? 'text-emerald-700' : (isRisk ? 'text-rose-700' : 'text-slate-900')
                              }`}>
                                {value}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 4. Step-by-Step Execution Plan */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-1.5 mb-2">
                  <CheckCircle2 className="w-4 h-4 text-indigo-600" />
                  Step-by-Step Store Execution Plan
                </h4>
                <div className="bg-slate-100 p-3.5 rounded-xl border border-slate-200 font-mono text-[11px] text-slate-800 whitespace-pre-line leading-relaxed">
                  {activeDetailRec.details.recommendedAction}
                </div>
              </div>
            </div>

            {/* Drawer Bottom Actions */}
            <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">
                Decision Status: <strong className="capitalize text-slate-800">{activeDetailRec.status}</strong>
              </span>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    onDeny(activeDetailRec.id);
                    setActiveDetailRec(prev => ({ ...prev, status: 'denied' }));
                  }}
                  className="px-4 py-2 rounded-lg bg-white border border-slate-300 hover:bg-rose-50 hover:text-rose-700 text-slate-700 font-bold transition cursor-pointer"
                >
                  Deny Recommendation
                </button>
                <button
                  onClick={() => {
                    onApprove(activeDetailRec.id);
                    setActiveDetailRec(prev => ({ ...prev, status: 'approved' }));
                  }}
                  className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Approve & Apply Action</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
