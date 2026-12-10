import os
import csv
import random
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data")

class CSVDatabaseService:
    def __init__(self):
        self.data_dir = DATA_DIR
        self._ensure_files()

    def _ensure_files(self):
        # If any of the 3 CSV files don't exist, regenerate them
        needed = ["shopper_analytics.csv", "inventory_insights.csv", "queue_monitoring.csv"]
        if not all(os.path.exists(os.path.join(self.data_dir, f)) for f in needed):
            from .generate_csv_data import generate_shopper_analytics, generate_inventory_insights, generate_queue_monitoring
            generate_shopper_analytics()
            generate_inventory_insights()
            generate_queue_monitoring()

    def get_file_path(self, table_name: str) -> Optional[str]:
        mapping = {
            "shopper_analytics": "shopper_analytics.csv",
            "inventory_insights": "inventory_insights.csv",
            "queue_monitoring": "queue_monitoring.csv",
        }
        filename = mapping.get(table_name)
        if not filename:
            return None
        return os.path.join(self.data_dir, filename)

    def read_table(self, table_name: str) -> List[Dict[str, Any]]:
        filepath = self.get_file_path(table_name)
        if not filepath or not os.path.exists(filepath):
            return []
        
        records = []
        with open(filepath, mode="r", encoding="utf-8") as f:
            reader = csv.DictReader(f)
            for row in reader:
                records.append(dict(row))
        return records

    def get_table_metadata(self) -> List[Dict[str, Any]]:
        tables = [
            {
                "id": "shopper_analytics",
                "name": "Shopper Analytics Feed",
                "file": "shopper_analytics.csv",
                "description": "Camera 1 & 2 footfall, dwell durations, visitor demographics, weather context, and festive traffic density.",
                "primary_keys": ["record_id"],
                "columns": ["record_id", "date", "time", "festival", "month", "weather", "temperature", "camera_id", "zone", "people_detected", "avg_dwell_time_mins", "male_pct", "female_pct", "crowd_density"],
                "count": len(self.read_table("shopper_analytics"))
            },
            {
                "id": "inventory_insights",
                "name": "Inventory Insights Feed",
                "file": "inventory_insights.csv",
                "description": "Camera 2 shelf monitoring, Indian retail products, sales volume, price in INR, weather, and festive stock alerts.",
                "primary_keys": ["record_id"],
                "columns": ["record_id", "date", "time", "festival", "month", "weather", "camera_id", "shelf_id", "product_name", "category", "stock_level", "quantity_sold", "price_inr", "revenue_inr", "restock_alert", "shelf_fill_pct"],
                "count": len(self.read_table("inventory_insights"))
            },
            {
                "id": "queue_monitoring",
                "name": "Queue Monitoring Feed",
                "file": "queue_monitoring.csv",
                "description": "Camera 3 checkout lanes, queue lengths, average wait times, and cashier bottleneck alerts.",
                "primary_keys": ["record_id"],
                "columns": ["record_id", "date", "time", "festival", "month", "weather", "camera_id", "counter_name", "people_in_queue", "avg_wait_time_mins", "service_rate_per_hr", "cashier_status", "bottleneck_alert"],
                "count": len(self.read_table("queue_monitoring"))
            }
        ]
        return tables

    def query_table(
        self,
        table_name: str,
        search: Optional[str] = None,
        festival: Optional[str] = None,
        limit: int = 50,
        offset: int = 0
    ) -> Dict[str, Any]:
        records = self.read_table(table_name)
        
        # Sort by date and time descending so most recent is first
        records.sort(key=lambda r: (r.get("date", ""), r.get("time", "")), reverse=True)
        
        if festival and festival.lower() != "all":
            records = [r for r in records if festival.lower() in r.get("festival", "").lower()]
            
        if search:
            s = search.lower()
            records = [
                r for r in records 
                if any(s in str(val).lower() for val in r.values())
            ]
            
        total = len(records)
        paged = records[offset : offset + limit]
        
        return {
            "table": table_name,
            "total_records": total,
            "limit": limit,
            "offset": offset,
            "records": paged
        }

    def generate_live_event(self) -> Dict[str, Any]:
        """Generate a real-time live event detected by the cameras."""
        from .calendar_context import get_realtime_calendar_context
        now = datetime.now()
        cal = get_realtime_calendar_context(now)
        festival_label = cal["active_festival_label"]
        date_str = now.strftime("%Y-%m-%d")
        time_str = now.strftime("%H:%M:%S")
        
        event_types = ["inventory", "shopper", "queue"]
        evt_type = random.choice(event_types)
        
        if evt_type == "inventory":
            prods = [
                ("Amul Pure Ghee (1L)", 650, "Shelf A-1", "Dairy & Festive"),
                ("Haldiram's Kaju Katli (500g)", 480, "Shelf B-2", "Sweets & Festive"),
                ("Aashirvaad Shudh Chakki Atta (10kg)", 420, "Shelf A-2", "Staples & Groceries"),
                ("Cadbury Celebrations Gift Pack", 350, "Shelf B-4", "Confectionery & Gifts"),
                ("Tata Salt Iodized (1kg)", 28, "Shelf A-4", "Staples & Groceries"),
                ("Brass Puja Diya & Camphor Set", 220, "Shelf D-2", "Puja Essentials"),
            ]
            prod, price, shelf, cat = random.choice(prods)
            qty = random.randint(1, 4)
            return {
                "type": "inventory",
                "camera_id": "cam_02",
                "date": date_str,
                "time": time_str,
                "festival": festival_label,
                "message": f"Camera 2 (Shelf) detected item pickup: {prod} ({qty} units @ ₹{price})",
                "record": {
                    "record_id": f"INV-{random.randint(9000, 9999)}",
                    "date": date_str,
                    "time": time_str,
                    "festival": festival_label,
                    "camera_id": "cam_02",
                    "shelf_id": shelf,
                    "product_name": prod,
                    "category": cat,
                    "stock_level": random.randint(6, 25),
                    "quantity_sold": qty,
                    "price_inr": price,
                    "revenue_inr": qty * price,
                    "restock_alert": "Sufficient",
                    "shelf_fill_pct": f"{random.randint(40, 85)}%"
                }
            }
        elif evt_type == "shopper":
            zones = ["Aisle 1 - Groceries & Staples", "Aisle 3 - Puja & Festive Gifts", "Entrance & Foyer"]
            zone = random.choice(zones)
            people = random.randint(15, 45)
            return {
                "type": "shopper",
                "camera_id": "cam_01" if "Entrance" in zone else "cam_02",
                "date": date_str,
                "time": time_str,
                "festival": festival_label,
                "message": f"Camera detected group entering {zone}: {people} shoppers active",
                "record": {
                    "record_id": f"SA-{random.randint(9000, 9999)}",
                    "date": date_str,
                    "time": time_str,
                    "festival": festival_label,
                    "camera_id": "cam_01" if "Entrance" in zone else "cam_02",
                    "zone": zone,
                    "people_detected": people,
                    "avg_dwell_time_mins": round(random.uniform(12.0, 22.0), 1),
                    "male_pct": "48%",
                    "female_pct": "52%",
                    "crowd_density": "High" if people > 25 else "Moderate"
                }
            }
        else:
            counters = ["Counter 1 (Express & UPI)", "Counter 2 (Standard Lane)", "Counter 3 (Bulk & Festive Cart)"]
            counter = random.choice(counters)
            q_len = random.randint(1, 5)
            return {
                "type": "queue",
                "camera_id": "cam_03",
                "date": date_str,
                "time": time_str,
                "festival": festival_label,
                "message": f"Camera 3 (Checkout): {counter} has {q_len} people waiting",
                "record": {
                    "record_id": f"QM-{random.randint(9000, 9999)}",
                    "date": date_str,
                    "time": time_str,
                    "festival": festival_label,
                    "camera_id": "cam_03",
                    "counter_name": counter,
                    "people_in_queue": q_len,
                    "avg_wait_time_mins": round(q_len * 1.8, 1),
                    "service_rate_per_hr": random.randint(25, 36),
                    "cashier_status": "Busy" if q_len >= 3 else "Active",
                    "bottleneck_alert": "Threshold Breached (>4)" if q_len > 4 else "Normal Flow"
                }
            }

csv_db = CSVDatabaseService()
