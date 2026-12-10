// Dynamic AI Business Recommendations for RetailEye Store Administrator
// Synthesized from Camera Time-Series, Real-Time Indian Festival Calendar, and Seasonal Weather Dynamics

import { addDays, formatShortMonthDay, getRealtimeCalendarSnapshot } from '../services/indianCalendarEngine.js';

function getNextWeekendDay(now) {
  const day = now.getDay(); // 0 = Sun, 6 = Sat
  const daysUntilSunday = day === 0 ? 7 : 7 - day;
  const target = addDays(now, daysUntilSunday);
  return {
    date: target,
    weekday: target.toLocaleDateString('en-IN', { weekday: 'long' }),
    shortDate: formatShortMonthDay(target)
  };
}

function getFestivalRestockProfile(festival) {
  const demandText = festival.retailDemand || '';
  const items = demandText.split(',').map((s) => s.trim()).filter(Boolean);
  const topTwo = items.slice(0, 2);
  const topLabel = topTwo.length === 2 ? `${topTwo[0]} & ${topTwo[1]}` : (topTwo[0] || 'Amul Pure Ghee (1L) & Aashirvaad Atta (10kg)');

  return {
    topLabel,
    keyItemsSummary: items.slice(0, 4).join(', ') || demandText
  };
}

export function buildDynamicAiRecommendations(now = new Date()) {
  const calendar = getRealtimeCalendarSnapshot(now);
  const primary = calendar.todayFestival || calendar.nextFestival;
  const secondary = calendar.todayFestival ? calendar.nextFestival : calendar.secondFestival;
  const ritu = calendar.ritu;
  const restock = getFestivalRestockProfile(primary);

  const expiryDate = addDays(now, 5);
  const expiryLabel = expiryDate.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
  const expiryShort = formatShortMonthDay(expiryDate);
  const nextWeekend = getNextWeekendDay(now);
  const primaryWindow = `${primary.shortName} (${primary.relativeLabel}, ${primary.shortDateLabel})`;
  const secondaryWindow = secondary
    ? `${secondary.shortName} (${secondary.shortDateLabel})`
    : primaryWindow;

  const todayOps = calendar.todayOperations;
  const peakOps = primary.operationalPlan;
  const todayCountersLabel = `${todayOps.countersNeeded} of ${todayOps.totalCounters} Counters`;
  const peakCountersLabel = `${peakOps.countersNeeded} of ${peakOps.totalCounters} Counters`;
  const peakEmployeesLabel = `${peakOps.employeesNeeded} Employees (${peakOps.breakdownText})`;
  const peakDayFull = primary.startObj.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });

  return [
    {
      id: "rec_restock_ghee_atta",
      category: "inventory_restock",
      categoryLabel: "Stock Restock & Sourcing",
      title: `Urgent Restock (${primary.shortName}): ${restock.topLabel}`,
      urgency: "critical",
      urgencyLabel: "Critical Priority",
      status: "pending",
      timestamp: "Just now",
      summary: `Stockout projected in 5.2 hours on Shelf A-1 & A-2 ahead of ${primaryWindow}. Order +60 priority units & +40 staple packs immediately.`,
      details: {
        targetFestival: primaryWindow,
        seasonWeather: `${ritu.name} • ${ritu.tempRange}`,
        cameraSource: "Camera 2 — Aisle 1 (Groceries & Festive Staples)",
        countersNeeded: `${peakCountersLabel} (Today: ${todayCountersLabel})`,
        employeesNeeded: `${peakEmployeesLabel} (Today: ${todayOps.employeesNeeded} Employees)`,
        occasionSummary: `On ${peakDayFull}, due to ${primary.name}, ${peakOps.countersNeeded} counters and ${peakOps.employeesNeeded} employees are needed (Today ${calendar.formattedDate}: ${todayOps.countersNeeded} counters & ${todayOps.employeesNeeded} employees).`,
        currentStock: `4 units on Shelf A-1, 6 units on Shelf A-2 (${restock.topLabel})`,
        burnRate: "1.8 units / 15 mins (Accelerating)",
        timeToEmpty: "5.2 Hours (Stockout before 8:00 PM tonight)",
        evidence: `Camera 2 detected a 420% surge in hand reaches for Shelf A-1 and A-2 over the last 90 minutes. Historical data proves pre-festival pickup velocity for ${restock.keyItemsSummary} peaks by 240% ahead of ${primary.shortName}.`,
        reasonJustification: `${primary.name} (${primary.shortDateLabel}) drives strong family buying for ${restock.keyItemsSummary}. ${primary.aiAction}`,
        recommendedAction: `1. Issue urgent Purchase Order for +60 units and +40 bulk packs of ${restock.topLabel} from Lucknow Central Depot.\n2. Immediately transfer 20 units from secondary backroom storage to front eye-level shelves.\n3. ${primary.aiAction}`,
        financialBreakdown: {
          costPricePerUnit: "Priority SKU: ₹560 | Staple Pack: ₹360",
          mrpPerUnit: "Priority SKU: ₹650 | Staple Pack: ₹420",
          orderCost: "₹48,000 (60 × ₹560 + 40 × ₹360)",
          projectedRevenue: "₹55,800 (60 × ₹650 + 40 × ₹420)",
          projectedProfit: "+₹7,800 Net Profit Margin (16.25%)",
          riskOfInaction: "Loss of ₹55,800 in captured retail sales and customer churn to local competitors."
        }
      }
    },
    {
      id: "rec_discount_kaju_katli",
      category: "clearance_discount",
      categoryLabel: "Clearance & Dynamic Discounting",
      title: "Dynamic Clearance: 20% Discount on Haldiram's Kaju Katli (500g)",
      urgency: "high",
      urgencyLabel: "High Margin Protection",
      status: "pending",
      timestamp: "25 mins ago",
      summary: `18 perishable sweet boxes expire on ${expiryShort} (5 days left). 20% discount yields +₹44 profit/box, preventing a dead stock loss of ₹6,120.`,
      details: {
        targetFestival: `Pre-${primary.shortName} Shelf Rotation`,
        seasonWeather: `${ritu.name} • ${ritu.tempRange}`,
        cameraSource: "Camera 2 — Front Display Tier 1 (Shelf B-2)",
        countersNeeded: todayCountersLabel,
        employeesNeeded: `${todayOps.employeesNeeded} Employees`,
        currentStock: "18 boxes remaining on shelf",
        shelfLife: `15 days maximum (Expiry: ${expiryLabel} — 5 days remaining)`,
        evidence: "Camera 2 customer dwell tracker indicates 14 shoppers stopped at Shelf B-2, inspected the box, but put it back as sales velocity slowed to 1.1 boxes/day.",
        reasonJustification: `Haldiram's Kaju Katli is a perishable milk and cashew sweet with a strict shelf life. If not liquidated before ${expiryShort}, the entire batch must be discarded as waste. A 20% discount drops the price below ₹400 (to ₹384), converting hesitant shoppers into buyers.`,
        recommendedAction: "1. Update electronic shelf tag on Shelf B-2 to reflect 20% Discount (₹384 vs ₹480 MRP).\n2. Attach 'Fresh Festive Clearance: 20% Off' badge.\n3. Position at checkout impulse queue for rapid clearance.",
        financialBreakdown: {
          costPricePerUnit: "₹340.00 (Actual Cost / CP)",
          mrpPerUnit: "₹480.00 (Maximum Retail Price / MRP)",
          discountProvided: "20% OFF (₹96.00 discount per box)",
          discountedSellingPrice: "₹384.00 per box",
          profitPerUnit: "+₹44.00 Profit per box (₹384 SP - ₹340 CP = 12.9% net margin)",
          totalBatchProfit: "+₹792.00 Total Net Profit realized on 18 boxes",
          riskOfInaction: "100% loss of Cost Price on unsold boxes = ₹6,120.00 Dead Inventory Write-off!"
        }
      }
    },
    {
      id: "rec_discount_soan_papdi",
      category: "clearance_discount",
      categoryLabel: "Clearance & Dynamic Discounting",
      title: "Liquidate Surplus: 15% Discount on Bikaji Soan Papdi (500g)",
      urgency: "moderate",
      urgencyLabel: "Capital Liquidation",
      status: "pending",
      timestamp: "1 hour ago",
      summary: `26 surplus sweet boxes tying up ₹2,912 in working capital. 15% discount yields +₹24 profit/box and frees shelf space for ${secondary?.shortName || primary.shortName}.`,
      details: {
        targetFestival: `Shelf Reset for ${secondaryWindow}`,
        seasonWeather: `${ritu.name} • ${ritu.tempRange}`,
        cameraSource: "Camera 2 — Shelf B-3",
        countersNeeded: todayCountersLabel,
        employeesNeeded: `${todayOps.employeesNeeded} Employees`,
        currentStock: "26 boxes remaining",
        shelfLife: "6 months (Long shelf life, but occupying prime space)",
        evidence: `Aisle 2 camera heatmaps show shoppers migrating toward ${ritu.retailShift.toLowerCase()} and ${primary.shortName} essentials.`,
        reasonJustification: `While Soan Papdi does not spoil quickly, 26 boxes are occupying 1.5 meters of prime eye-level shelf space. Clearing this stock now unlocks capital to stock fast-moving items ahead of ${secondaryWindow}.`,
        recommendedAction: "Apply 15% promotional discount to clear all 26 units within 48 hours.",
        financialBreakdown: {
          costPricePerUnit: "₹112.00 (Actual Cost / CP)",
          mrpPerUnit: "₹160.00 (Maximum Retail Price / MRP)",
          discountProvided: "15% OFF (₹24.00 discount per box)",
          discountedSellingPrice: "₹136.00 per box",
          profitPerUnit: "+₹24.00 Profit per box (21.4% net margin)",
          totalBatchProfit: "+₹624.00 Total Net Profit realized on 26 boxes",
          workingCapitalUnlocked: "₹3,536.00 Cash Flow liquid for upcoming seasonal purchasing."
        }
      }
    },
    {
      id: "rec_counter_express",
      category: "counter_queue",
      categoryLabel: "Counter & Queue Optimization",
      title: `Operate ${todayOps.countersNeeded} of ${todayOps.totalCounters} Counters Today (Peak ${peakOps.countersNeeded} Counters for ${primary.shortName})`,
      urgency: "high",
      urgencyLabel: "Customer Flow Optimization",
      status: "pending",
      timestamp: "45 mins ago",
      summary: `On ${calendar.formattedDate} (${todayOps.reasonLabel}), ${todayOps.countersNeeded} counters & ${todayOps.employeesNeeded} employees are needed — scaling to ${peakOps.countersNeeded} counters & ${peakOps.employeesNeeded} employees on ${peakDayFull} for ${primary.shortName}.`,
      details: {
        targetFestival: `${primary.shortName} Evening Shopping Peak`,
        seasonWeather: `${ritu.name} • Footfall peak 5 PM - 8 PM`,
        cameraSource: "Camera 3 — Checkout Lanes 1 to 4",
        countersNeeded: `${todayCountersLabel} today • ${peakCountersLabel} on ${primary.shortDateLabel}`,
        employeesNeeded: `${todayOps.cashiers} Cashiers + ${todayOps.floorStaff + todayOps.supportStaff} Floor/Bagging Staff (${todayOps.employeesNeeded} total today)`,
        occasionSummary: `On ${calendar.formattedDate}, due to ${todayOps.reasonLabel}, ${todayOps.countersNeeded} counters and ${todayOps.employeesNeeded} employees are needed. On ${peakDayFull} (${primary.shortName}), activate ${peakOps.countersNeeded} counters and ${peakOps.employeesNeeded} employees.`,
        currentQueue: "Counter 2 has 5 customers with avg wait time of 5.8 mins",
        bottleneckCause: "Large family baskets taking 160s per billing.",
        evidence: "Camera 3 tracking analytics show queue threshold (>4 persons) breached 6 times today between 1:00 PM - 3:00 PM. Standby Counter 4 is ready for peak activation.",
        reasonJustification: `During ${ritu.name} ahead of ${primary.shortName}, shoppers concentrate market trips between 4:30 PM and 8:30 PM. Keeping ${todayOps.countersNeeded} counters staffed today and all ${peakOps.countersNeeded} counters open on ${primary.shortDateLabel} prevents cart abandonment.`,
        recommendedAction: `1. Keep ${todayOps.countersNeeded} of ${todayOps.totalCounters} counters active today (${calendar.formattedDate}) with ${todayOps.cashiers} dedicated cashiers.\n2. On ${peakDayFull} (${primary.shortName}), open all ${peakOps.countersNeeded} counters including Express/UPI Counter 4 from 4:30 PM to 8:30 PM.`,
        financialBreakdown: {
          staffingCost: "₹300 (4 hours cashier shift)",
          projectedWaitReduction: "Average wait drops from 5.8 mins to 2.1 mins (-63%)",
          throughputGain: "+18 customers billed per hour",
          projectedSalesRetained: "+₹14,500 in prevented checkout drop-offs."
        }
      }
    },
    {
      id: "rec_staffing_sunday",
      category: "staffing_manpower",
      categoryLabel: "Staffing & Manpower Allocation",
      title: `Staff Roster (${primary.shortDateLabel}): Deploy ${peakOps.employeesNeeded} Employees & ${peakOps.countersNeeded} Counters for ${primary.shortName}`,
      urgency: "high",
      urgencyLabel: "Staff Roster Scaling",
      status: "pending",
      timestamp: "1.5 hours ago",
      summary: `On ${peakDayFull}, due to ${primary.shortName}, ${peakOps.employeesNeeded} employees (${peakOps.breakdownText}) and ${peakOps.countersNeeded} active counters are needed. Today (${calendar.formattedDate}) requires ${todayOps.employeesNeeded} employees & ${todayOps.countersNeeded} counters.`,
      details: {
        targetFestival: `${primary.shortName} (${primary.shortDateLabel}) & Weekend (${nextWeekend.shortDate})`,
        seasonWeather: `${ritu.name} • ${ritu.tempRange}`,
        cameraSource: "Camera 1 (Entrance) & Camera 2 (Aisles)",
        countersNeeded: `${peakCountersLabel} on ${primary.shortDateLabel} (${todayCountersLabel} today)`,
        employeesNeeded: `${peakEmployeesLabel} on ${primary.shortDateLabel}`,
        occasionSummary: `On ${peakDayFull}, due to ${primary.name}, ${peakOps.employeesNeeded} employees and ${peakOps.countersNeeded} counters are needed (Today ${calendar.formattedDate}: ${todayOps.employeesNeeded} employees & ${todayOps.countersNeeded} counters).`,
        projectedFootfall: "2,680 Shoppers (Normal Sunday: 1,810 shoppers)",
        currentStaffRoster: `${todayOps.employeesNeeded} Staff Members needed today (${peakOps.employeesNeeded} on ${primary.shortDateLabel})`,
        evidence: "Camera 1 footfall trends from previous festival cycles showed peak clustering between 2:00 PM - 7:00 PM where understaffing degraded service ratio to 1:110.",
        reasonJustification: `Bulky festival and staple items for ${primary.shortName} (${restock.keyItemsSummary}) require continuous shelf replenishment and cashier bagging assistance. Staffing ${peakOps.employeesNeeded} employees across ${peakOps.countersNeeded} counters prevents aisle congestion and checkout queues.`,
        recommendedAction: `Roster ${peakOps.employeesNeeded} employees across ${peakOps.countersNeeded} counters for ${peakDayFull} (${primary.shortName}):\n- ${peakOps.cashiers} Cashiers across Counters 1–${peakOps.countersNeeded}\n- ${peakOps.floorStaff} Aisle/Floor Assistants (Groceries, Festive & Puja Aisles)\n- ${Math.max(1, peakOps.supportStaff)} Checkout Bagging & Express Line Support\n(Also keep ${todayOps.employeesNeeded} employees & ${todayOps.countersNeeded} counters active today, ${calendar.formattedDate}.)`,
        financialBreakdown: {
          totalStaffCost: "₹1,800 (3 staff × 8 hours × ₹75/hr)",
          projectedRevenueProtection: "₹24,500 (Prevented walk-outs & smoother throughput)",
          roi: "13.6x Return on Investment"
        }
      }
    },
    {
      id: "rec_layout_island_foyer",
      category: "layout_density",
      categoryLabel: "Shelf Density & Store Layout",
      title: `Alleviate Aisle 1 Congestion: Setup Foyer Island Display for ${primary.shortName}`,
      urgency: "moderate",
      urgencyLabel: "Store Layout Rebalancing",
      status: "pending",
      timestamp: "2 hours ago",
      summary: `Camera 2 detected critical density (34 people/15m²) at Shelf A-1 & A-2. Relocate top ${primary.shortName} items (${restock.topLabel}) to Entrance Foyer island.`,
      details: {
        targetFestival: `${primary.shortName} Rush Flow Management`,
        seasonWeather: `${ritu.name} • ${ritu.tempRange}`,
        cameraSource: "Camera 2 — Aisle 1 Corridor",
        countersNeeded: todayCountersLabel,
        employeesNeeded: `${todayOps.employeesNeeded} Employees`,
        densityLevel: "Congested (34 people / 15m² corridor)",
        bottleneckProblem: "Shelf A-1 and Shelf A-2 are directly adjacent in a 3-meter corridor, creating a severe bottleneck.",
        evidence: "Camera 2 heatmap tracking shows average dwell time inflated to 22.4 minutes, with 38% of shoppers unable to access Shelf A-3 (Basmati Rice) due to stationary crowds.",
        reasonJustification: "Separating high-velocity festival items across distinct physical zones disperses customer clusters, improves overall store navigation, and encourages cross-store shopping.",
        recommendedAction: `Erect a 4-tier mobile festive island display in the Entrance Foyer (Camera 1 Zone) stocked with ${restock.keyItemsSummary}.`,
        financialBreakdown: {
          setupTimeCost: "30 minutes store preparation (₹0 capital cost)",
          aisleCongestionReduction: "-42% decrease in Aisle 1 bottleneck",
          crossShoppingLift: "+18% projected lift in Basmati Rice & Dal sales due to restored aisle access."
        }
      }
    },
    {
      id: "rec_seasonal_winter_reset",
      category: "seasonal_shift",
      categoryLabel: "Seasonal Weather & Wellness Shift",
      title: `Seasonal Shift (${ritu.name}): Optimize Aisle 2 Front Shelf for ${ritu.retailShift}`,
      urgency: "moderate",
      urgencyLabel: "Seasonal Merchandising",
      status: "pending",
      timestamp: "3 hours ago",
      summary: `Current ${ritu.name} (${ritu.tempRange}) shifts shopper demand (+130%) toward ${ritu.retailShift}. Reallocate Aisle 2 front shelf today.`,
      details: {
        targetFestival: `${ritu.name} Climate Shift`,
        seasonWeather: ritu.weather,
        cameraSource: "Camera 2 — Shelf Tier 1 (Beverages & Wellness Section)",
        countersNeeded: todayCountersLabel,
        employeesNeeded: `${todayOps.employeesNeeded} Employees`,
        currentSalesVelocity: "Off-season drink dwell dropped by 64% in last 14 days",
        evidence: `Customer shelf interactions and inquiries for ${ritu.retailShift} rose by 130% over the last week under ${ritu.name} conditions.`,
        reasonJustification: `Holding high inventory of off-season items during ${ritu.name} wastes prime customer eye-level display space. Aligning front shelves to ${ritu.retailShift} matches current consumer intent.`,
        recommendedAction: `Reallocate Aisle 2 Front Shelf for ${ritu.name}:\n- Highlight ${ritu.retailShift}\n- Feature Pure Honey, Tea/Coffee, Chyawanprash, and Festive Dry Fruits at eye level.`,
        financialBreakdown: {
          deadStockPrevention: "Prevents ₹18,000 tied up in slow-moving off-season inventory",
          projectedWinterSales: "+₹32,000 in high-margin (22%) seasonal wellness and beverage revenue."
        }
      }
    }
  ];
}

export const INITIAL_AI_RECOMMENDATIONS = buildDynamicAiRecommendations();
