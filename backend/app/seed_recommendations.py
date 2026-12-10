from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional
from .calendar_context import get_realtime_calendar_context


def get_fallback_recommendations(now: Optional[datetime] = None) -> List[Dict[str, Any]]:
    now_dt = now or datetime.now()
    cal = get_realtime_calendar_context(now_dt)
    primary = cal["primary_festival"]
    target_disp = cal["target_festival_display"]
    today_staff = cal["today_staffing"]
    peak_staff = cal["peak_staffing"]
    today_full = cal["formatted_date"]
    expiry_date = (now_dt + timedelta(days=5)).strftime("%d %b %Y")

    demand_parts = [x.strip() for x in primary["demand_items"].split(",") if x.strip()]
    top_pair = " & ".join(demand_parts[:2]) if len(demand_parts) >= 2 else primary["demand_items"]

    today_counters_lbl = f"{today_staff['counters_needed']} of {today_staff['total_counters']} Counters"
    peak_counters_lbl = f"{peak_staff['counters_needed']} of {peak_staff['total_counters']} Counters"
    occasion_note = (
        f"On {today_full}, due to {today_staff['reason']}, {today_staff['counters_needed']} counters and "
        f"{today_staff['employees_needed']} employees are needed; scaling to {peak_staff['counters_needed']} counters "
        f"and {peak_staff['employees_needed']} employees for {primary['short_name']} ({primary['dates']})."
    )

    return [
        {
            "id": "rec_restock_ghee_atta",
            "category": "inventory_restock",
            "categoryLabel": "Stock Restock & Sourcing",
            "title": f"Urgent Restock ({primary['short_name']}): {top_pair}",
            "urgency": "critical",
            "urgencyLabel": "Critical Priority",
            "status": "pending",
            "timestamp": "Just now",
            "summary": f"Stockout projected in 5.2 hours on Shelf A-1 & A-2 ahead of {target_disp}. Order +60 priority units & +40 staple packs immediately.",
            "details": {
                "targetFestival": target_disp,
                "seasonWeather": f"{cal['current_season']} • {cal['temp_range']}",
                "cameraSource": "Camera 2 — Aisle 1 (Groceries & Staples)",
                "countersNeeded": f"{peak_counters_lbl} (Today: {today_counters_lbl})",
                "employeesNeeded": f"{peak_staff['employees_needed']} Employees ({peak_staff['breakdown']})",
                "occasionSummary": occasion_note,
                "currentStock": f"4 units on Shelf A-1, 6 units on Shelf A-2 ({top_pair})",
                "burnRate": "1.8 units / 15 mins (Accelerating)",
                "timeToEmpty": "5.2 Hours (Stockout before 8:00 PM tonight)",
                "evidence": f"Camera 2 detected a 420% surge in customer reaches for Shelf A-1 and A-2. Historical data proves pre-festival velocity for {primary['demand_items']} peaks by 240% ahead of {primary['short_name']}.",
                "reasonJustification": f"Upcoming {primary['name']} ({primary['dates']}) drives strong household demand for {primary['demand_items']}.",
                "recommendedAction": f"1. Issue urgent Purchase Order for +60 units and +40 bulk packs of {top_pair}.\n2. Transfer 20 units from backroom storage to front eye-level shelves.",
                "financialBreakdown": {
                    "costPricePerUnit": "Ghee: ₹560 | Atta: ₹360",
                    "mrpPerUnit": "Ghee: ₹650 | Atta: ₹420",
                    "discountProvided": "N/A (Full MRP Demand)",
                    "discountedSellingPrice": "₹650 & ₹420",
                    "profitPerUnit": "+₹90 & +₹60 margin",
                    "totalBatchProfit": "+₹7,800 Net Profit Margin (16.25%)",
                    "riskOfInaction": "Loss of ₹55,800 in captured retail sales and customer churn."
                }
            }
        },
        {
            "id": "rec_discount_kaju_katli",
            "category": "clearance_discount",
            "categoryLabel": "Clearance & Dynamic Discounting",
            "title": "Dynamic Clearance: 20% Discount on Haldiram's Kaju Katli (500g)",
            "urgency": "high",
            "urgencyLabel": "High Margin Protection",
            "status": "pending",
            "timestamp": "Just now",
            "summary": f"18 perishable sweet boxes expire on {expiry_date} (5 days left). 20% discount yields +₹44 profit/box, preventing ₹6,120 dead stock write-off.",
            "details": {
                "targetFestival": f"Pre-{primary['short_name']} Shelf Clearance",
                "seasonWeather": f"{cal['current_season']} • {cal['temp_range']}",
                "cameraSource": "Camera 2 — Front Display Tier 1 (Shelf B-2)",
                "countersNeeded": today_counters_lbl,
                "employeesNeeded": f"{today_staff['employees_needed']} Employees",
                "currentStock": "18 boxes remaining on shelf",
                "shelfLife": f"Expiry on {expiry_date} (5 days remaining)",
                "evidence": "Customer dwell tracker indicates 14 shoppers stopped at Shelf B-2, inspected the box, but put it back.",
                "reasonJustification": "Perishable cashew sweet with strict shelf life. If not liquidated before expiry, entire batch becomes dead inventory waste.",
                "recommendedAction": "1. Update electronic shelf tag to reflect 20% Discount (₹384 vs ₹480 MRP).\n2. Position at checkout impulse queue.",
                "financialBreakdown": {
                    "costPricePerUnit": "₹340.00 (Actual Cost / CP)",
                    "mrpPerUnit": "₹480.00 (Maximum Retail Price / MRP)",
                    "discountProvided": "20% OFF (₹96.00 discount per box)",
                    "discountedSellingPrice": "₹384.00 per box",
                    "profitPerUnit": "+₹44.00 Profit per box (12.9% margin)",
                    "totalBatchProfit": "+₹792.00 Total Net Profit on 18 boxes",
                    "riskOfInaction": "100% loss of Cost Price on unsold boxes = ₹6,120.00 Dead Inventory Write-off!"
                }
            }
        },
        {
            "id": "rec_counter_express",
            "category": "counter_queue",
            "categoryLabel": "Counter & Queue Optimization",
            "title": f"Operate {today_staff['counters_needed']} of {today_staff['total_counters']} Counters Today (Peak {peak_staff['counters_needed']} Counters for {primary['short_name']})",
            "urgency": "high",
            "urgencyLabel": "Queue Bottleneck Mitigation",
            "status": "pending",
            "timestamp": "Just now",
            "summary": f"On {today_full} ({today_staff['reason']}), {today_staff['counters_needed']} counters & {today_staff['employees_needed']} employees are needed; scaling to {peak_staff['counters_needed']} counters & {peak_staff['employees_needed']} employees on {primary['dates']} for {primary['short_name']}.",
            "details": {
                "targetFestival": f"{primary['short_name']} Rush Management ({primary['dates']})",
                "seasonWeather": f"{cal['current_season']} Evening Peak",
                "cameraSource": "Camera 3 — Checkout Lanes",
                "countersNeeded": f"{today_counters_lbl} today • {peak_counters_lbl} on {primary['dates']}",
                "employeesNeeded": f"{today_staff['employees_needed']} Employees today ({today_staff['breakdown']})",
                "occasionSummary": occasion_note,
                "currentStock": f"{today_staff['counters_needed']} of {today_staff['total_counters']} counters needed active",
                "burnRate": "N/A",
                "timeToEmpty": "Immediate Rush (4:30 PM - 8:30 PM)",
                "evidence": "Checkout camera footage shows 68% of shoppers have 1-4 items and pay via PhonePe/GooglePay UPI.",
                "reasonJustification": "Separating quick UPI transactions prevents standard trolley checkouts from causing queue spills.",
                "recommendedAction": f"1. Operate {today_staff['counters_needed']} counters today with {today_staff['cashiers']} cashiers.\n2. Activate all {peak_staff['counters_needed']} counters and {peak_staff['employees_needed']} employees on {primary['dates']} for {primary['short_name']}.",
                "financialBreakdown": {
                    "costPricePerUnit": "₹150/hr cashier wage cost",
                    "mrpPerUnit": "N/A",
                    "discountProvided": "N/A",
                    "discountedSellingPrice": "N/A",
                    "profitPerUnit": "Estimated +22 additional transactions processed/hr",
                    "totalBatchProfit": "+₹14,000 incremental checkout turnover captured",
                    "riskOfInaction": "Cart abandonment estimated at 8-12% during peak queue frustration."
                }
            }
        },
        {
            "id": "rec_staffing_occasion",
            "category": "staffing_manpower",
            "categoryLabel": "Staffing & Manpower Allocation",
            "title": f"Staff Roster ({primary['dates']}): Deploy {peak_staff['employees_needed']} Employees & {peak_staff['counters_needed']} Counters for {primary['short_name']}",
            "urgency": "high",
            "urgencyLabel": "Staff Roster Scaling",
            "status": "pending",
            "timestamp": "Just now",
            "summary": occasion_note,
            "details": {
                "targetFestival": target_disp,
                "seasonWeather": f"{cal['current_season']} • {cal['temp_range']}",
                "cameraSource": "Camera 1 (Entrance) & Camera 2 (Aisles)",
                "countersNeeded": f"{peak_counters_lbl} on {primary['dates']} ({today_counters_lbl} today)",
                "employeesNeeded": f"{peak_staff['employees_needed']} Employees ({peak_staff['breakdown']})",
                "occasionSummary": occasion_note,
                "evidence": "Camera 1 footfall trends during festive cycles show evening clustering requiring higher floor and checkout coverage.",
                "reasonJustification": f"Due to {primary['name']} ({primary['dates']}), higher basket volume for {primary['demand_items']} requires {peak_staff['employees_needed']} employees across {peak_staff['counters_needed']} counters.",
                "recommendedAction": f"Schedule {peak_staff['employees_needed']} employees ({peak_staff['breakdown']}) across {peak_staff['counters_needed']} counters for {primary['dates']}.",
                "financialBreakdown": {
                    "totalStaffCost": f"₹{peak_staff['employees_needed'] * 600:,} shift allocation",
                    "projectedRevenueProtection": "₹24,500 (Prevented walk-outs & smoother throughput)",
                    "roi": "13.6x Return on Investment"
                }
            }
        }
    ]


FALLBACK_AI_RECOMMENDATIONS = get_fallback_recommendations()
