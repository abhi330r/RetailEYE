import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

export default function KpiCard({
  title,
  value,
  change,
  isPositive,
  subtext,
  icon: Icon,
  accentColor = "blue",
  onClick
}) {
  const colorMap = {
    blue: {
      iconBg: "bg-blue-50 text-blue-600 border-blue-100",
      accent: "text-blue-600"
    },
    emerald: {
      iconBg: "bg-emerald-50 text-emerald-600 border-emerald-100",
      accent: "text-emerald-600"
    },
    amber: {
      iconBg: "bg-amber-50 text-amber-600 border-amber-100",
      accent: "text-amber-600"
    },
    rose: {
      iconBg: "bg-rose-50 text-rose-600 border-rose-100",
      accent: "text-rose-600"
    },
    indigo: {
      iconBg: "bg-indigo-50 text-indigo-600 border-indigo-100",
      accent: "text-indigo-600"
    }
  };

  const selectedTheme = colorMap[accentColor] || colorMap.blue;

  return (
    <div
      onClick={onClick}
      className={`bg-white rounded-xl p-5 min-w-0 border border-slate-200/80 shadow-xs hover:shadow-md transition-all ${
        onClick ? 'cursor-pointer hover:border-blue-300' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          {title}
        </span>
        {Icon && (
          <div className={`w-9 h-9 shrink-0 rounded-lg flex items-center justify-center border ${selectedTheme.iconBg}`}>
            <Icon className="w-4 h-4 stroke-[2.2]" />
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-2 mb-1.5">
        <span className="min-w-0 max-w-full break-words text-2xl lg:text-3xl font-extrabold text-slate-900 tracking-tight">
          {value}
        </span>
        {change && (
          <span
            className={`inline-flex max-w-full items-center break-words text-xs font-bold px-2 py-0.5 rounded-full ${
              isPositive
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-rose-50 text-rose-700 border border-rose-200'
            }`}
          >
            {isPositive ? (
              <TrendingUp className="w-3 h-3 mr-1 inline" />
            ) : (
              <TrendingDown className="w-3 h-3 mr-1 inline" />
            )}
            {change}
          </span>
        )}
      </div>

      {subtext && (
        <p className="text-xs text-slate-500 font-medium">
          {subtext}
        </p>
      )}
    </div>
  );
}
