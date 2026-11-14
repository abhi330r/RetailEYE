// RetailEye CSV Database Service & Schema Definition
// 30-Day Window: 2026-10-15 to 2026-11-14 (Simulated Real-Time)

export const DATABASE_SCHEMAS = {
  shopper_analytics: {
    id: "shopper_analytics",
    name: "Shopper Analytics Feed",
    csvFileName: "shopper_analytics.csv",
    camera: "Camera 1 (Entrance) & Camera 2 (Aisles)",
    description: "Footfall counting, dwell time analysis, weather & seasonal context, and festive crowd density.",
    columns: [
      { key: "record_id", label: "Record ID", sortable: true },
      { key: "date", label: "Date", sortable: true },
      { key: "time", label: "Time", sortable: true },
      { key: "festival", label: "Festival Context", sortable: true },
      { key: "month", label: "Month (Panchang)", sortable: true },
      { key: "weather", label: "Weather / Season", sortable: true },
      { key: "temperature", label: "Temp", sortable: true },
      { key: "camera_id", label: "Camera ID", sortable: true },
      { key: "zone", label: "Store Zone / Aisle", sortable: true },
      { key: "people_detected", label: "Shoppers Detected", sortable: true },
      { key: "avg_dwell_time_mins", label: "Avg Dwell (min)", sortable: true },
      { key: "male_pct", label: "Male %", sortable: false },
      { key: "female_pct", label: "Female %", sortable: false },
      { key: "crowd_density", label: "Crowd Density", sortable: true },
    ]
  },
  inventory_insights: {
    id: "inventory_insights",
    name: "Inventory Insights Feed",
    csvFileName: "inventory_insights.csv",
    camera: "Camera 2 (Aisle & Shelf Vision)",
    description: "Shelf monitoring for Indian retail products, pricing (₹), quantity sold, stock level, weather & festival context.",
    columns: [
      { key: "record_id", label: "Record ID", sortable: true },
      { key: "date", label: "Date", sortable: true },
      { key: "time", label: "Time", sortable: true },
      { key: "festival", label: "Festival Context", sortable: true },
      { key: "month", label: "Month", sortable: true },
      { key: "weather", label: "Weather", sortable: true },
      { key: "camera_id", label: "Camera", sortable: true },
      { key: "shelf_id", label: "Shelf Location", sortable: true },
      { key: "product_name", label: "Product Name (India)", sortable: true },
      { key: "category", label: "Category", sortable: true },
      { key: "stock_level", label: "Stock Level", sortable: true },
      { key: "quantity_sold", label: "Qty Sold", sortable: true },
      { key: "price_inr", label: "Price (₹)", sortable: true },
      { key: "revenue_inr", label: "Revenue (₹)", sortable: true },
      { key: "restock_alert", label: "Restock Status", sortable: true },
      { key: "shelf_fill_pct", label: "Shelf Fill %", sortable: true },
    ]
  },
  queue_monitoring: {
    id: "queue_monitoring",
    name: "Queue Monitoring Feed",
    csvFileName: "queue_monitoring.csv",
    camera: "Camera 3 (Checkout Lanes)",
    description: "Checkout counter queue lengths, wait time estimation, cashier status, weather & festival rush alerts.",
    columns: [
      { key: "record_id", label: "Record ID", sortable: true },
      { key: "date", label: "Date", sortable: true },
      { key: "time", label: "Time", sortable: true },
      { key: "festival", label: "Festival Context", sortable: true },
      { key: "month", label: "Month", sortable: true },
      { key: "weather", label: "Weather", sortable: true },
      { key: "camera_id", label: "Camera", sortable: true },
      { key: "counter_name", label: "Checkout Counter", sortable: true },
      { key: "people_in_queue", label: "Queue Count", sortable: true },
      { key: "avg_wait_time_mins", label: "Avg Wait (min)", sortable: true },
      { key: "service_rate_per_hr", label: "Service Rate (/hr)", sortable: true },
      { key: "cashier_status", label: "Cashier Status", sortable: true },
      { key: "bottleneck_alert", label: "Queue Alert", sortable: true },
    ]
  }
};

export const FESTIVALS_LIST = [
  "All",
  "Chhath Puja - Day 2: Kharna (Today!)",
  "Chhath Puja - Day 1: Nahay Khay",
  "Chhath Puja Prep",
  "Bhai Dooj",
  "Govardhan Puja (Annakut)",
  "Diwali (Deepawali & Lakshmi Puja)",
  "Naraka Chaturdashi (Choti Diwali)",
  "Dhanteras (Shopping Day)",
  "Pre-Diwali Cleaning & Decor Rush",
  "Karwa Chauth",
  "Ahoi Ashtami",
  "Dussehra (Vijayadashami)",
  "Sharad Navratri & Durga Puja",
  "Pitru Paksha / Mahalaya",
  "Anant Chaturdashi (Ganesh Visarjan)",
  "Ganesh Chaturthi & Ganeshotsav",
  "Normal Day"
];

// Utility to export array of objects to downloadable CSV
export function exportToCSV(data, filename = "retail_data.csv") {
  if (!data || !data.length) return;
  const headers = Object.keys(data[0]);
  const csvRows = [];
  
  csvRows.push(headers.join(","));
  
  for (const row of data) {
    const values = headers.map(header => {
      const escaped = ('' + (row[header] ?? '')).replace(/"/g, '""');
      return `"${escaped}"`;
    });
    csvRows.push(values.join(","));
  }
  
  const blob = new Blob([csvRows.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
