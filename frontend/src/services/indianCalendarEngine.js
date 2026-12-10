// Real-Time Indian Retail Calendar, Hindu Panchang & Seasonal AI Engine
// Computes dates, Vikram Samvat, Panchang Tithi, Ritu (season), and festival retail directives dynamically from the live clock.

const SYNODIC_MONTH = 29.530588853;
const NEW_MOON_EPOCH_UTC = Date.UTC(2000, 0, 6, 18, 14, 0);

const SHUKLA_TITHIS = [
  "Shukla Pratipada", "Shukla Dwitiya", "Shukla Tritiya", "Shukla Chaturthi", "Shukla Panchami",
  "Shukla Shashthi", "Shukla Saptami", "Shukla Ashtami", "Shukla Navami", "Shukla Dashami",
  "Shukla Ekadashi", "Shukla Dwadashi", "Shukla Trayodashi", "Shukla Chaturdashi", "Purnima"
];

const KRISHNA_TITHIS = [
  "Krishna Pratipada", "Krishna Dwitiya", "Krishna Tritiya", "Krishna Chaturthi", "Krishna Panchami",
  "Krishna Shashthi", "Krishna Saptami", "Krishna Ashtami", "Krishna Navami", "Krishna Dashami",
  "Krishna Ekadashi", "Krishna Dwadashi", "Krishna Trayodashi", "Krishna Chaturdashi", "Amavasya"
];

