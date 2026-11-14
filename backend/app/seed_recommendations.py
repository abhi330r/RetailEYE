FALLBACK_AI_RECOMMENDATIONS = [
  {
    "id": "rec_restock_ghee_atta",
    "category": "inventory_restock",
    "categoryLabel": "Stock Restock & Sourcing",
    "title": "Urgent Restock: Amul Pure Ghee (1L) & Aashirvaad Atta (10kg)",
    "urgency": "critical",
    "urgencyLabel": "Critical Priority",
    "status": "pending",
    "timestamp": "Just now",
    "summary": "Stockout projected in 5.2 hours on Shelf A-1 & A-2 due to Chhath Puja rush. Order +60 Ghee and +40 Atta immediately.",
    "details": {
      "targetFestival": "Chhath Puja: Sandhya Arghya (Nov 15)",
      "seasonWeather": "Pre-Winter (Hemant Ritu) • 14°C - 24°C",
      "cameraSource": "Camera 2 — Aisle 1 (Groceries & Staples)",
      "currentStock": "4 units Ghee (Shelf A-1), 6 bags Atta (Shelf A-2)",
      "burnRate": "1.8 units / 15 mins (Accelerating)",
      "timeToEmpty": "5.2 Hours (Stockout before 8:00 PM tonight)",
      "evidence": "Camera 2 detected a 420% surge in customer reaches for Shelf A-1 and A-2. Historical data proves festival eve grocery velocity peaks by 240%.",
      "reasonJustification": "Chhath Puja sunset offering requires traditional Thekua prasad in pure cow ghee and whole wheat flour.",
      "recommendedAction": "1. Issue urgent Purchase Order for +60 units of Amul Pure Ghee and +40 bags of Atta.\n2. Transfer 20 units from backroom storage to front eye-level shelves.",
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
    "summary": "18 post-Diwali perishable sweet boxes expire in 5 days. 20% discount yields +₹44 profit/box, preventing ₹6,120 dead stock write-off.",
    "details": {
      "targetFestival": "Post-Diwali Surplus Clearance",
      "seasonWeather": "Pre-Winter • 15°C - 24°C",
      "cameraSource": "Camera 2 — Front Display Tier 1 (Shelf B-2)",
      "currentStock": "18 boxes remaining on shelf",
      "shelfLife": "Expiry in 5 days",
      "evidence": "Customer dwell tracker indicates 14 shoppers stopped at Shelf B-2, inspected the box, but put it back.",
      "reasonJustification": "Perishable cashew sweet with strict shelf life. If not liquidated before expiry, entire batch is waste.",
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
    "title": "Open Counter 4 (Express & UPI) for Evening Festive Rush",
    "urgency": "high",
    "urgencyLabel": "Queue Bottleneck Mitigation",
    "status": "pending",
    "timestamp": "Just now",
    "summary": "Counter 2 queue exceeds 5 persons (wait time 4.0 min). Opening Counter 4 will cut wait time by 52%.",
    "details": {
      "targetFestival": "Festive Rush Management",
      "seasonWeather": "Evening Temperature Dip",
      "cameraSource": "Camera 3 — Checkout Lanes",
      "currentStock": "4 of 4 counters active",
      "burnRate": "N/A",
      "timeToEmpty": "Immediate Rush (4:30 PM - 8:30 PM)",
      "evidence": "Checkout camera footage shows 68% of shoppers have 1-4 items and pay via PhonePe/GooglePay UPI.",
      "reasonJustification": "Separating quick UPI transactions prevents standard trolley checkouts from causing queue spills.",
      "recommendedAction": "1. Designate Counter 4 as 'Express Line: ≤5 Items & UPI Only'.\n2. Reassign Associate Rahul from backroom to register.",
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
  }
]
