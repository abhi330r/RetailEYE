import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Database,
  Users2,
  Boxes,
  Clock,
  Download,
  Search,
  Filter,
  RefreshCw,
  Sparkles,
  Zap,
  Calendar,
  Layers,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  CheckCircle2,
  AlertTriangle,
  Play,
  Pause,
  ShoppingCart,
  SunMedium,
  CloudSun,
  Flame
} from 'lucide-react';
import { DATABASE_SCHEMAS, FESTIVALS_LIST, exportToCSV } from '../services/csvDatabase';
import { INITIAL_SHOPPER_RECORDS, INITIAL_INVENTORY_RECORDS, INITIAL_QUEUE_RECORDS } from '../data/databaseData';
import { RetailEyeAPI } from '../services/api';
import { getRealtimeCalendarSnapshot } from '../services/indianCalendarEngine';

export default function DatabaseView({ onNavigateToCalendar }) {
  const initialCalendar = useMemo(() => getRealtimeCalendarSnapshot(), []);
  const activeFest = initialCalendar.todayFestival || initialCalendar.nextFestival;
  const activeFestBanner = initialCalendar.todayFestival
    ? `Today: ${initialCalendar.todayFestival.shortName} (${initialCalendar.todayFestival.shortDateLabel}) • Next: ${initialCalendar.nextFestival.shortName} (${initialCalendar.nextFestival.shortDateLabel})`
    : `Today: ${initialCalendar.formattedDate} • Upcoming: ${initialCalendar.nextFestival.shortName} (${initialCalendar.nextFestival.relativeLabel}, ${initialCalendar.nextFestival.shortDateLabel})`;

  const [activeTable, setActiveTable] = useState('inventory_insights');
  // Immediately initialize with full 60-day Indian festival datasets (NEVER 0 rows!)
  const [tableData, setTableData] = useState({
    shopper_analytics: INITIAL_SHOPPER_RECORDS,
    inventory_insights: INITIAL_INVENTORY_RECORDS,
    queue_monitoring: INITIAL_QUEUE_RECORDS
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFestival, setSelectedFestival] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [sortField, setSortField] = useState('date');
  const [sortAsc, setSortAsc] = useState(false);

  // Dynamic Gemini AI Time-Series Insight
  const [aiInsight, setAiInsight] = useState({
    upcoming_festival: activeFestBanner,
    banner_text: `By analyzing camera time series correlating Date, Time, Festival, and ${initialCalendar.ritu.name} weather, our model forecasts strong demand ahead of ${activeFest.shortName} (${activeFest.shortDateLabel}) for ${activeFest.retailDemand.split(',').slice(0, 2).join(' and ')}. Live customer purchases are continuously updating shelf inventory in real time below.`
  });

  useEffect(() => {
    RetailEyeAPI.getAiDatabaseInsight().then(res => {
      if (res && res.banner_text) {
        setAiInsight(res);
      }
    }).catch(() => {});
  }, []);

  // Live streaming simulator states
  const [isLiveStreaming, setIsLiveStreaming] = useState(true);
  const [latestPurchaseToast, setLatestPurchaseToast] = useState(() => ({
    time: new Date().toTimeString().split(' ')[0],
    customer: "Shopper #4208",
    items: "2x Amul Pure Ghee (1L) + 1x Jaggery/Gud (1kg)",
    totalInr: 1395,
    festival: `${activeFest.shortName} Prep`,
    counter: "Counter 1 (Express/UPI)",
    shelfUpdate: "Shelf A-1 stock: 4 ➔ 2 units"
  }));

  // Background fetch to sync with backend if running
  useEffect(() => {
    let mounted = true;
    async function syncBackendData() {
      try {
        const [shopperRes, invRes, queueRes] = await Promise.all([
          RetailEyeAPI.queryDatabaseTable('shopper_analytics', { limit: 1000 }),
          RetailEyeAPI.queryDatabaseTable('inventory_insights', { limit: 1000 }),
          RetailEyeAPI.queryDatabaseTable('queue_monitoring', { limit: 1000 }),
        ]);

        if (mounted && shopperRes?.records?.length) {
          setTableData(prev => ({
            shopper_analytics: shopperRes.records.length > 50 ? shopperRes.records : prev.shopper_analytics,
            inventory_insights: invRes?.records?.length > 50 ? invRes.records : prev.inventory_insights,
            queue_monitoring: queueRes?.records?.length > 50 ? queueRes.records : prev.queue_monitoring
          }));
        }
      } catch (err) {
        // Fallback already pre-bundled
      }
    }
    syncBackendData();
    return () => { mounted = false; };
  }, []);

  // Customer purchase simulation trigger
  const executeSimulatedPurchase = () => {
    const now = new Date();
    const cal = getRealtimeCalendarSnapshot(now);
    const currentFestLabel = cal.todayFestival
      ? `${cal.todayFestival.shortName} (Today)`
      : `Pre-${cal.nextFestival.shortName} Prep`;
    const currentMonthLabel = `${now.toLocaleDateString('en-IN', { month: 'long' })} (${cal.panchang.lunarMonth})`;
    const timeStr = now.toTimeString().split(' ')[0];
    const dateStr = cal.todayIso;
    const customerId = `Shopper #${Math.floor(1000 + Math.random() * 9000)}`;

    const candidateProducts = [
      { name: "Amul Pure Ghee (1L)", price: 650, shelf: "Shelf A-1", cat: "Dairy & Festive", festival: currentFestLabel },
      { name: "Aashirvaad Shudh Chakki Atta (10kg)", price: 420, shelf: "Shelf A-2", cat: "Staples & Groceries", festival: currentFestLabel },
      { name: "Haldiram's Kaju Katli (500g)", price: 480, shelf: "Shelf B-2", cat: "Sweets & Festive", festival: currentFestLabel },
      { name: "Organic Jaggery / Sugarcane Gud (1kg)", price: 95, shelf: "Shelf A-4", cat: "Puja & Sweeteners", festival: currentFestLabel },
      { name: "Cadbury Celebrations Rich Dry Fruit Gift Pack", price: 350, shelf: "Shelf B-4", cat: "Confectionery & Gifts", festival: currentFestLabel },
      { name: "Brass Puja Diya & Camphor Set (Pack of 4)", price: 220, shelf: "Shelf D-2", cat: "Puja Essentials", festival: currentFestLabel },
      { name: "India Gate Feast Basmati Rice (5kg)", price: 495, shelf: "Shelf A-3", cat: "Staples & Groceries", festival: currentFestLabel },
      { name: "Fortune Sunlite Sunflower Oil (1L)", price: 145, shelf: "Shelf B-1", cat: "Cooking Oil", festival: currentFestLabel },
    ];

    // Pick 1 or 2 products
    const prod1 = candidateProducts[Math.floor(Math.random() * candidateProducts.length)];
    const qty1 = Math.floor(Math.random() * 2) + 1;
    const prod2 = Math.random() > 0.4 ? candidateProducts[Math.floor(Math.random() * candidateProducts.length)] : null;
    const qty2 = prod2 ? Math.floor(Math.random() * 2) + 1 : 0;

    const totalBill = (prod1.price * qty1) + (prod2 ? prod2.price * qty2 : 0);
    const counterNames = ["Counter 1 (Express & UPI)", "Counter 2 (Standard Lane)", "Counter 3 (Bulk & Festive Cart)"];
    const chosenCounter = counterNames[Math.floor(Math.random() * counterNames.length)];

    // Update Inventory State
    setTableData(prev => {
      let updatedInv = [...prev.inventory_insights];
      
      // Find matching item to decrement stock
      const existingIdx = updatedInv.findIndex(i => i.product_name === prod1.name);
      let newStock = 4;
      if (existingIdx !== -1) {
        const curStock = parseInt(updatedInv[existingIdx].stock_level) || 10;
        newStock = Math.max(1, curStock - qty1);
      }

      const newInvRow = {
        record_id: `INV-${Math.floor(8000 + Math.random() * 1999)}`,
        date: dateStr,
        time: timeStr,
        festival: prod1.festival,
        month: currentMonthLabel,
        weather: cal.ritu.weather,
        camera_id: "cam_02",
        shelf_id: prod1.shelf,
        product_name: prod1.name,
        category: prod1.cat,
        stock_level: String(newStock),
        quantity_sold: String(qty1),
        price_inr: String(prod1.price),
        revenue_inr: String(prod1.price * qty1),
        restock_alert: newStock <= 3 ? "Urgent Restock Needed" : (newStock <= 8 ? "Low Stock Alert" : "Sufficient"),
        shelf_fill_pct: `${Math.min(100, newStock * 3)}%`
      };

      // Add Shopper record
      const newShopperRow = {
        record_id: `SA-${Math.floor(8000 + Math.random() * 1999)}`,
        date: dateStr,
        time: timeStr,
        festival: prod1.festival,
        month: currentMonthLabel,
        weather: cal.ritu.weather,
        temperature: cal.ritu.tempRange,
        camera_id: "cam_02",
        zone: prod1.shelf.includes('A') ? "Aisle 1 - Groceries & Staples" : "Aisle 3 - Puja & Festive Gifts",
        people_detected: Math.floor(Math.random() * 15) + 25,
        avg_dwell_time_mins: "18.4",
        male_pct: "46%",
        female_pct: "54%",
        crowd_density: "High"
      };

      // Add Queue record
      const newQueueRow = {
        record_id: `QM-${Math.floor(8000 + Math.random() * 1999)}`,
        date: dateStr,
        time: timeStr,
        festival: prod1.festival,
        month: currentMonthLabel,
        weather: cal.ritu.weather,
        camera_id: "cam_03",
        counter_name: chosenCounter,
        people_in_queue: Math.floor(Math.random() * 3) + 2,
        avg_wait_time_mins: "2.4",
        service_rate_per_hr: "32",
        cashier_status: "Active",
        bottleneck_alert: "Normal Flow"
      };

      return {
        shopper_analytics: [newShopperRow, ...prev.shopper_analytics],
        inventory_insights: [newInvRow, ...prev.inventory_insights],
        queue_monitoring: [newQueueRow, ...prev.queue_monitoring]
      };
    });

    const itemsSummary = prod2 ? `${qty1}x ${prod1.name} + ${qty2}x ${prod2.name}` : `${qty1}x ${prod1.name}`;
    setLatestPurchaseToast({
      time: timeStr,
      customer: customerId,
      items: itemsSummary,
      totalInr: totalBill,
      festival: prod1.festival,
      counter: chosenCounter,
      shelfUpdate: `${prod1.shelf} stock updated`
    });
  };

  // Automated 45-second customer purchase loop
  useEffect(() => {
    if (!isLiveStreaming) return;
    const interval = setInterval(() => {
      executeSimulatedPurchase();
    }, 45000); // Trigger a realistic customer purchase every 45s

    return () => clearInterval(interval);
  }, [isLiveStreaming]);

  const schema = DATABASE_SCHEMAS[activeTable];
  const currentRecords = tableData[activeTable] || [];

  // Filter & Search
  const filteredRecords = useMemo(() => {
    return currentRecords.filter(row => {
      const matchesFestival = selectedFestival === 'All' || 
        (row.festival && row.festival.toLowerCase().includes(selectedFestival.toLowerCase()));

      if (!matchesFestival) return false;

      if (!searchQuery.trim()) return true;

      const q = searchQuery.toLowerCase();
      return Object.values(row).some(val => 
        val !== null && val !== undefined && String(val).toLowerCase().includes(q)
      );
    });
  }, [currentRecords, selectedFestival, searchQuery]);

  // Sorting
  const sortedRecords = useMemo(() => {
    return [...filteredRecords].sort((a, b) => {
      let valA = a[sortField] ?? '';
      let valB = b[sortField] ?? '';

      // Numeric check
      const numA = parseFloat(String(valA).replace(/[^0-9.-]+/g, ''));
      const numB = parseFloat(String(valB).replace(/[^0-9.-]+/g, ''));

      if (!isNaN(numA) && !isNaN(numB) && String(valA).match(/\d/) && String(valB).match(/\d/)) {
        return sortAsc ? numA - numB : numB - numA;
      }

      const strA = String(valA).toLowerCase();
      const strB = String(valB).toLowerCase();
      return sortAsc ? strA.localeCompare(strB) : strB.localeCompare(strA);
    });
  }, [filteredRecords, sortField, sortAsc]);

  // Pagination
  const totalPages = Math.ceil(sortedRecords.length / pageSize) || 1;
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedRecords.slice(start, start + pageSize);
  }, [sortedRecords, currentPage, pageSize]);

  const handleSort = (fieldKey) => {
    if (sortField === fieldKey) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(fieldKey);
      setSortAsc(true);
    }
  };

  const handleDownloadCSV = () => {
    exportToCSV(sortedRecords, schema.csvFileName);
  };

  // Helper for festival badge colors
  const getFestivalBadge = (festName) => {
    if (!festName) return null;
    const name = festName.toLowerCase();
    if (name.includes('diwali') || name.includes('dhanteras')) {
      return <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-100 text-amber-800 border border-amber-200">🪔 {festName}</span>;
    }
    if (name.includes('chhath') || name.includes('kharna')) {
      return <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-orange-100 text-orange-900 border border-orange-300">☀️ {festName}</span>;
    }
    if (name.includes('bhai dooj') || name.includes('govardhan')) {
      return <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-rose-100 text-rose-800 border border-rose-200">🌸 {festName}</span>;
    }
    if (name.includes('karwa chauth')) {
      return <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-pink-100 text-pink-800 border border-pink-200">🌙 {festName}</span>;
    }
    if (name.includes('ganesh') || name.includes('ganeshotsav')) {
      return <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-yellow-100 text-yellow-900 border border-yellow-300">🐘 {festName}</span>;
    }
    if (name.includes('vivah') || name.includes('gita') || name.includes('purnima') || name.includes('sankranti')) {
      return <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-orange-100 text-orange-900 border border-orange-300">🪔 {festName}</span>;
    }
    if (name.includes('christmas') || name.includes('new year')) {
      return <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-100 text-emerald-900 border border-emerald-300">🎄 {festName}</span>;
    }
    if (name.includes('navratri') || name.includes('dussehra')) {
      return <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-purple-100 text-purple-800 border border-purple-200">✨ {festName}</span>;
    }
    return <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700">{festName}</span>;
  };

  return (
    <div className="space-y-6">
      {/* 1. Header & Live Customer Purchase Ticker */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="p-2 bg-blue-50 text-blue-600 rounded-lg border border-blue-100">
                <Database className="w-5 h-5" />
              </span>
              <div>
                <h1 className="text-xl font-bold text-slate-900">RetailEye Camera Database & CSV Ingestion</h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  60-day time-series window (Sept 14 - Nov 14, 2026) across Ganesh Chaturthi, Navratri, Dussehra, Karwa Chauth, Diwali & Chhath Puja.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => onNavigateToCalendar && onNavigateToCalendar()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 cursor-pointer transition shadow-xs"
              title="Open full Indian Festival Calendar"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>View Indian Calendar</span>
            </button>
            <button
              onClick={() => setIsLiveStreaming(!isLiveStreaming)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border transition ${
                isLiveStreaming 
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100' 
                  : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
              }`}
            >
              {isLiveStreaming ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isLiveStreaming ? "Live Purchases: Active" : "Purchases: Paused"}</span>
            </button>
            <button
              onClick={executeSimulatedPurchase}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 cursor-pointer shadow-xs"
              title="Trigger a new customer purchase event right now"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>Simulate Customer Purchase</span>
            </button>
          </div>
        </div>

        {/* Live Customer Purchase Flash Card */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between flex-wrap gap-2 text-xs bg-emerald-50/60 p-3 rounded-lg border border-emerald-200/60">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <span className="font-bold text-emerald-800 uppercase tracking-wider text-[11px] flex items-center gap-1">
              <ShoppingCart className="w-3.5 h-3.5" /> Real-Time Customer Purchase Detected:
            </span>
            <span className="text-emerald-950 font-medium truncate max-w-xl">
              [{latestPurchaseToast.time}] <strong>{latestPurchaseToast.customer}</strong> purchased <strong>{latestPurchaseToast.items}</strong> (₹{latestPurchaseToast.totalInr.toLocaleString('en-IN')}) at {latestPurchaseToast.counter} • <em>{latestPurchaseToast.shelfUpdate}</em>
            </span>
          </div>
          <span className="text-emerald-700 font-mono text-[11px] font-semibold bg-white/80 px-2 py-0.5 rounded border border-emerald-300">
            {latestPurchaseToast.festival}
          </span>
        </div>
      </div>

      {/* 2. Three Main Table Buttons */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Table 1: Shopper Analytics */}
        <button
          onClick={() => { setActiveTable('shopper_analytics'); setCurrentPage(1); }}
          className={`p-4 rounded-xl border text-left transition cursor-pointer relative overflow-hidden ${
            activeTable === 'shopper_analytics'
              ? 'bg-blue-50/70 border-blue-500 shadow-sm ring-1 ring-blue-500'
              : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className={`p-2 rounded-lg ${activeTable === 'shopper_analytics' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'}`}>
              <Users2 className="w-5 h-5" />
            </span>
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
              {tableData.shopper_analytics.length} rows
            </span>
          </div>
          <h3 className="font-bold text-slate-900 text-sm">1. Shopper Analytics Feed</h3>
          <p className="text-xs text-slate-500 mt-1">
            Camera 1 & 2 • Footfall, dwell time, gender %, density, weather & festivals.
          </p>
          <div className="mt-3 flex items-center gap-1.5 text-[11px] text-blue-700 font-semibold">
            <span>shopper_analytics.csv</span>
          </div>
        </button>

        {/* Table 2: Inventory Insights */}
        <button
          onClick={() => { setActiveTable('inventory_insights'); setCurrentPage(1); }}
          className={`p-4 rounded-xl border text-left transition cursor-pointer relative overflow-hidden ${
            activeTable === 'inventory_insights'
              ? 'bg-blue-50/70 border-blue-500 shadow-sm ring-1 ring-blue-500'
              : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className={`p-2 rounded-lg ${activeTable === 'inventory_insights' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'}`}>
              <Boxes className="w-5 h-5" />
            </span>
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
              {tableData.inventory_insights.length} rows
            </span>
          </div>
          <h3 className="font-bold text-slate-900 text-sm">2. Inventory Insights Feed</h3>
          <p className="text-xs text-slate-500 mt-1">
            Camera 2 • Indian products (Atta, Ghee, Rice, Sweets), price ₹, qty sold & alerts.
          </p>
          <div className="mt-3 flex items-center gap-1.5 text-[11px] text-blue-700 font-semibold">
            <span>inventory_insights.csv</span>
          </div>
        </button>

        {/* Table 3: Queue Monitoring */}
        <button
          onClick={() => { setActiveTable('queue_monitoring'); setCurrentPage(1); }}
          className={`p-4 rounded-xl border text-left transition cursor-pointer relative overflow-hidden ${
            activeTable === 'queue_monitoring'
              ? 'bg-blue-50/70 border-blue-500 shadow-sm ring-1 ring-blue-500'
              : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className={`p-2 rounded-lg ${activeTable === 'queue_monitoring' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'}`}>
              <Clock className="w-5 h-5" />
            </span>
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
              {tableData.queue_monitoring.length} rows
            </span>
          </div>
          <h3 className="font-bold text-slate-900 text-sm">3. Queue Monitoring Feed</h3>
          <p className="text-xs text-slate-500 mt-1">
            Camera 3 • Checkout Counter 1-4, queue counts, wait times & bottleneck warnings.
          </p>
          <div className="mt-3 flex items-center gap-1.5 text-[11px] text-blue-700 font-semibold">
            <span>queue_monitoring.csv</span>
          </div>
        </button>
      </div>

      {/* 3. AI Festive Intelligence Insight Card */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white rounded-xl p-5 shadow-sm border border-blue-800">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-blue-500/20 rounded-lg text-amber-300 mt-0.5">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-400/20">
                AI Time-Series Recommendation Engine
              </span>
              <span className="text-xs text-slate-300">• {aiInsight.upcoming_festival}</span>
            </div>
            <p className="text-sm text-slate-200 mt-2 leading-relaxed">
              {aiInsight.banner_text}
            </p>
          </div>
        </div>
      </div>

      {/* 4. Active Table & Controls */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Table Top Controls */}
        <div className="p-4 border-b border-slate-200 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 flex-wrap">
            {/* Search */}
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                placeholder={`Search ${schema.name}...`}
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Festival Dropdown */}
            <div className="flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={selectedFestival}
                onChange={(e) => { setSelectedFestival(e.target.value); setCurrentPage(1); }}
                className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium max-w-[230px]"
              >
                {FESTIVALS_LIST.map(fest => (
                  <option key={fest} value={fest}>{fest === 'All' ? 'All Festivals (Last 2 Months)' : fest}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end md:self-auto">
            <span className="text-xs text-slate-500 font-medium">
              Showing {sortedRecords.length} of {currentRecords.length} records
            </span>
            <button
              onClick={handleDownloadCSV}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer transition shadow-xs"
              title="Download CSV to your local machine"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download CSV</span>
            </button>
          </div>
        </div>

        {/* 5. The Data Table */}
        <div className="overflow-x-auto max-h-[600px]">
          <table className="w-full text-left text-xs text-slate-600 border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 uppercase font-semibold text-[11px] sticky top-0 z-10 shadow-xs">
              <tr>
                {schema.columns.map(col => (
                  <th 
                    key={col.key} 
                    onClick={() => col.sortable && handleSort(col.key)}
                    className={`py-3 px-3.5 whitespace-nowrap bg-slate-50 ${col.sortable ? 'cursor-pointer hover:bg-slate-100 select-none' : ''}`}
                  >
                    <div className="flex items-center gap-1">
                      <span>{col.label}</span>
                      {col.sortable && (
                        <ArrowUpDown className={`w-3 h-3 ${sortField === col.key ? 'text-blue-600' : 'text-slate-300'}`} />
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedRecords.length === 0 ? (
                <tr>
                  <td colSpan={schema.columns.length} className="text-center py-10 text-slate-400">
                    No matching camera records found. Try adjusting your search query or festival filter.
                  </td>
                </tr>
              ) : (
                paginatedRecords.map((row, idx) => (
                  <tr key={row.record_id || idx} className="hover:bg-slate-50/80 transition-colors">
                    {schema.columns.map(col => {
                      const val = row[col.key];

                      if (col.key === 'festival') {
                        return <td key={col.key} className="py-2.5 px-3.5 whitespace-nowrap">{getFestivalBadge(val)}</td>;
                      }

                      if (col.key === 'weather') {
                        return (
                          <td key={col.key} className="py-2.5 px-3.5 text-slate-600 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1 text-[11px] bg-slate-100 px-2 py-0.5 rounded text-slate-700 font-medium">
                              <CloudSun className="w-3 h-3 text-amber-500" />
                              {val}
                            </span>
                          </td>
                        );
                      }

                      if (col.key === 'month') {
                        return (
                          <td key={col.key} className="py-2.5 px-3.5 font-medium text-slate-700 whitespace-nowrap text-[11px]">
                            {val}
                          </td>
                        );
                      }

                      if (col.key === 'price_inr' || col.key === 'revenue_inr') {
                        return (
                          <td key={col.key} className="py-2.5 px-3.5 font-mono font-semibold text-slate-800 whitespace-nowrap">
                            ₹{Number(val).toLocaleString('en-IN')}
                          </td>
                        );
                      }

                      if (col.key === 'restock_alert') {
                        const isUrgent = val === 'Urgent Restock Needed';
                        const isLow = val === 'Low Stock Alert';
                        return (
                          <td key={col.key} className="py-2.5 px-3.5 whitespace-nowrap">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${
                              isUrgent ? 'bg-rose-100 text-rose-800 border border-rose-200' :
                              (isLow ? 'bg-amber-100 text-amber-800 border border-amber-200' : 'bg-emerald-100 text-emerald-800')
                            }`}>
                              {val}
                            </span>
                          </td>
                        );
                      }

                      if (col.key === 'bottleneck_alert') {
                        const isBreached = String(val).includes('Breached');
                        const isMod = String(val).includes('Moderate');
                        return (
                          <td key={col.key} className="py-2.5 px-3.5 whitespace-nowrap">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${
                              isBreached ? 'bg-rose-100 text-rose-800 border border-rose-200' :
                              (isMod ? 'bg-amber-100 text-amber-800 border border-amber-200' : 'bg-emerald-100 text-emerald-800')
                            }`}>
                              {val}
                            </span>
                          </td>
                        );
                      }

                      if (col.key === 'product_name') {
                        return (
                          <td key={col.key} className="py-2.5 px-3.5 font-semibold text-slate-900 whitespace-nowrap">
                            {val}
                          </td>
                        );
                      }

                      if (col.key === 'record_id') {
                        return (
                          <td key={col.key} className="py-2.5 px-3.5 font-mono text-[11px] font-semibold text-blue-600 whitespace-nowrap">
                            {val}
                          </td>
                        );
                      }

                      if (col.key === 'date') {
                        return (
                          <td key={col.key} className="py-2.5 px-3.5 font-mono text-slate-600 whitespace-nowrap">
                            {val}
                          </td>
                        );
                      }

                      if (col.key === 'time') {
                        return (
                          <td key={col.key} className="py-2.5 px-3.5 font-mono text-slate-500 whitespace-nowrap">
                            {val}
                          </td>
                        );
                      }

                      return (
                        <td key={col.key} className="py-2.5 px-3.5 whitespace-nowrap">
                          {val ?? '-'}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* 6. Pagination Footer */}
        <div className="p-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span>Rows per page:</span>
            <select
              value={pageSize}
              onChange={(e) => { setPageSize(Number(e.target.value)); setCurrentPage(1); }}
              className="border border-slate-200 rounded px-2 py-1 text-xs bg-white text-slate-700"
            >
              <option value={10}>10</option>
              <option value={15}>15</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>

          <div className="flex items-center gap-3">
            <span>Page {currentPage} of {totalPages}</span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-1 rounded border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="p-1 rounded border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