export function startOfLocalDay(date = new Date()) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function parseLocalDate(isoDateStr) {
  const [y, m, d] = isoDateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function toLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(date, days) {
  const d = startOfLocalDay(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function diffCalendarDays(targetDate, baseDate = new Date()) {
  const t = startOfLocalDay(targetDate).getTime();
  const b = startOfLocalDay(baseDate).getTime();
  return Math.round((t - b) / 86400000);
}

export function formatLongDate(date = new Date()) {
  return date.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

export function formatShortMonthDay(date) {
  return date.toLocaleDateString('en-IN', {
    month: 'short',
    day: 'numeric'
  });
}

export function getVikramSamvat(date = new Date()) {
  // Vikram Samvat transitions around Chaitra Shukla Pratipada (late March / early April)
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  if (month > 3 || (month === 3 && day >= 25)) {
    return year + 57;
  }
  return year + 56;
}

export function getActiveRitu(date = new Date()) {
  const m = date.getMonth() + 1;
  const d = date.getDate();
  const md = m * 100 + d;

  if (md >= 1115 || md <= 114) {
    return {
      name: "Hemant Ritu (Pre-Winter)",
      weather: "Pre-Winter (Hemant Ritu) • 12°C - 23°C • Cool Crisp Evenings",
      tempRange: "12°C - 23°C",
      retailShift: "Winter Wellness, Hot Beverages, Ghee & Dry Fruits"
    };
  }
  if (md >= 115 && md <= 314) {
    return {
      name: "Shishir Ritu (Winter)",
      weather: "Winter (Shishir Ritu) • 9°C - 21°C • Chilly Mornings",
      tempRange: "9°C - 21°C",
      retailShift: "Warm Beverages, Chyawanprash, Skincare & Winter Staples"
    };
  }
  if (md >= 315 && md <= 514) {
    return {
      name: "Vasanta Ritu (Spring)",
      weather: "Spring (Vasanta Ritu) • 20°C - 33°C • Pleasant & Breezy",
      tempRange: "20°C - 33°C",
      retailShift: "Festive Snacks, Cooling Drinks & Household Refresh"
    };
  }
  if (md >= 515 && md <= 714) {
    return {
      name: "Grishma Ritu (Summer)",
      weather: "Summer (Grishma Ritu) • 30°C - 42°C • Warm & Dry",
      tempRange: "30°C - 42°C",
      retailShift: "Cold Beverages, Juices, Ice Cream & Hydration"
    };
  }
  if (md >= 715 && md <= 914) {
    return {
      name: "Varsha Ritu (Monsoon)",
      weather: "Monsoon (Varsha Ritu) • 26°C - 33°C • Humid & Showers",
      tempRange: "26°C - 33°C",
      retailShift: "Immunity Care, Hot Snacks, Packaged Foods & Home Hygiene"
    };
  }
  return {
    name: "Sharad Ritu (Autumn)",
    weather: "Autumn (Sharad Ritu) • 19°C - 29°C • Clear Festive Skies",
    tempRange: "19°C - 29°C",
    retailShift: "Festive Sweets, Dry Fruits, Puja Essentials & Gifting"
  };
}

function getLunarMonthFromFullMoon(fullMoonDate) {
  const m = fullMoonDate.getMonth() + 1;
  const d = fullMoonDate.getDate();
  const md = m * 100 + d;

  if (md >= 321 && md <= 421) return "Chaitra";
  if (md >= 422 && md <= 521) return "Vaishakha";
  if (md >= 522 && md <= 621) return "Jyeshtha";
  if (md >= 622 && md <= 722) return "Ashadha";
  if (md >= 723 && md <= 822) return "Shravana";
  if (md >= 823 && md <= 922) return "Bhadrapada";
  if (md >= 923 && md <= 1026) return "Ashwin";
  if (md >= 1027 && md <= 1126) return "Kartik";
  if (md >= 1127 && md <= 1226) return "Margashirsha";
  if (md >= 1227 || md <= 125) return "Pausha";
  if (md >= 126 && md <= 223) return "Magha";
  return "Phalguna";
}

export function getPanchangInfo(date = new Date()) {
  // Evaluate at ~6:00 AM IST (00:30 UTC) for Udaya Tithi
  const udayaUtc = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 0, 30, 0);
  const daysSinceEpoch = (udayaUtc - NEW_MOON_EPOCH_UTC) / 86400000;
  const cycleIdx = Math.floor(daysSinceEpoch / SYNODIC_MONTH);
  const lunarAge = ((daysSinceEpoch % SYNODIC_MONTH) + SYNODIC_MONTH) % SYNODIC_MONTH;
  const tithiZeroBased = Math.min(29, Math.floor((lunarAge / SYNODIC_MONTH) * 30));
  const tithiNum = tithiZeroBased + 1; // 1..30

  const isShukla = tithiNum <= 15;
  const tithiLabel = isShukla
    ? SHUKLA_TITHIS[tithiNum - 1]
    : KRISHNA_TITHIS[tithiNum - 16];

  // Purnimanta month: Krishna Paksha belongs to the upcoming Purnima cycle
  const purnimantaCycle = isShukla ? cycleIdx : cycleIdx + 1;
  const fullMoonUtc = NEW_MOON_EPOCH_UTC + (purnimantaCycle + 0.5) * SYNODIC_MONTH * 86400000;
  const fullMoonDate = new Date(fullMoonUtc);
  const lunarMonth = getLunarMonthFromFullMoon(fullMoonDate);

  return {
    lunarMonth,
    paksha: isShukla ? "Shukla Paksha" : "Krishna Paksha",
    tithi: tithiLabel,
    fullTithi: `${lunarMonth} ${tithiLabel}`,
    vikramSamvat: getVikramSamvat(date)
  };
}

// Comprehensive multi-year Indian retail festival & seasonal calendar (2026–2027)
const RAW_FESTIVALS = [
  // --- SEPT – NOV 2026 ---
  {
    id: "fest_ganesh_chaturthi_2026",
    name: "Ganesh Chaturthi & 10-Day Ganeshotsav",
    shortName: "Ganeshotsav",
    startDate: "2026-09-14",
    endDate: "2026-09-25",
    panchangMonth: "September (Bhadrapada Shukla Chaturthi – Anant Chaturdashi)",
    weather: "Late Monsoon • 28°C - 33°C • Humid & Showers",
    tag: "Modak & Puja Season",
    description: "Lord Ganesha idol installation in homes and pandals, daily prayers, and culmination with Ganesh Visarjan on Anant Chaturdashi.",
    retailDemand: "Modak ingredients (Besan, Rava/Suji, Coconut, Elaichi, Ghee), Motichoor Ladoo, Puja camphor, Agarbatti, Dhoop.",
    aiAction: "First major festive spike of autumn: +210% surge in sweets, coconut, and pure ghee."
  },
  {
    id: "fest_pitru_paksha_2026",
    name: "Pitru Paksha (Shradh Period)",
    shortName: "Pitru Paksha",
    startDate: "2026-09-26",
    endDate: "2026-10-10",
    panchangMonth: "September – October (Bhadrapada Purnima – Ashwin Amavasya)",
    weather: "Monsoon Retreat • 24°C - 31°C • Pleasant Autumn Breeze",
    tag: "Staples & Dairy Period",
    description: "16-day lunar period when families pay homage to ancestors through sattvik food offerings.",
    retailDemand: "Basmati Rice, Milk, Mawa, Sugar, Banana, Atta, Ghee, Black sesame seeds (Til), Barley.",
    aiAction: "Steady staples demand; higher sales of dairy, kheer ingredients, and Basmati rice."
  },
  {
    id: "fest_navratri_2026",
    name: "Sharad Navratri & Durga Puja (9 Sacred Days)",
    shortName: "Sharad Navratri",
    startDate: "2026-10-11",
    endDate: "2026-10-19",
    panchangMonth: "October (Ashwin Shukla Pratipada – Navami)",
    weather: "Autumn (Sharad Ritu) • 22°C - 29°C • Pleasant Sunshine",
    tag: "Vrat & Fasting Surge",
    description: "Nine nights of devotion to Goddess Durga; millions observe fasting (Vrat) and host Kanya Pujan.",
    retailDemand: "Kuttu Atta, Singhara Atta, Samak Rice, Sabudana, Sendha Namak, Makhana, Pure Ghee, Red Chunri.",
    aiAction: "Fast-moving Vrat grains and dry fruits spike sharply across all 9 days."
  },
  {
    id: "fest_dussehra_2026",
    name: "Dussehra (Vijayadashami)",
    shortName: "Dussehra",
    startDate: "2026-10-20",
    endDate: "2026-10-20",
    panchangMonth: "October (Ashwin Shukla Dashami)",
    weather: "Autumn (Sharad Ritu) • 21°C - 28°C • Clear Blue Skies",
    tag: "Snacks & Celebration",
    description: "Victory of Lord Rama over Ravana; traditional Jalebi-Fafda feasts and family gatherings.",
    retailDemand: "Besan, Cooking Oil, Sugar, Haldiram's Namkeen, Soft drinks, Sweet gift boxes.",
    aiAction: "Snacks & Namkeen inventory turns over 2.4x normal daily baseline."
  },
  {
    id: "fest_karwa_chauth_2026",
    name: "Karwa Chauth",
    shortName: "Karwa Chauth",
    startDate: "2026-10-29",
    endDate: "2026-10-29",
    panchangMonth: "October (Kartik Krishna Chaturthi)",
    weather: "Autumn • 18°C - 26°C • Mild Cool Breeze",
    tag: "Dry Fruits & Sweets",
    description: "Sunrise-to-moonrise fast observed with traditional Sargi sweets, dry fruits, and puja essentials.",
    retailDemand: "Sargi Sweets (Pheni), Dry fruits (Almonds, Walnuts), Mehendi cones, Festive Gift Packs.",
    aiAction: "Dry fruits and bakery sweets surge +280% on Karwa Chauth eve."
  },
  {
    id: "fest_dhanteras_2026",
    name: "Dhanteras (Dhanatrayodashi)",
    shortName: "Dhanteras",
    startDate: "2026-11-06",
    endDate: "2026-11-06",
    panchangMonth: "November (Kartik Krishna Trayodashi)",
    weather: "Pre-Winter • 16°C - 25°C • Pleasant Autumn Day",
    tag: "Utensils & Festive Shopping",
    description: "Auspicious day for buying brass/steel utensils, Puja items, electronics, and festive sweets.",
    retailDemand: "Brass Diya sets, Copper/Steel cookware, Sweets gift boxes, Haldiram's Namkeen.",
    aiAction: "Aisle 3 (Festive & Puja) footfall spikes +190% throughout the afternoon."
  },
  {
    id: "fest_diwali_2026",
    name: "Diwali (Deepawali & Maha Lakshmi Puja)",
    shortName: "Diwali",
    startDate: "2026-11-08",
    endDate: "2026-11-08",
    panchangMonth: "November (Kartik Amavasya)",
    weather: "Pre-Winter • 15°C - 25°C • Crisp Festive Evening",
    tag: "Peak Retail Day",
    description: "Festival of Lights! Lakshmi-Ganesha puja, lighting diyas, and gifting mithai & chocolate hampers.",
    retailDemand: "Kaju Katli, Soan Papdi, Ferrero Rocher, Cadbury Celebrations, Clay Diyas, Mustard Oil, Ghee.",
    aiAction: "Highest single-day footfall of the year; prioritize express checkout lanes."
  },
  {
    id: "fest_bhai_dooj_2026",
    name: "Bhai Dooj (Yama Dwitiya)",
    shortName: "Bhai Dooj",
    startDate: "2026-11-11",
    endDate: "2026-11-11",
    panchangMonth: "November (Kartik Shukla Dwitiya)",
    weather: "Pre-Winter • 14°C - 24°C • Mild & Pleasant",
    tag: "Gifting & Confectionery",
    description: "Sisters apply tilak and gift sweets, dry fruits, and dry coconuts (Gola).",
    retailDemand: "Haldiram's Kaju Katli, Cadbury Celebrations, Dry fruit boxes, Dry Coconut (Gola), Roli-Chandan.",
    aiAction: "Keep front-of-store gifting endcaps replenished through afternoon."
  },
  {
    id: "fest_chhath_2026",
    name: "Chhath Puja (Nahay Khay to Usha Arghya)",
    shortName: "Chhath Puja",
    startDate: "2026-11-13",
    endDate: "2026-11-16",
    panchangMonth: "November (Kartik Shukla Chaturthi – Saptami)",
    weather: "Pre-Winter (Hemant Ritu) • 13°C - 23°C • Clear Skies",
    tag: "Ghee, Atta & Jaggery Peak",
    description: "Four-day Sun worship festival featuring Kharna Rasiyaw, Sandhya Arghya, and Usha Arghya with sacred Thekua prasad.",
    retailDemand: "Amul Pure Ghee (1L), Aashirvaad Atta (10kg), Organic Jaggery/Gud, Arwa Basmati Rice, Clay Diyas, Seasonal Fruits.",
    aiAction: "Front-pallet placement for Pure Ghee, Atta, and Jaggery with express checkout active."
  },
  {
    id: "fest_tulsi_vivah_2026",
    name: "Dev Uthani Ekadashi & Tulsi Vivah",
    shortName: "Tulsi Vivah",
    startDate: "2026-11-20",
    endDate: "2026-11-20",
    panchangMonth: "November (Kartik Shukla Ekadashi)",
    weather: "Pre-Winter • 12°C - 23°C • Crisp Air",
    tag: "Wedding Season Kickoff",
    description: "Lord Vishnu awakens from Chaturmas; ceremonial Tulsi Vivah commences the Hindu marriage season.",
    retailDemand: "Sugarcane, Sweet potato, Water chestnut, Red Chunri, Ghee, Cadbury dry fruit packs, Wedding gift hampers.",
    aiAction: "Promote wedding gift boxes and dry fruit assortments across entrance aisles."
  },
  {
    id: "fest_gurpurab_2026",
    name: "Guru Nanak Jayanti & Dev Diwali (Kartik Purnima)",
    shortName: "Kartik Purnima",
    startDate: "2026-11-24",
    endDate: "2026-11-24",
    panchangMonth: "November (Kartik Purnima)",
    weather: "Early Winter • 11°C - 22°C • Cool & Clear",
    tag: "Langar & Diya Rush",
    description: "Prakash Parv Langar feasts alongside Kartik Purnima / Dev Diwali lamp lighting.",
    retailDemand: "Kada Prasad staples (Atta, Sugar, Pure Ghee), Bulk Rice & Toor Dal, Mustard Oil, Earthen Diyas.",
    aiAction: "Stock bulk 10kg Atta bags, 1L Ghee tins, and Toor Dal for community Langar orders."
  },

  // --- DECEMBER 2026 ---
  {
    id: "fest_vivah_panchami_2026",
    name: "Vivah Panchami (Shri Ram-Sita Vivah Utsav)",
    shortName: "Vivah Panchami",
    startDate: "2026-12-14",
    endDate: "2026-12-14",
    panchangMonth: "December (Margashirsha Shukla Panchami)",
    weather: "Pre-Winter (Hemant Ritu) • 10°C - 22°C • Crisp & Chilly Evening",
    tag: "Wedding & Temple Feast Peak",
    description: "Celebrates the sacred wedding anniversary of Lord Rama and Goddess Sita with temple processions, Ramcharitmanas recitals, and wedding feasts across North India.",
    retailDemand: "Amul Pure Ghee (1L), Aashirvaad Atta (10kg), India Gate Basmati Rice, Cadbury Celebrations Gift Packs, Dry Fruits (Almonds/Cashews), Brass Puja Diya & Camphor.",
    aiAction: "Ensure Amul Pure Ghee (1L), Basmati Rice (5kg), and festive dry fruit gift boxes are staged on front pallets by 8:00 AM (+190% expected evening demand)."
  },
  {
    id: "fest_kharmas_winter_2026",
    name: "Dhanu Sankranti & Kharmas Winter Shift",
    shortName: "Dhanu Sankranti",
    startDate: "2026-12-16",
    endDate: "2026-12-16",
    panchangMonth: "December (Margashirsha Shukla Saptami)",
    weather: "Pre-Winter (Hemant Ritu) • 9°C - 21°C • Cold Morning Fog",
    tag: "Winter Wellness & Staples",
    description: "Sun enters Sagittarius (Dhanu Rashi), marking Kharmas—a spiritual month where weddings pause and households focus on charity, warmth, and winter immunity staples.",
    retailDemand: "Organic Jaggery/Gud, Black Sesame (Til), Pure Ghee, Dry Fruits, Tea/Coffee, Chyawanprash, Basmati Rice & Toor Dal.",
    aiAction: "Rotate wedding impulse displays toward winter wellness, warm beverages, jaggery, and daily grocery staples."
  },
  {
    id: "fest_gita_jayanti_2026",
    name: "Gita Jayanti & Mokshada Ekadashi",
    shortName: "Gita Jayanti",
    startDate: "2026-12-20",
    endDate: "2026-12-20",
    panchangMonth: "December (Margashirsha Shukla Ekadashi)",
    weather: "Pre-Winter (Hemant Ritu) • 9°C - 20°C • Cool Sunny Day",
    tag: "Ekadashi Vrat Demand",
    description: "Sacred anniversary of the Bhagavad Gita discourse alongside Mokshada Ekadashi fasting and temple prasad distribution.",
    retailDemand: "Vrat essentials (Sabudana, Makhana, Sendha Namak), California Almonds, Pure Cow Milk & Paneer, Fresh Fruits, Puja Incense (Agarbatti).",
    aiAction: "Feature Ekadashi Vrat staples and dry fruits near Aisle 3 entrance; allocate 2 floor staff for weekend afternoon rush."
  },
  {
    id: "fest_dattatreya_purnima_2026",
    name: "Margashirsha Purnima & Dattatreya Jayanti",
    shortName: "Margashirsha Purnima",
    startDate: "2026-12-23",
    endDate: "2026-12-23",
    panchangMonth: "December (Margashirsha Purnima)",
    weather: "Pre-Winter (Hemant Ritu) • 8°C - 20°C • Chilly Morning",
    tag: "Satyanarayan Puja Rush",
    description: "Auspicious full moon dedicated to Lord Dattatreya and Satyanarayan Katha home pujas across families.",
    retailDemand: "Suji/Rava, Pure Ghee, Bananas, Milk, Panchamrit ingredients, Camphor, Sandalwood Agarbatti, Sweets.",
    aiAction: "Bundle Puja Camphor, Agarbatti, and Pure Ghee near Shelf D-2 ahead of morning Satyanarayan Puja shopping."
  },
  {
    id: "fest_christmas_2026",
    name: "Christmas & Winter Holiday Eve",
    shortName: "Christmas",
    startDate: "2026-12-25",
    endDate: "2026-12-25",
    panchangMonth: "December (Pausha Krishna Dwitiya)",
    weather: "Pre-Winter (Hemant Ritu) • 8°C - 19°C • Crisp Holiday Air",
    tag: "Bakery, Chocolates & Gifting",
    description: "Festive Christmas celebrations and winter school holidays driving strong family footfall for chocolates, cakes, and party snacks.",
    retailDemand: "Ferrero Rocher (16 Pcs), Cadbury Celebrations, Plum Cakes & Bakery, Haldiram's Aloo Bhujia, Soft Drinks, Instant Noodles.",
    aiAction: "Highlight Ferrero Rocher & Cadbury gift packs at Checkout Express lanes; keep Counter 4 open from 4:30 PM - 9:00 PM."
  },
  {
    id: "fest_new_year_eve_2026",
    name: "New Year's Eve & Year-End Celebration Rush",
    shortName: "New Year's Eve",
    startDate: "2026-12-31",
    endDate: "2026-12-31",
    panchangMonth: "December (Pausha Krishna Ashtami)",
    weather: "Pre-Winter • 7°C - 19°C • Cold Evening Fog",
    tag: "Party Snacks & Beverages",
    description: "Year-end house parties and family dinners create peak evening demand for snacks, beverages, dairy, and gift hampers.",
    retailDemand: "Haldiram's Namkeen & Bhujia, Maggi 12-Packs, Soft Drinks, Amul Butter & Paneer, Ferrero Rocher, Party Disposables.",
    aiAction: "Double-stack snacks & party beverages on Aisle 2 endcaps and staff all 4 checkout counters from 5:00 PM - 10:00 PM."
  },

  // --- 2027 FULL YEAR CALENDAR ---
  {
    id: "fest_new_year_2027",
    name: "New Year's Day 2027",
    shortName: "New Year 2027",
    startDate: "2027-01-01",
    endDate: "2027-01-01",
    panchangMonth: "January (Pausha Krishna Navami)",
    weather: "Pre-Winter • 7°C - 19°C • Foggy Morning",
    tag: "Family Feast & Gifting",
    description: "New Year temple visits and family lunches drive high morning demand for sweets, dairy, and staples.",
    retailDemand: "Haldiram's Kaju Katli, Mother Dairy Paneer, Basmati Rice, Pure Ghee, Chocolate Gift Boxes.",
    aiAction: "Restock fresh dairy (Paneer, Butter) and mithai gift packs before 9:00 AM."
  },
  {
    id: "fest_lohri_2027",
    name: "Lohri (Winter Harvest Bonfire)",
    shortName: "Lohri",
    startDate: "2027-01-13",
    endDate: "2027-01-13",
    panchangMonth: "January (Pausha Shukla Shashthi)",
    weather: "Pre-Winter • 7°C - 18°C • Cold Night",
    tag: "Til, Gud & Popcorn Surge",
    description: "North Indian winter harvest festival celebrated around bonfires with Rewari, Gajak, peanuts, and popcorn.",
    retailDemand: "Organic Jaggery/Gud, Sesame (Til) Gajak & Rewari, Roasted Peanuts, Popcorn, Pure Ghee, Dry Fruits.",
    aiAction: "Create a dedicated Lohri & Sankranti island display near Entrance Foyer."
  },
  {
    id: "fest_makar_sankranti_2027",
    name: "Makar Sankranti / Khichdi / Pongal",
    shortName: "Makar Sankranti",
    startDate: "2027-01-14",
    endDate: "2027-01-14",
    panchangMonth: "January (Pausha Shukla Saptami)",
    weather: "Pre-Winter • 8°C - 19°C • Crisp Sunshine",
    tag: "Khichdi & Til-Gud Peak",
    description: "Sun enters Capricorn (Uttarayana). Families prepare sacred Khichdi with pure ghee and exchange Til-Gud sweets.",
    retailDemand: "Arwa Rice, Urad/Moong Dal, Amul Pure Ghee, Organic Jaggery/Gud, Til-Ladoo, Seasonal Vegetables.",
    aiAction: "Expect +220% surge in Jaggery, Dal, Rice, and Pure Ghee between 7:00 AM - 1:00 PM."
  },
  {
    id: "fest_republic_day_2027",
    name: "Republic Day Holiday",
    shortName: "Republic Day",
    startDate: "2027-01-26",
    endDate: "2027-01-26",
    panchangMonth: "January (Magha Krishna Chaturthi)",
    weather: "Shishir Ritu (Winter) • 9°C - 21°C • Pleasant Day",
    tag: "Holiday Family Shopping",
    description: "National holiday driving daytime family grocery and snack replenishment.",
    retailDemand: "Maggi 12-Packs, Haldiram's Namkeen, Staples, Dairy & Breakfast Packs.",
    aiAction: "Keep afternoon Express Counter open for high family basket volume."
  },
  {
    id: "fest_vasant_panchami_2027",
    name: "Vasant Panchami (Saraswati Puja)",
    shortName: "Vasant Panchami",
    startDate: "2027-02-11",
    endDate: "2027-02-11",
    panchangMonth: "February (Magha Shukla Panchami)",
    weather: "Shishir Ritu • 12°C - 24°C • Mild & Sunny",
    tag: "Yellow Sweets & Puja",
    description: "Worship of Goddess Saraswati and welcome of spring; families prepare yellow Kesari Halwa and Boondi Ladoo.",
    retailDemand: "Besan, Suji, Saffron/Turmeric, Pure Ghee, Basmati Rice, Puja Flowers & Agarbatti.",
    aiAction: "Highlight Pure Ghee, Besan, and Puja essentials in Aisle 1 & Aisle 3."
  },
  {
    id: "fest_maha_shivaratri_2027",
    name: "Maha Shivaratri",
    shortName: "Maha Shivaratri",
    startDate: "2027-03-06",
    endDate: "2027-03-06",
    panchangMonth: "March (Phalguna Krishna Chaturdashi)",
    weather: "Shishir Ritu • 15°C - 28°C • Pleasant",
    tag: "Fasting & Milk Demand",
    description: "Night-long Shiva worship with Panchamrit offerings and day-long Vrat fasting.",
    retailDemand: "Pure Milk, Curd, Honey, Ghee, Sabudana, Kuttu/Singhara Atta, Makhana, Fruits.",
    aiAction: "Double morning dairy replenishment (Milk, Curd) and stage Vrat shelves at eye level."
  },
  {
    id: "fest_holi_2027",
    name: "Holika Dahan & Rangwali Holi",
    shortName: "Holi",
    startDate: "2027-03-21",
    endDate: "2027-03-22",
    panchangMonth: "March (Phalguna Purnima – Chaitra Krishna Pratipada)",
    weather: "Vasanta Ritu (Spring) • 19°C - 32°C • Warm & Sunny",
    tag: "Gujiya, Snacks & Cold Drinks",
    description: "Festival of Colors! Families prepare Gujiya, Dahi Bhalla, and Thandai while stocking festive snacks and beverages.",
    retailDemand: "Maida, Mawa/Khoya, Pure Ghee, Refined Oil, Dry Fruits, Namkeen, Thandai/Cold Beverages, Organic Gulal.",
    aiAction: "Expect +260% surge in Edible Oil, Ghee, Namkeen, and Beverages 48 hours prior."
  },
  {
    id: "fest_raksha_bandhan_2027",
    name: "Raksha Bandhan",
    shortName: "Raksha Bandhan",
    startDate: "2027-08-17",
    endDate: "2027-08-17",
    panchangMonth: "August (Shravana Purnima)",
    weather: "Varsha Ritu (Monsoon) • 26°C - 33°C • Humid",
    tag: "Sweets & Gift Packs Peak",
    description: "Celebration of sibling bond with Rakhi tying and gifting of sweets, chocolates, and dry fruit hampers.",
    retailDemand: "Haldiram's Kaju Katli, Cadbury Celebrations, Ferrero Rocher, Dry Fruit Packs, Roli-Chawal.",
    aiAction: "Create front-of-store Rakhi & Mithai gift towers with dedicated gift-bagging support."
  },
  {
    id: "fest_janmashtami_2027",
    name: "Shri Krishna Janmashtami",
    shortName: "Janmashtami",
    startDate: "2027-08-25",
    endDate: "2027-08-25",
    panchangMonth: "August (Bhadrapada Krishna Ashtami)",
    weather: "Varsha Ritu • 26°C - 32°C • Monsoon Showers",
    tag: "Dairy, Makhan & Fasting",
    description: "Midnight celebration of Lord Krishna's birth with Panchamrit, Makhan-Mishri, and Dhaniya Panjiri.",
    retailDemand: "Amul Butter, Milk, Curd, Pure Ghee, Dry Fruits, Makhana, Coriander Powder, Mishri.",
    aiAction: "Boost dairy cooler stock for Butter, Milk, and Curd alongside Vrat fasting packs."
  },
  {
    id: "fest_ganesh_chaturthi_2027",
    name: "Ganesh Chaturthi 2027",
    shortName: "Ganesh Chaturthi",
    startDate: "2027-09-04",
    endDate: "2027-09-14",
    panchangMonth: "September (Bhadrapada Shukla Chaturthi)",
    weather: "Varsha Ritu • 27°C - 33°C • Late Monsoon",
    tag: "Modak & Puja Rush",
    description: "10-day Ganeshotsav celebrations featuring daily Aarti and Modak prasad.",
    retailDemand: "Besan, Suji, Coconut, Jaggery, Pure Ghee, Agarbatti, Camphor.",
    aiAction: "Stock Modak ingredients and Puja essentials on prime endcaps."
  },
  {
    id: "fest_navratri_2027",
    name: "Sharad Navratri 2027",
    shortName: "Sharad Navratri",
    startDate: "2027-09-30",
    endDate: "2027-10-08",
    panchangMonth: "September – October (Ashwin Shukla Pratipada – Navami)",
    weather: "Sharad Ritu (Autumn) • 22°C - 30°C • Pleasant",
    tag: "9-Day Vrat Surge",
    description: "Nine sacred nights of Navratri fasting, Garba, and Durga Puja.",
    retailDemand: "Kuttu Atta, Sabudana, Makhana, Sendha Namak, Pure Ghee, Dry Fruits.",
    aiAction: "Maintain dedicated Vrat zone in Aisle 1 with daily restock checks."
  },
  {
    id: "fest_dussehra_2027",
    name: "Dussehra (Vijayadashami) 2027",
    shortName: "Dussehra",
    startDate: "2027-10-09",
    endDate: "2027-10-09",
    panchangMonth: "October (Ashwin Shukla Dashami)",
    weather: "Sharad Ritu • 21°C - 29°C • Clear Skies",
    tag: "Snacks & Sweets",
    description: "Vijayadashami celebrations with traditional Jalebi, Fafda, and family feasts.",
    retailDemand: "Besan, Cooking Oil, Sugar, Haldiram's Namkeen, Sweet Boxes.",
    aiAction: "Push Snacks & Namkeen endcaps ahead of evening outings."
  },
  {
    id: "fest_diwali_2027",
    name: "Diwali (Deepawali & Lakshmi Puja) 2027",
    shortName: "Diwali",
    startDate: "2027-10-29",
    endDate: "2027-10-29",
    panchangMonth: "October (Kartik Amavasya)",
    weather: "Sharad Ritu • 16°C - 26°C • Crisp Festive Evening",
    tag: "Peak Retail Day",
    description: "Festival of Lights! Peak annual demand for sweets, gift hampers, diyas, and staples.",
    retailDemand: "Kaju Katli, Soan Papdi, Ferrero Rocher, Cadbury Celebrations, Diyas, Mustard Oil, Pure Ghee.",
    aiAction: "Activate all checkout lanes and stage festive gift islands at entrance."
  },
  {
    id: "fest_chhath_2027",
    name: "Chhath Puja 2027",
    shortName: "Chhath Puja",
    startDate: "2027-11-02",
    endDate: "2027-11-05",
    panchangMonth: "November (Kartik Shukla Chaturthi – Saptami)",
    weather: "Sharad / Pre-Winter • 14°C - 25°C • Clear Skies",
    tag: "Ghee, Atta & Jaggery Peak",
    description: "Four-day Sun worship festival featuring Kharna, Sandhya Arghya, and Usha Arghya.",
    retailDemand: "Amul Pure Ghee (1L), Aashirvaad Atta (10kg), Organic Jaggery/Gud, Basmati Rice, Fruits.",
    aiAction: "Place Pure Ghee and 10kg Atta on front pallets for morning rush."
  },
  {
    id: "fest_christmas_2027",
    name: "Christmas 2027",
    shortName: "Christmas",
    startDate: "2027-12-25",
    endDate: "2027-12-25",
    panchangMonth: "December (Pausha Krishna Dwitiya)",
    weather: "Hemant Ritu • 8°C - 19°C • Cool Holiday Air",
    tag: "Bakery & Gifting",
    description: "Christmas and winter break boosting chocolates, cakes, and party snacks.",
    retailDemand: "Ferrero Rocher, Cadbury Celebrations, Bakery Cakes, Namkeen, Beverages.",
    aiAction: "Feature chocolate gift boxes near checkout lanes."
  }
];

function formatRelativeDayLabel(startDiff, endDiff) {
  if (startDiff <= 0 && endDiff >= 0) return "Today";
  if (startDiff === 1) return "Tomorrow";
  if (startDiff > 1 && startDiff <= 7) return `In ${startDiff} Days`;
  if (startDiff > 7) return `In ${startDiff} Days`;
  const daysAgo = Math.abs(endDiff);
  if (daysAgo === 1) return "Yesterday";
  return `${daysAgo}d ago`;
}

const MEGA_FESTIVAL_KEYWORDS = ['diwali', 'dhanteras', 'holi', 'chhath', 'navratri', 'ganesh', 'new year\'s eve'];
const HIGH_FESTIVAL_KEYWORDS = ['vivah', 'sankranti', 'lohri', 'christmas', 'raksha', 'janmashtami', 'dussehra', 'karwa', 'bhai dooj', 'kartik purnima', 'tulsi'];

function inferFestivalTier(festival) {
  const lower = (festival.name || '').toLowerCase();
  if (MEGA_FESTIVAL_KEYWORDS.some((k) => lower.includes(k))) return 'mega';
  if (HIGH_FESTIVAL_KEYWORDS.some((k) => lower.includes(k))) return 'high';
  return 'moderate';
}

function buildStaffingMetrics(countersNeeded, employeesNeeded, reasonLabel) {
  const totalCounters = 4;
  const cashiers = countersNeeded;
  const remaining = Math.max(1, employeesNeeded - cashiers);
  const floorStaff = Math.ceil(remaining * 0.7);
  const supportStaff = Math.max(0, remaining - floorStaff);
  const breakdownParts = [
    `${cashiers} Cashiers`,
    `${floorStaff} Aisle/Floor Staff`,
    ...(supportStaff > 0 ? [`${supportStaff} Bagging & Express Runner${supportStaff > 1 ? 's' : ''}`] : [])
  ];
  return {
    countersNeeded,
    totalCounters,
    employeesNeeded,
    cashiers,
    floorStaff,
    supportStaff,
    breakdownText: breakdownParts.join(' + '),
    reasonLabel
  };
}

export function getFestivalPeakStaffing(festival) {
  const tier = inferFestivalTier(festival);
  const startObj = parseLocalDate(festival.startDate);
  const isWeekend = startObj.getDay() === 0 || startObj.getDay() === 6;

  if (tier === 'mega') {
    return buildStaffingMetrics(4, 10, `${festival.shortName} Peak Rush`);
  }
  if (tier === 'high') {
    return buildStaffingMetrics(4, isWeekend ? 10 : 9, `${festival.shortName} Festive Surge`);
  }
  return buildStaffingMetrics(isWeekend ? 4 : 3, isWeekend ? 8 : 7, `${festival.shortName} Occasion Demand`);
}

export function getTodayOperationalStaffing(today, primaryFestival) {
  const isWeekend = today.getDay() === 0 || today.getDay() === 6;
  const tier = inferFestivalTier(primaryFestival);
  const startDiff = primaryFestival.startDiff;
  const isToday = primaryFestival.status === 'today';

  if (isToday) {
    return getFestivalPeakStaffing(primaryFestival);
  }
  if (startDiff === 1) {
    // Festival eve
    if (tier === 'mega') return buildStaffingMetrics(4, 9, `${primaryFestival.shortName} Eve Rush`);
    if (tier === 'high') return buildStaffingMetrics(4, 8, `${primaryFestival.shortName} Eve Prep`);
    return buildStaffingMetrics(isWeekend ? 4 : 3, isWeekend ? 8 : 7, `${primaryFestival.shortName} Eve Prep`);
  }
  if (startDiff <= 5) {
    if (tier === 'mega') return buildStaffingMetrics(4, 8, `Pre-${primaryFestival.shortName} Prep (${startDiff}d out)`);
    if (tier === 'high') return buildStaffingMetrics(isWeekend ? 4 : 3, isWeekend ? 8 : 7, `Pre-${primaryFestival.shortName} Prep (${startDiff}d out)`);
    return buildStaffingMetrics(3, isWeekend ? 7 : 6, `Pre-${primaryFestival.shortName} Prep (${startDiff}d out)`);
  }
  return buildStaffingMetrics(isWeekend ? 3 : 2, isWeekend ? 6 : 5, isWeekend ? 'Weekend Baseline Traffic' : 'Standard Weekday Baseline');
}

function formatDateRangeDisplay(startStr, endStr) {
  const start = parseLocalDate(startStr);
  const end = parseLocalDate(endStr);
  if (startStr === endStr) {
    return `${startStr} (${start.toLocaleDateString('en-IN', { weekday: 'long' })})`;
  }
  const days = Math.round((end - start) / 86400000) + 1;
  return `${startStr} to ${endStr} (${days} days)`;
}

export function getRealtimeCalendarSnapshot(now = new Date()) {
  const today = startOfLocalDay(now);
  const ritu = getActiveRitu(today);
  const panchang = getPanchangInfo(today);

  const enriched = RAW_FESTIVALS.map((f) => {
    const startObj = parseLocalDate(f.startDate);
    const endObj = parseLocalDate(f.endDate);
    const startDiff = diffCalendarDays(startObj, today);
    const endDiff = diffCalendarDays(endObj, today);

    let status = "past";
    if (startDiff <= 0 && endDiff >= 0) {
      status = "today";
    } else if (startDiff > 0 && startDiff <= 7) {
      status = "upcoming_urgent";
    } else if (startDiff > 7) {
      status = "upcoming";
    }

    return {
      ...f,
      startObj,
      endObj,
      startDiff,
      endDiff,
      status,
      relativeLabel: formatRelativeDayLabel(startDiff, endDiff),
      shortDateLabel: formatShortMonthDay(startObj),
      dateRangeLabel: formatDateRangeDisplay(f.startDate, f.endDate),
      monthName: startObj.toLocaleDateString('en-IN', { month: 'long' }),
      yearNum: startObj.getFullYear(),
      operationalPlan: getFestivalPeakStaffing(f)
    };
  });

  const todayFestivals = enriched.filter((f) => f.status === "today");
  const upcomingFestivals = enriched
    .filter((f) => f.startDiff > 0)
    .sort((a, b) => a.startObj - b.startObj);
  const pastFestivals = enriched
    .filter((f) => f.status === "past")
    .sort((a, b) => b.endObj - a.endObj);

  // Relevant timeline: upcoming (next ~90 days or at least 6) + today + recent past (last ~90 days)
  const timelineFestivals = [
    ...todayFestivals,
    ...upcomingFestivals.filter((f) => f.startDiff <= 120),
    ...pastFestivals.filter((f) => Math.abs(f.endDiff) <= 100)
  ];

  // Fallback if date is outside 2026-2027 window
  const activeTimeline = timelineFestivals.length > 0 ? timelineFestivals : enriched;

  const primaryToday = todayFestivals[0] || null;
  const nextFestival = upcomingFestivals[0] || enriched[0];
  const secondFestival = upcomingFestivals[1] || upcomingFestivals[0] || enriched[1];
  const primaryActive = primaryToday || nextFestival;
  const todayOperations = getTodayOperationalStaffing(today, primaryActive);

  const actionPlanCards = [];
  if (primaryToday) {
    actionPlanCards.push(primaryToday);
  }
  if (nextFestival && actionPlanCards.length < 2) {
    actionPlanCards.push(nextFestival);
  }
  if (secondFestival && actionPlanCards.length < 2 && secondFestival.id !== nextFestival?.id) {
    actionPlanCards.push(secondFestival);
  }

  return {
    now,
    today,
    todayIso: toLocalDateKey(today),
    formattedDate: formatLongDate(today),
    panchang,
    ritu,
    todayFestival: primaryToday,
    nextFestival,
    secondFestival,
    todayOperations,
    actionPlanCards,
    upcomingFestivals,
    pastFestivals,
    timelineFestivals: activeTimeline,
    allFestivals: enriched
  };
}
