import React, { useState } from 'react';
import {
  CalendarDays,
  Sparkles,
  Flame,
  SunMedium,
  Moon,
  CloudSun,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Filter,
  Layers,
  ArrowRight,
  ShoppingCart,
  Clock,
  MapPin
} from 'lucide-react';

export const INDIAN_FESTIVALS_DATA = [
  // --- UPCOMING FESTIVALS ---
  {
    id: "fest_chhath_sandhya",
    name: "Chhath Puja — Day 3: Sandhya Arghya",
    date: "2026-11-15",
    day: "Sunday (Tomorrow!)",
    month: "November (Kartik Shukla Shashthi)",
    weather: "Pre-Winter (Hemant Ritu) • 13°C - 23°C • Clear Evening Skies",
    status: "upcoming_urgent",
    description: "Vratis offer Sandhya Arghya to the setting Sun at river ghats with bamboo Soop and Daura baskets.",
    retailDemand: "Thekua ingredients (Aashirvaad Atta, Amul Pure Ghee, Organic Gud/Jaggery), Banana bunches (Kela Ghaur), Sugarcane (Ganna with leaves), Clay Diyas, Fresh Radish & Pomelo.",
    aiAction: "CRITICAL ALERT: Pure Ghee & Atta demand will peak between 8:00 AM - 1:00 PM tomorrow. Allocate backroom buffer and keep Counter 1 Express active."
  },
  {
    id: "fest_chhath_usha",
    name: "Chhath Puja — Day 4: Usha Arghya & Parana",
    date: "2026-11-16",
    day: "Monday",
    month: "November (Kartik Shukla Saptami)",
    weather: "Pre-Winter • 12°C - 22°C • Chilly Morning Fog",
    status: "upcoming",
    description: "Morning Arghya to the rising Sun at dawn, concluding the 36-hour nirjala fast followed by festive Parana feast.",
    retailDemand: "Ginger-Jaggery water, Sweets, Raw Rice (Arwa Chawal), Chana Dal, Seasonal fruits, Fresh Paneer & Dairy.",
    aiAction: "Prepare for post-fast family feast purchases. Restock fresh dairy (Paneer, Milk) early morning."
  },
  {
    id: "fest_tulsi_vivah",
    name: "Dev Uthani Ekadashi & Tulsi Vivah",
    date: "2026-11-20",
    day: "Friday",
    month: "November (Kartik Shukla Ekadashi)",
    weather: "Pre-Winter • 12°C - 23°C • Crisp Autumn Air",
    status: "upcoming",
    description: "Lord Vishnu awakens from 4-month cosmic slumber (Chaturmas); ceremonial wedding of Tulsi with Shaligram commences the nationwide Hindu wedding season!",
    retailDemand: "Sugarcane mandap stalks, Sweet potato (Shakarkandi), Water chestnut (Singhara), Red Chunri, Ghee, Wedding gift hampers, Cadbury dry fruit packs.",
    aiAction: "Begin prominent display of wedding gift boxes and festive Puja essentials. Expect +80% surge in confectionery."
  },
  {
    id: "fest_gurpurab_devdiwali",
    name: "Guru Nanak Jayanti & Dev Diwali (Kartik Purnima)",
    date: "2026-11-24",
    day: "Tuesday",
    month: "November (Kartik Purnima)",
    weather: "Early Winter • 11°C - 22°C • Cool & Clear",
    status: "upcoming",
    description: "557th Prakash Parv of Guru Nanak Dev Ji with Langar feasts; Devotees light thousands of earthen diyas across ghats on Dev Diwali.",
    retailDemand: "Kada Prasad staples (Atta, Sugar, Pure Ghee in 1:1:1 ratio), Bulk rice and lentils for community Langar, Mustard oil, Diyas.",
    aiAction: "Stock up on 10kg Atta bags and 1L Ghee tins for community Langar preparations."
  },

  // --- TODAY'S FESTIVAL ---
  {
    id: "fest_chhath_kharna",
    name: "Chhath Puja — Day 2: Kharna (Today!)",
    date: "2026-11-14",
    day: "Saturday (Today)",
    month: "November (Kartik Shukla Panchami)",
    weather: "Pre-Winter (Hemant Ritu) • 14°C - 24°C • Pleasant Sunshine",
    status: "today",
    description: "Vratis observe a strict fast all day and prepare sacred Rasiyaw (Gur-Kheer cooked in cow milk on mango wood flame) and Chapati after sunset.",
    retailDemand: "Pure Cow Milk, Sugarcane Jaggery/Gud, Arwa Basmati Rice, Aashirvaad Atta, Pure Cow Ghee, Mango wood/Uple, Banana leaves.",
    aiAction: "ACTIVE LIVE: Peak rush detected on Camera 2 (Shelf A-1 & A-2). Shelf stock for Ghee and Atta updating in real-time."
  },

  // --- PAST FESTIVALS (LAST 2 MONTHS) ---
  {
    id: "fest_chhath_nahay",
    name: "Chhath Puja — Day 1: Nahay Khay",
    date: "2026-11-13",
    day: "Friday",
    month: "November (Kartik Shukla Chaturthi)",
    weather: "Pre-Winter • 13°C - 23°C • Chilly Morning",
    status: "past",
    description: "Holy river bath followed by cooking sattvik meal of Kaddu-Bhaat (Bottle gourd curry, Chana dal & Arwa rice in bronze/brass utensils).",
    retailDemand: "Lauki (Bottle Gourd), Chana Dal, Sendha Namak (Rock Salt), Pure Ghee, Raw Rice, Brass/Clay cookware.",
    aiAction: "Observed 160% surge in raw Basmati rice and Sendha Namak."
  },
  {
    id: "fest_bhai_dooj",
    name: "Bhai Dooj (Yama Dwitiya)",
    date: "2026-11-11",
    day: "Wednesday",
    month: "November (Kartik Shukla Dwitiya)",
    weather: "Pre-Winter • 14°C - 24°C • Mild & Pleasant",
    status: "past",
    description: "Sisters pray for brothers' long life, applying tilak and gifting sweets, dry fruits, and dry coconuts (Gola).",
    retailDemand: "Haldiram's Kaju Katli, Cadbury Celebrations gift packs, Dry fruit boxes (Almonds, Cashews), Dry Coconut (Gola), Roli-Chandan.",
    aiAction: "Sales of confectionery reached 480 units over 48 hours."
  },
  {
    id: "fest_govardhan",
    name: "Govardhan Puja & Annakut",
    date: "2026-11-10",
    day: "Tuesday",
    month: "November (Kartik Shukla Pratipada)",
    weather: "Pre-Winter • 14°C - 24°C • Cool Breeze",
    status: "past",
    description: "Celebration of Lord Krishna lifting Mount Govardhan; preparing Annakut feast comprising 56 food delicacies (Chhappan Bhog).",
    retailDemand: "Fresh Paneer, Milk, Curd, Mixed Vegetables, Cooking Oil, Grains, Besan, Mawa.",
    aiAction: "Dairy department recorded 98% shelf clearance by 2:00 PM."
  },
  {
    id: "fest_diwali",
    name: "Diwali (Deepawali & Maha Lakshmi Puja)",
    date: "2026-11-08",
    day: "Sunday",
    month: "November (Kartik Amavasya)",
    weather: "Pre-Winter • 15°C - 25°C • Festive Crisp Evening",
    status: "past",
    description: "The Festival of Lights! Worship of Goddess Lakshmi and Lord Ganesha; lighting clay diyas, bursting firecrackers, and gifting sweets.",
    retailDemand: "All-time retail peak: Sweets (Kaju Katli, Soan Papdi), Ferrero Rocher, Cadbury Celebrations, Clay Diyas, Mustard Oil, Basmati Rice, Ghee.",
    aiAction: "Highest single-day footfall: 3,840 shoppers. Revenue breached ₹4.8 Lakhs."
  },
  {
    id: "fest_choti_diwali",
    name: "Naraka Chaturdashi (Choti Diwali & Kali Puja)",
    date: "2026-11-07",
    day: "Saturday",
    month: "November (Kartik Krishna Chaturdashi)",
    weather: "Pre-Winter • 15°C - 25°C • Cool Night",
    status: "past",
    description: "Abhyanga Snan bath ritual, Yamadeep lighting at night to ward off untimely death.",
    retailDemand: "Mustard Oil (Kachi Ghani), Sesame seeds, Diyas, Ubtan body cleansers, Sweets.",
    aiAction: "Mustard oil and clay diyas saw 320% sales volume spike."
  },
  {
    id: "fest_dhanteras",
    name: "Dhanteras (Dhanatrayodashi)",
    date: "2026-11-06",
    day: "Friday",
    month: "November (Kartik Krishna Trayodashi)",
    weather: "Pre-Winter • 16°C - 25°C • Pleasant Autumn Day",
    status: "past",
    description: "Auspicious day dedicated to Lord Dhanvantari and Kuber; tradition of buying metals, brass utensils, electronics, and gold/silver coins.",
    retailDemand: "Brass Diya sets, Copper bottles, Steel cookware, Sweets gift boxes, Haldiram's Namkeen.",
    aiAction: "Aisle 3 (Festive & Puja) footfall spiked by +190%."
  },
  {
    id: "fest_karwa_chauth",
    name: "Karwa Chauth",
    date: "2026-10-29",
    day: "Thursday",
    month: "October (Kartik Krishna Chaturthi)",
    weather: "Autumn • 18°C - 26°C • Mild Cool Breeze",
    status: "past",
    description: "Married women observe a strict sunrise-to-moonrise fast for the long life of their husbands; broken after viewing the moon through a sieve.",
    retailDemand: "Karwa pots, Sieves (Chhanni), Sargi Sweets (Pheni, Feni), Dry fruits (California Almonds, Walnuts), Mehendi cones, Cosmetics.",
    aiAction: "Dry fruits and bakery sweets surged 280% on Oct 28-29."
  },
  {
    id: "fest_dussehra",
    name: "Dussehra (Vijayadashami)",
    date: "2026-10-20",
    day: "Tuesday",
    month: "October (Ashwin Shukla Dashami)",
    weather: "Autumn (Sharad Ritu) • 21°C - 28°C • Clear Blue Skies",
    status: "past",
    description: "Victory of Lord Rama over Ravana and Goddess Durga over Mahishasura. Effigies of Ravana burned; eating Jalebi and Fafda tradition.",
    retailDemand: "Jalebi & Fafda ingredients (Besan, Oil, Sugar), Haldiram's Namkeen, Soft drinks, Sweet gift boxes.",
    aiAction: "Snacks & Namkeen inventory turned over 2.4 times."
  },
  {
    id: "fest_navratri",
    name: "Sharad Navratri & Durga Puja (9 Sacred Days)",
    date: "2026-10-11 to 2026-10-19",
    day: "Sun to Mon (9 Days)",
    month: "October (Ashwin Shukla Pratipada - Navami)",
    weather: "Autumn (Sharad Ritu) • 22°C - 29°C • Pleasant Sunshine",
    status: "past",
    description: "Nine nights of dancing (Garba & Dandiya) and devotion to the 9 avatars of Goddess Durga; millions observe fasting (Vrat).",
    retailDemand: "Vrat essentials: Kuttu Atta (Buckwheat), Singhara Atta, Samak Rice, Sabudana (Tapioca), Sendha Namak, Makhana, Pure Ghee, Red Chunri.",
    aiAction: "Fast-moving Vrat grains generated ₹3.2 Lakhs over the 9 days."
  },
  {
    id: "fest_pitru_paksha",
    name: "Pitru Paksha (Shradh Period)",
    date: "2026-09-26 to 2026-10-10",
    day: "16-day lunar period",
    month: "September - October (Bhadrapada Purnima - Ashwin Amavasya)",
    weather: "Monsoon Retreat • 24°C - 31°C • Pleasant Autumn Breeze",
    status: "past",
    description: "16-day lunar period when Hindus pay homage to their ancestors through food offerings (Tarpan & Pinda Daan).",
    retailDemand: "Basmati Rice, Milk, Mawa, Sugar, Banana, Atta, Ghee, Black sesame seeds (Til), Barley (Jau).",
    aiAction: "Steady staples demand; higher sales of dairy and Basmati rice."
  },
  {
    id: "fest_ganesh_chaturthi",
    name: "Ganesh Chaturthi & 10-Day Ganeshotsav",
    date: "2026-09-14 to 2026-09-25",
    day: "10-day celebration",
    month: "September (Bhadrapada Shukla Chaturthi - Anant Chaturdashi)",
    weather: "Late Monsoon • 28°C - 33°C • Humid & Showers",
    status: "past",
    description: "Lord Ganesha idol installation in homes and pandals, daily prayers, and culmination with Ganesh Visarjan on Anant Chaturdashi.",
    retailDemand: "Modak ingredients (Besan, Rava/Suji, Coconut, Elaichi, Ghee), Motichoor Ladoo, Puja camphor, Agarbatti, Dhoop, Modak moulds.",
    aiAction: "First major festive spike of the autumn season: +210% surge in sweets and ghee."
  }
];

