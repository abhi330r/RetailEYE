import React, { useMemo, useState } from 'react';
import {
  Boxes,
  PackageMinus,
  PackageX,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Search,
  Filter,
  Eye,
  Bell,
  Check,
  Camera,
  Info,
  Sparkles,
  TrendingUp,
  ShoppingCart
} from 'lucide-react';
import { getRealtimeCalendarSnapshot } from '../services/indianCalendarEngine';

import KpiCard from '../components/common/KpiCard';
import ShelfVisualizer from '../components/common/ShelfVisualizer';

const buildDefaultIndianItems = (festLabel, rituLabel) => [
  { id: "inv_01", product_name: "Amul Pure Ghee (1L)", category: "Dairy & Festive", zone: "Aisle 1", shelf: "Shelf Tier 1 (Eye-Level)", status: "low_stock", detected_count: 4, expected_count: 25, price: 650, festival: festLabel, last_updated: "2 mins ago (Cam 2)", alert_acknowledged: false },
  { id: "inv_02", product_name: "Aashirvaad Shudh Chakki Atta (10kg)", category: "Staples & Groceries", zone: "Aisle 1", shelf: "Shelf Tier 2 (Middle)", status: "low_stock", detected_count: 6, expected_count: 30, price: 420, festival: festLabel, last_updated: "5 mins ago (Cam 2)", alert_acknowledged: false },
  { id: "inv_03", product_name: "India Gate Feast Basmati Rice (5kg)", category: "Staples & Groceries", zone: "Aisle 1", shelf: "Shelf Tier 3 (Bottom)", status: "normal", detected_count: 22, expected_count: 25, price: 495, festival: festLabel, last_updated: "8 mins ago (Cam 2)", alert_acknowledged: false },
  { id: "inv_04", product_name: "Tata Salt Iodized (1kg)", category: "Staples & Groceries", zone: "Aisle 1", shelf: "Shelf Tier 1 (Top)", status: "normal", detected_count: 38, expected_count: 40, price: 28, festival: "Regular Demand", last_updated: "10 mins ago (Cam 2)", alert_acknowledged: false },
  { id: "inv_05", product_name: "Fortune Sunlite Sunflower Oil (1L)", category: "Cooking Oil", zone: "Aisle 2", shelf: "Shelf Tier 2 (Middle)", status: "normal", detected_count: 18, expected_count: 20, price: 145, festival: festLabel, last_updated: "12 mins ago (Cam 2)", alert_acknowledged: false },
  { id: "inv_06", product_name: "Haldiram's Kaju Katli (500g)", category: "Sweets & Festive", zone: "Aisle 3", shelf: "Front Display Tier 1", status: "out_of_stock", detected_count: 1, expected_count: 20, price: 480, festival: festLabel, last_updated: "15 mins ago (Cam 2)", alert_acknowledged: false },
  { id: "inv_07", product_name: "Cadbury Celebrations Gift Pack (450g)", category: "Confectionery & Gifts", zone: "Aisle 3", shelf: "Front Display Tier 2", status: "normal", detected_count: 16, expected_count: 20, price: 350, festival: rituLabel, last_updated: "18 mins ago (Cam 2)", alert_acknowledged: false },
  { id: "inv_08", product_name: "Brass Puja Diya & Camphor Set", category: "Puja Essentials", zone: "Aisle 3", shelf: "Shelf Tier 1 (Top)", status: "low_stock", detected_count: 3, expected_count: 15, price: 220, festival: festLabel, last_updated: "22 mins ago (Cam 2)", alert_acknowledged: false },
  { id: "inv_09", product_name: "Maggi 2-Minute Masala Noodles (Pack of 12)", category: "Instant Foods", zone: "Aisle 2", shelf: "Shelf Tier 2 (Middle)", status: "normal", detected_count: 24, expected_count: 25, price: 168, festival: "Regular Demand", last_updated: "25 mins ago (Cam 2)", alert_acknowledged: false },
];

