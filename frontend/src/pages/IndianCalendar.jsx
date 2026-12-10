import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  Sparkles,
  SunMedium,
  CloudSun,
  ArrowRight,
  ShoppingCart
} from 'lucide-react';
import { getRealtimeCalendarSnapshot } from '../services/indianCalendarEngine';

export default function IndianCalendar({ onNavigateToDatabase }) {
  const [filterView, setFilterView] = useState('All');
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const updateClock = () => setNow(new Date());
    const timer = setInterval(updateClock, 30000);
    window.addEventListener('focus', updateClock);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', updateClock);
    };
  }, []);

  const snapshot = useMemo(() => getRealtimeCalendarSnapshot(now), [now]);
  const {
    formattedDate,
    panchang,
    ritu,
    todayFestival,
    nextFestival,
    actionPlanCards,
    timelineFestivals
  } = snapshot;

  // Dynamic month filter options derived from the active timeline around today
  const dynamicMonths = useMemo(() => {
    const seen = [];
    for (const f of timelineFestivals) {
      if (!seen.includes(f.monthName)) {
        seen.push(f.monthName);
      }
    }
    return ['All', 'Upcoming', ...seen.slice(0, 4)];
  }, [timelineFestivals]);

  const filteredFestivals = useMemo(() => {
    return timelineFestivals.filter((f) => {
      if (filterView === 'All') return true;
      if (filterView === 'Upcoming') return f.status === 'today' || f.status.startsWith('upcoming');
      return f.monthName === filterView;
    });
  }, [timelineFestivals, filterView]);

  const card1 = actionPlanCards[0] || nextFestival;
  const card2 = actionPlanCards[1] || snapshot.secondFestival;

  const timelineRangeLabel = useMemo(() => {
    if (!timelineFestivals.length) return 'Real-Time Festival Timeline';
    const sorted = [...timelineFestivals].sort((a, b) => a.startObj - b.startObj);
    const first = sorted[0].startObj.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
    const last = sorted[sorted.length - 1].endObj.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
    return first === last ? first : `${first} – ${last}`;
  }, [timelineFestivals]);

  return (
    <div className="space-y-6">
      {/* 1. Header & Today's Live Panchang Banner */}
      <div className="bg-gradient-to-r from-orange-600 via-amber-600 to-red-600 text-white rounded-xl p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 bg-white/20 rounded-lg backdrop-blur-xs text-white">
                <CalendarDays className="w-6 h-6" />
              </span>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-xl font-bold">Indian Retail Festival Calendar & Seasonal AI Planner</h1>
                  <span className="text-xs font-bold bg-white text-orange-700 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                    Vikram Samvat {panchang.vikramSamvat}
                  </span>
                </div>
                <p className="text-xs text-orange-100 mt-1">
                  Live Real-Time Hindu Festival Timeline ({timelineRangeLabel}) correlating seasons, weather, and consumer buying trends.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onNavigateToDatabase && onNavigateToDatabase()}
              className="px-4 py-2 bg-white text-orange-700 hover:bg-orange-50 font-bold text-xs rounded-lg shadow-sm cursor-pointer transition flex items-center gap-2"
            >
              <span>View Camera Database Feeds</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Live Panchang Ticker */}
        <div className="mt-5 pt-4 border-t border-white/20 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          <div className="bg-white/10 backdrop-blur-xs p-3 rounded-lg border border-white/15">
            <span className="text-orange-200 text-[10px] uppercase font-bold tracking-wider block">Today&apos;s Date</span>
            <span className="text-white font-bold text-sm mt-0.5 block">{formattedDate}</span>
          </div>
          <div className="bg-white/10 backdrop-blur-xs p-3 rounded-lg border border-white/15">
            <span className="text-orange-200 text-[10px] uppercase font-bold tracking-wider block">Hindu Panchang Tithi</span>
            <span className="text-white font-bold text-sm mt-0.5 block">{panchang.fullTithi}</span>
          </div>
          <div className="bg-white/10 backdrop-blur-xs p-3 rounded-lg border border-white/15">
            <span className="text-orange-200 text-[10px] uppercase font-bold tracking-wider block">Active Season (Ritu)</span>
            <span className="text-white font-bold text-sm mt-0.5 block">{ritu.name}</span>
          </div>
          <div className="bg-white/10 backdrop-blur-xs p-3 rounded-lg border border-white/15">
            <span className="text-orange-200 text-[10px] uppercase font-bold tracking-wider block">
              {todayFestival ? "Today's Festival" : "Next Upcoming Festival"}
            </span>
            <span className="text-amber-200 font-bold text-sm mt-0.5 flex items-center gap-1">
              <SunMedium className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="truncate">
                {todayFestival
                  ? todayFestival.shortName
                  : `${nextFestival.shortName} (${nextFestival.relativeLabel})`}
              </span>
            </span>
          </div>
        </div>
      </div>

      {/* 2. Critical Upcoming Festival Radar (Real-Time Next 2 Events) */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-amber-50 text-amber-600 rounded-md border border-amber-200">
              <Sparkles className="w-4 h-4" />
            </span>
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              Immediate Upcoming Festivals & AI Retail Action Plan
            </h2>
          </div>
          <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
            Real-Time Calendar Synced ({snapshot.todayIso})
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {card1 && (
            <div className="bg-gradient-to-br from-orange-50 to-amber-50/60 rounded-xl p-4 border border-orange-200 relative overflow-hidden">
              <div className="flex items-start justify-between gap-2 mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-orange-600 text-white">
                  {card1.relativeLabel} • {card1.shortDateLabel}
                </span>
                <span className="text-xs font-bold text-orange-800 flex items-center gap-1">
                  <SunMedium className="w-3.5 h-3.5 text-orange-600" />
                  {card1.tag}
                </span>
              </div>
              <h3 className="font-bold text-slate-900 text-base">{card1.name}</h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                {card1.description}
              </p>
              <div className="mt-3 p-2.5 rounded-lg bg-white/80 border border-orange-200/80 text-xs space-y-1.5">
                <strong className="text-orange-950 block">💡 AI Restock &amp; Staffing Directive:</strong>
                <span className="text-slate-700 block">{card1.aiAction}</span>
                <div className="pt-1 border-t border-orange-100 flex items-center gap-2 flex-wrap text-[11px] font-semibold">
                  <span className="px-2 py-0.5 rounded bg-orange-100 text-orange-900">
                    Counters Needed ({card1.shortDateLabel}): {card1.operationalPlan.countersNeeded} of {card1.operationalPlan.totalCounters}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900">
                    Employees Needed: {card1.operationalPlan.employeesNeeded} ({card1.operationalPlan.breakdownText})
                  </span>
                </div>
              </div>
            </div>
          )}

          {card2 && (
            <div className="bg-gradient-to-br from-indigo-50 to-blue-50/60 rounded-xl p-4 border border-indigo-200 relative overflow-hidden">
              <div className="flex items-start justify-between gap-2 mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-600 text-white">
                  {card2.relativeLabel} • {card2.shortDateLabel}
                </span>
                <span className="text-xs font-bold text-indigo-800 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                  {card2.tag}
                </span>
              </div>
              <h3 className="font-bold text-slate-900 text-base">{card2.name}</h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                {card2.description}
              </p>
              <div className="mt-3 p-2.5 rounded-lg bg-white/80 border border-indigo-200/80 text-xs space-y-1.5">
                <strong className="text-indigo-950 block">💡 AI Merchandising &amp; Staffing Directive:</strong>
                <span className="text-slate-700 block">{card2.aiAction}</span>
                <div className="pt-1 border-t border-indigo-100 flex items-center gap-2 flex-wrap text-[11px] font-semibold">
                  <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-900">
                    Counters Needed ({card2.shortDateLabel}): {card2.operationalPlan.countersNeeded} of {card2.operationalPlan.totalCounters}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900">
                    Employees Needed: {card2.operationalPlan.employeesNeeded} ({card2.operationalPlan.breakdownText})
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 3. Interactive Festival Timeline & Historical Analysis */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Month Filter Bar */}
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Indian Festival & Retail Timeline ({timelineRangeLabel})</h3>
            <p className="text-xs text-slate-500">Live festival status, seasonal weather dynamics, and AI product demand.</p>
          </div>

          <div className="flex items-center gap-1.5 p-1 bg-white rounded-lg border border-slate-200 text-xs font-semibold flex-wrap">
            {dynamicMonths.map((m) => (
              <button
                key={m}
                onClick={() => setFilterView(m)}
                className={`px-3 py-1 rounded-md transition cursor-pointer ${
                  filterView === m ? 'bg-orange-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {m === 'All' ? 'All Events' : m}
              </button>
            ))}
          </div>
        </div>

        {/* Festival Cards List */}
        <div className="divide-y divide-slate-100">
          {filteredFestivals.map((fest) => {
            const isToday = fest.status === 'today';
            const isUpcoming = fest.status.startsWith('upcoming');

            return (
              <div
                key={fest.id}
                className={`p-5 transition hover:bg-slate-50/80 ${
                  isToday ? 'bg-orange-50/40 border-l-4 border-l-orange-600' :
                  (isUpcoming ? 'bg-amber-50/20 border-l-4 border-l-amber-500' : '')
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-base font-bold text-slate-900">{fest.name}</h4>
                      {isToday && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-orange-600 text-white animate-pulse">
                          TODAY
                        </span>
                      )}
                      {isUpcoming && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-amber-100 text-amber-800 border border-amber-300">
                          UPCOMING • {fest.relativeLabel}
                        </span>
                      )}
                      {!isToday && !isUpcoming && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-600">
                          Completed • {fest.relativeLabel}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-4 text-xs text-slate-500 flex-wrap">
                      <span className="font-semibold text-slate-700 flex items-center gap-1">
                        <CalendarDays className="w-3.5 h-3.5 text-orange-600" />
                        {fest.dateRangeLabel}
                      </span>
                      <span className="text-slate-600 font-medium">
                        🌙 {fest.panchangMonth}
                      </span>
                      <span className="text-slate-600 flex items-center gap-1">
                        <CloudSun className="w-3.5 h-3.5 text-amber-500" />
                        {fest.weather}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      {fest.description}
                    </p>

                    {/* Products in demand */}
                    <div className="mt-2.5 flex items-start gap-1.5 text-xs">
                      <span className="font-bold text-slate-800 whitespace-nowrap flex items-center gap-1">
                        <ShoppingCart className="w-3.5 h-3.5 text-blue-600" /> Key Products:
                      </span>
                      <span className="text-slate-600 font-medium">
                        {fest.retailDemand}
                      </span>
                    </div>
                  </div>

                  {/* AI Recommendation Pill */}
                  <div className="md:w-72 bg-white rounded-lg p-3 border border-slate-200 shadow-2xs text-xs space-y-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 block mb-1">
                        AI Retail Observation
                      </span>
                      <p className="text-slate-700 text-[11px] leading-relaxed">
                        {fest.aiAction}
                      </p>
                    </div>
                    <div className="pt-2 border-t border-slate-100 flex items-center gap-1.5 flex-wrap text-[10px] font-bold">
                      <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200">
                        {fest.operationalPlan.countersNeeded}/{fest.operationalPlan.totalCounters} Counters
                      </span>
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {fest.operationalPlan.employeesNeeded} Employees
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