export default function IndianCalendar({ onNavigateToDatabase }) {
  const [filterMonth, setFilterMonth] = useState('All');

  const filteredFestivals = INDIAN_FESTIVALS_DATA.filter(f => {
    if (filterMonth === 'All') return true;
    return f.month.toLowerCase().includes(filterMonth.toLowerCase());
  });

  return (
    <div className="space-y-6">
      {/* 1. Header & Today's Panchang Banner */}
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
                    Vikram Samvat 2083
                  </span>
                </div>
                <p className="text-xs text-orange-100 mt-1">
                  Comprehensive 2-Month Hindu Festival Timeline (September – November 2026) correlating seasons, weather, and consumer buying trends.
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
            <span className="text-white font-bold text-sm mt-0.5 block">Saturday, 14 Nov 2026</span>
          </div>
          <div className="bg-white/10 backdrop-blur-xs p-3 rounded-lg border border-white/15">
            <span className="text-orange-200 text-[10px] uppercase font-bold tracking-wider block">Hindu Panchang Tithi</span>
            <span className="text-white font-bold text-sm mt-0.5 block">Kartik Shukla Panchami</span>
          </div>
          <div className="bg-white/10 backdrop-blur-xs p-3 rounded-lg border border-white/15">
            <span className="text-orange-200 text-[10px] uppercase font-bold tracking-wider block">Active Season (Ritu)</span>
            <span className="text-white font-bold text-sm mt-0.5 block">Hemant Ritu (Pre-Winter)</span>
          </div>
          <div className="bg-white/10 backdrop-blur-xs p-3 rounded-lg border border-white/15">
            <span className="text-orange-200 text-[10px] uppercase font-bold tracking-wider block">Today&apos;s Festival</span>
            <span className="text-amber-200 font-bold text-sm mt-0.5 flex items-center gap-1">
              <SunMedium className="w-4 h-4 text-amber-300" />
              Chhath Puja: Kharna
            </span>
          </div>
        </div>
      </div>

      {/* 2. Critical Upcoming Festival Radar (Tomorrow & Beyond) */}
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
            Camera Time-Series Synced
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Urgent Card: Tomorrow */}
          <div className="bg-gradient-to-br from-orange-50 to-amber-50/60 rounded-xl p-4 border border-orange-200 relative overflow-hidden">
            <div className="flex items-start justify-between gap-2 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-orange-600 text-white">
                Tomorrow • Nov 15
              </span>
              <span className="text-xs font-bold text-orange-800 flex items-center gap-1">
                <SunMedium className="w-3.5 h-3.5 text-orange-600" />
                Setting Sun Offering
              </span>
            </div>
            <h3 className="font-bold text-slate-900 text-base">Chhath Puja: Sandhya Arghya</h3>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Vratis assemble at riverbanks before sunset. Families make sacred Thekua using pure ingredients.
            </p>
            <div className="mt-3 p-2.5 rounded-lg bg-white/80 border border-orange-200/80 text-xs">
              <strong className="text-orange-950 block mb-1">💡 AI Restock Directive:</strong>
              <span className="text-slate-700">
                Ensure <strong>Amul Pure Ghee (1L)</strong> and <strong>Aashirvaad Atta (10kg)</strong> are placed on front pallets by 8:00 AM. Demand will spike +240% during morning hours.
              </span>
            </div>
          </div>

          {/* Upcoming Card: Tulsi Vivah & Wedding Season */}
          <div className="bg-gradient-to-br from-indigo-50 to-blue-50/60 rounded-xl p-4 border border-indigo-200 relative overflow-hidden">
            <div className="flex items-start justify-between gap-2 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-600 text-white">
                Next Week • Nov 20
              </span>
              <span className="text-xs font-bold text-indigo-800 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                Wedding Season Kickoff
              </span>
            </div>
            <h3 className="font-bold text-slate-900 text-base">Dev Uthani Ekadashi & Tulsi Vivah</h3>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Lord Vishnu awakens from Chaturmas. Auspicious Hindu marriage season begins nationwide.
            </p>
            <div className="mt-3 p-2.5 rounded-lg bg-white/80 border border-indigo-200/80 text-xs">
              <strong className="text-indigo-950 block mb-1">💡 AI Merchandising Directive:</strong>
              <span className="text-slate-700">
                Setup prime endcaps for <strong>Cadbury Celebrations Gift Boxes</strong>, premium dry fruits (Almonds, Cashews), and wedding return gifts.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Interactive 2-Month Festival Timeline & Historical Analysis */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Month Filter Bar */}
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50">
          <div>
            <h3 className="text-sm font-bold text-slate-900">2-Month Indian Festival Journey (Sept – Nov 2026)</h3>
            <p className="text-xs text-slate-500">Historical camera footfall, weather dynamics, and product velocity.</p>
          </div>

          <div className="flex items-center gap-1.5 p-1 bg-white rounded-lg border border-slate-200 text-xs font-semibold">
            {['All', 'November', 'October', 'September'].map(m => (
              <button
                key={m}
                onClick={() => setFilterMonth(m)}
                className={`px-3 py-1 rounded-md transition cursor-pointer ${
                  filterMonth === m ? 'bg-orange-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {m === 'All' ? 'All Months' : `${m}`}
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
                          UPCOMING
                        </span>
                      )}
                      {!isToday && !isUpcoming && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-600">
                          Completed
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-4 text-xs text-slate-500 flex-wrap">
                      <span className="font-semibold text-slate-700 flex items-center gap-1">
                        <CalendarDays className="w-3.5 h-3.5 text-orange-600" />
                        {fest.date} ({fest.day})
                      </span>
                      <span className="text-slate-600 font-medium">
                        🌙 {fest.month}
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
                  <div className="md:w-72 bg-white rounded-lg p-3 border border-slate-200 shadow-2xs text-xs">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 block mb-1">
                      Camera AI Observation
                    </span>
                    <p className="text-slate-700 text-[11px] leading-relaxed">
                      {fest.aiAction}
                    </p>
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