export default function Inventory({ inventoryData, onAcknowledgeAlert, onNavigateToCamera }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [acknowledgedItems, setAcknowledgedItems] = useState(new Set());
  const [viewProductModal, setViewProductModal] = useState(null);
  const calendar = useMemo(() => getRealtimeCalendarSnapshot(), []);
  const activeFest = calendar.todayFestival || calendar.nextFestival;
  const activeFestTag = `${activeFest.shortName} Prep`;
  const aiRec = inventoryData?.ai_recommendation;
  const targetFestLabel = aiRec?.target_festival
    || `${activeFest.shortName} (${activeFest.shortDateLabel})`;
  const defaultItems = useMemo(
    () => buildDefaultIndianItems(activeFestTag, calendar.ritu.name),
    [activeFestTag, calendar.ritu.name]
  );

  const rawItems = (inventoryData?.items && inventoryData.items.length > 0) ? inventoryData.items : defaultItems;

  const lowCount = rawItems.filter(i => i.status === 'low_stock').length;
  const outCount = rawItems.filter(i => i.status === 'out_of_stock').length;

  const kpis = inventoryData?.kpis?.total_monitored ? inventoryData.kpis : {
    total_monitored: rawItems.length,
    low_stock: lowCount,
    out_of_stock: outCount,
    shelf_availability: "94.2%"
  };

  const handleAcknowledge = async (id) => {
    if (onAcknowledgeAlert && await onAcknowledgeAlert(id)) {
      setAcknowledgedItems(prev => new Set([...prev, id]));
    }
  };

  const filteredItems = rawItems.filter(item => {
    const matchesSearch = item.product_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          item.zone.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          item.shelf.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-800">Inventory & Shelf Intelligence</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time visible shelf vacancy monitoring and out-of-stock detection via Camera 2.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 border border-blue-200 flex items-center gap-1.5">
            <Camera className="w-3.5 h-3.5" />
            <span>Camera-Based Vision ROI</span>
          </span>
        </div>
      </div>

      {/* AI Festive Demand Planning & Restock Card */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white rounded-xl p-5 shadow-sm border border-blue-800">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-blue-500/20 rounded-lg text-amber-300 mt-0.5">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-300 bg-amber-500/10 px-2.5 py-0.5 rounded border border-amber-400/20">
                  AI Festive Demand Forecasting & Restock Alert
                </span>
                <span className="text-xs text-slate-300">Target Festival: {targetFestLabel}</span>
              </div>
              <span className="text-xs font-mono font-bold text-amber-400 bg-amber-950/60 border border-amber-500/30 px-2 py-0.5 rounded">
                High Priority Order
              </span>
            </div>
            <p className="text-sm text-slate-200 mt-2 leading-relaxed">
              <strong>Camera Time-Series Analysis:</strong> {aiRec?.message || `Correlating historical inventory depletion across festival cycles and ${calendar.ritu.name}, our predictive model forecasts a 240% demand surge ahead of ${targetFestLabel} for ${activeFest.retailDemand.split(',').slice(0, 3).join(', ')}. Current shelf stock on priority items will deplete within 14 hours.`}
            </p>
            <div className="mt-3 flex items-center gap-4 text-xs font-medium text-slate-300 flex-wrap">
              <span className="flex items-center gap-1.5 text-amber-300">
                <ShoppingCart className="w-4 h-4" /> {activeFest.aiAction}
              </span>
              <span className="flex items-center gap-1.5 text-emerald-300">
                <CheckCircle2 className="w-4 h-4" /> Projected Stockout: {aiRec?.projected_stockout || 'Prevented before tomorrow 2:00 PM'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Top KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Monitored Products"
          value={kpis.total_monitored || 9}
          change="Camera Shelves"
          isPositive={true}
          subtext="Front-facing shelf items"
          icon={Boxes}
          accentColor="blue"
        />
        <KpiCard
          title="Low-Stock Items"
          value={kpis.low_stock || 3}
          change="3 racks affected"
          isPositive={false}
          subtext="Stock level < 25% capacity"
          icon={PackageMinus}
          accentColor="amber"
        />
        <KpiCard
          title="Out-of-Stock Items"
          value={kpis.out_of_stock || 1}
          change="Requires restock"
          isPositive={false}
          subtext="Empty shelf void detected"
          icon={PackageX}
          accentColor="rose"
        />
        <KpiCard
          title="Shelf Availability"
          value={kpis.shelf_availability || "94.2%"}
          change="+1.5% vs yesterday"
          isPositive={true}
          subtext="Visible shelf fill rate"
          icon={CheckCircle2}
          accentColor="emerald"
        />
      </div>

      {/* Main Section: Shelf Monitoring Visualizer */}
      <ShelfVisualizer onSelectProduct={(prod) => setViewProductModal(prod)} />

      {/* Inventory Table Section */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Table Filters & Search Bar */}
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 w-full sm:w-80 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
            <input
              type="text"
              placeholder="Search product, zone, or shelf..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>

          <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto p-1 bg-slate-100 rounded-lg text-xs font-semibold">
            {['all', 'normal', 'low_stock', 'out_of_stock'].map((stat) => (
              <button
                key={stat}
                onClick={() => setStatusFilter(stat)}
                className={`px-3 py-1 rounded-md transition cursor-pointer capitalize ${
                  statusFilter === stat
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {stat.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Product Name</th>
                <th className="py-3 px-3">Zone</th>
                <th className="py-3 px-3">Shelf Location</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Detected Count</th>
                <th className="py-3 px-3">Fill Level</th>
                <th className="py-3 px-3">Last Updated</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.map((item) => {
                const isOut = item.status === 'out_of_stock';
                const isLow = item.status === 'low_stock';
                const isAcked = acknowledgedItems.has(item.id) || item.alert_acknowledged;
                const percent = Math.round((item.detected_count / item.expected_count) * 100);

                return (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-800 text-sm">{item.product_name}</div>
                      <span className="text-[11px] text-slate-400">{item.category}</span>
                    </td>
                    <td className="py-3.5 px-3 font-medium text-slate-700">
                      {item.zone}
                    </td>
                    <td className="py-3.5 px-3 text-slate-600 font-mono text-[11px]">
                      {item.shelf}
                    </td>
                    <td className="py-3.5 px-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${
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
                        <span>{item.status.replace('_', ' ')}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-3 font-mono font-bold text-slate-800">
                      {item.detected_count} / {item.expected_count} units
                    </td>
                    <td className="py-3.5 px-3 w-36">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              isOut ? 'bg-rose-500' : isLow ? 'bg-amber-500' : 'bg-emerald-500'
                            }`}
                            style={{ width: `${percent}%` }}
                          ></div>
                        </div>
                        <span className="font-mono text-[10px] text-slate-500">{percent}%</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-slate-400 font-mono text-[11px]">
                      {item.last_updated}
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2">
                      <button
                        onClick={() => setViewProductModal(item)}
                        className="px-2.5 py-1 rounded bg-slate-100 text-slate-700 hover:bg-slate-200 font-medium transition cursor-pointer inline-flex items-center gap-1"
                        title="View item on camera feed"
                      >
                        <Eye className="w-3 h-3" />
                        <span>View</span>
                      </button>

                      {(isLow || isOut) && (
                        <button
                          onClick={() => handleAcknowledge(item.id)}
                          disabled={isAcked}
                          className={`px-2.5 py-1 rounded font-medium transition cursor-pointer inline-flex items-center gap-1 ${
                            isAcked
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                              : 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                          }`}
                        >
                          {isAcked ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-600" />
                              <span>Acknowledged</span>
                            </>
                          ) : (
                            <>
                              <Bell className="w-3 h-3" />
                              <span>Acknowledge</span>
                            </>
                          )}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Product Detail Modal */}
      {viewProductModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-5 border border-slate-200 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
              <div className="flex items-center gap-2">
                <Boxes className="w-4 h-4 text-blue-600" />
                <h3 className="font-bold text-slate-800">Shelf Item Inspection</h3>
              </div>
              <button
                onClick={() => setViewProductModal(null)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-lg">
                <span className="text-[10px] text-slate-400 uppercase font-semibold">Product</span>
                <p className="font-bold text-slate-800 text-sm mt-0.5">{viewProductModal.product_name}</p>
                <p className="text-slate-500">{viewProductModal.category} • {viewProductModal.zone}</p>
              </div>

              <div className="grid grid-cols-2 gap-2 font-mono">
                <div className="p-2.5 bg-slate-50 rounded-lg">
                  <span className="text-[10px] text-slate-400 block font-sans">Shelf Tier</span>
                  <span className="font-bold text-slate-800">{viewProductModal.shelf}</span>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-lg">
                  <span className="text-[10px] text-slate-400 block font-sans">Visual Detection</span>
                  <span className="font-bold text-slate-800">{viewProductModal.detected_count} / {viewProductModal.expected_count} units</span>
                </div>
              </div>

              <div className="p-3 rounded-lg border border-slate-200 bg-slate-900 text-white">
                <div className="flex items-center justify-between text-[11px] font-mono mb-2">
                  <span className="text-emerald-400">ROI Bounding Box Active</span>
                  <span className="text-slate-400">Camera 2 — Aisle</span>
                </div>
                <div className="h-28 bg-slate-800 rounded border border-slate-700 flex items-center justify-center relative overflow-hidden">
                  <span className="text-slate-400 text-xs font-mono">
                    [CAMERA 2 SHELF ROI PREVIEW]
                  </span>
                  <div className="absolute inset-4 border-2 border-emerald-400/80 rounded bg-emerald-400/10 flex items-center justify-center">
                    <span className="text-[10px] font-mono text-emerald-300 font-bold bg-slate-950 px-2 py-0.5 rounded">
                      {viewProductModal.product_name.slice(0, 16)}...
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => setViewProductModal(null)}
                  className="px-4 py-1.5 rounded-lg bg-slate-100 text-slate-700 font-semibold hover:bg-slate-200 cursor-pointer"
                >
                  Close Inspection
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
