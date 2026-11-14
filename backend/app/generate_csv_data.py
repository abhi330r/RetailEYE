import os
import csv
import random
from datetime import datetime, timedelta

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data")
os.makedirs(DATA_DIR, exist_ok=True)

# 60-day date range (last 2 months: Sept 14, 2026 to Nov 14, 2026)
END_DATE = datetime(2026, 11, 14, 14, 45, 0)
START_DATE = datetime(2026, 9, 14, 8, 0, 0)

def get_festival_and_weather(date_obj):
    month = date_obj.month
    day = date_obj.day
    
    if month == 9:
        month_name = "September (Bhadrapada)"
        if 14 <= day <= 24:
            return "Ganesh Chaturthi & Ganeshotsav", month_name, "Late Monsoon - Humid & Showers", "28°C - 33°C"
        elif day == 25:
            return "Anant Chaturdashi (Ganesh Visarjan)", month_name, "Late Monsoon - Warm Breeze", "27°C - 32°C"
        elif day >= 26:
            return "Pitru Paksha (Shradh Begins)", month_name, "Monsoon Retreat - Pleasant", "26°C - 31°C"
        return "Normal Day", month_name, "Monsoon Transition", "27°C - 32°C"
        
    elif month == 10:
        month_name = "October (Ashwin)"
        if 1 <= day <= 9:
            return "Pitru Paksha / Mahalaya", month_name, "Autumn (Sharad Ritu) - Pleasant", "24°C - 30°C"
        elif 10 <= day <= 19:
            return "Sharad Navratri & Durga Puja", month_name, "Autumn (Sharad Ritu) - Sunny & Breezy", "22°C - 29°C"
        elif day == 20:
            return "Dussehra (Vijayadashami)", month_name, "Autumn - Clear Skies & Crisp", "21°C - 28°C"
        elif 21 <= day <= 28:
            return "Post-Dussehra Festive Rush", month_name, "Autumn - Mild & Breezy", "20°C - 27°C"
        elif day == 29:
            return "Karwa Chauth", month_name, "Pre-Winter Cool Breeze", "18°C - 26°C"
        elif 30 <= day <= 31:
            return "Ahoi Ashtami", month_name, "Pre-Winter Mild", "18°C - 26°C"
        return "Normal Day", month_name, "Autumn", "22°C - 28°C"
        
    elif month == 11:
        month_name = "November (Kartik)"
        if 1 <= day <= 5:
            return "Pre-Diwali Cleaning & Decor Rush", month_name, "Pre-Winter (Hemant Ritu) - Cool Night", "17°C - 26°C"
        elif day == 6:
            return "Dhanteras (Shopping Day)", month_name, "Pre-Winter - Pleasant & Cool", "16°C - 25°C"
        elif day == 7:
            return "Naraka Chaturdashi (Choti Diwali)", month_name, "Pre-Winter - Cool Evening", "15°C - 25°C"
        elif day == 8:
            return "Diwali (Deepawali & Lakshmi Puja)", month_name, "Pre-Winter - Crisp & Cool", "15°C - 25°C"
        elif day == 9:
            return "Post-Diwali Milan", month_name, "Pre-Winter - Mild Cool", "15°C - 24°C"
        elif day == 10:
            return "Govardhan Puja (Annakut)", month_name, "Pre-Winter - Cool & Crisp", "14°C - 24°C"
        elif day == 11:
            return "Bhai Dooj", month_name, "Pre-Winter - Pleasant", "14°C - 24°C"
        elif day == 12:
            return "Chhath Puja Prep (Wheat/Ghee Sourcing)", month_name, "Pre-Winter - Chilly Morning", "14°C - 24°C"
        elif day == 13:
            return "Chhath Puja - Day 1: Nahay Khay", month_name, "Pre-Winter - Chilly Morning (13°C)", "13°C - 23°C"
        elif day == 14:
            return "Chhath Puja - Day 2: Kharna (Today!)", month_name, "Pre-Winter - Sunny Day, Cool Night", "14°C - 24°C"
        return "Normal Day", month_name, "Pre-Winter", "15°C - 24°C"
        
    return "Normal Day", "Winter", "Cool", "18°C"

INDIAN_PRODUCTS = [
    # Ghee, Atta, Rice, Dal & Cooking Staples
    {"name": "Amul Pure Ghee (1L)", "category": "Dairy & Festive", "shelf": "Shelf A-1", "price": 650, "festive_boost": 3.8, "base_stock": 45},
    {"name": "Aashirvaad Shudh Chakki Atta (10kg)", "category": "Staples & Groceries", "shelf": "Shelf A-2", "price": 420, "festive_boost": 2.4, "base_stock": 50},
    {"name": "India Gate Feast Basmati Rice (5kg)", "category": "Staples & Groceries", "shelf": "Shelf A-3", "price": 495, "festive_boost": 2.6, "base_stock": 40},
    {"name": "Tata Salt Iodized (1kg)", "category": "Staples & Groceries", "shelf": "Shelf A-4", "price": 28, "festive_boost": 1.2, "base_stock": 60},
    {"name": "Fortune Sunlite Sunflower Oil (1L)", "category": "Cooking Oil", "shelf": "Shelf B-1", "price": 145, "festive_boost": 3.0, "base_stock": 45},
    {"name": "Dhara Mustard Oil Kachi Ghani (1L)", "category": "Cooking Oil", "shelf": "Shelf B-1", "price": 165, "festive_boost": 2.5, "base_stock": 35},
    {"name": "Tata Sampann Unpolished Toor Dal (1kg)", "category": "Pulses & Grains", "shelf": "Shelf D-1", "price": 185, "festive_boost": 1.9, "base_stock": 40},
    
    # Festive Sweets, Confectionery & Gifts
    {"name": "Haldiram's Kaju Katli (500g)", "category": "Sweets & Festive", "shelf": "Shelf B-2", "price": 480, "festive_boost": 5.5, "base_stock": 35},
    {"name": "Bikaji Aslee Bikaneri Soan Papdi (500g)", "category": "Sweets & Festive", "shelf": "Shelf B-3", "price": 160, "festive_boost": 4.8, "base_stock": 50},
    {"name": "Cadbury Celebrations Rich Dry Fruit Gift Pack", "category": "Confectionery & Gifts", "shelf": "Shelf B-4", "price": 350, "festive_boost": 5.2, "base_stock": 45},
    {"name": "Ferrero Rocher Chocolate Box (16 Pcs)", "category": "Confectionery & Gifts", "shelf": "Shelf B-4", "price": 540, "festive_boost": 4.0, "base_stock": 25},
    
    # Fasting / Vrat / Puja Essentials
    {"name": "Brass Puja Diya & Camphor Set (Pack of 4)", "category": "Puja Essentials", "shelf": "Shelf D-2", "price": 220, "festive_boost": 6.5, "base_stock": 30},
    {"name": "Mangaldeep Sandalwood Agarbatti (Pack of 4)", "category": "Puja Essentials", "shelf": "Shelf D-2", "price": 90, "festive_boost": 3.5, "base_stock": 55},
    {"name": "Organic Jaggery / Sugarcane Gud (1kg)", "category": "Puja & Sweeteners", "shelf": "Shelf A-4", "price": 95, "festive_boost": 4.2, "base_stock": 40},
    {"name": "Happilo California Roasted Almonds (500g)", "category": "Dry Fruits", "shelf": "Shelf C-4", "price": 499, "festive_boost": 3.6, "base_stock": 35},
    
    # Dairy & Fresh Breakfast
    {"name": "Amul Butter Pasteurized (500g)", "category": "Dairy", "shelf": "Shelf C-3", "price": 275, "festive_boost": 2.2, "base_stock": 35},
    {"name": "Mother Dairy Malai Paneer (200g)", "category": "Dairy", "shelf": "Shelf C-4", "price": 95, "festive_boost": 2.8, "base_stock": 30},
    
    # Snacks & Household
    {"name": "Haldiram's Nagpur Aloo Bhujia (400g)", "category": "Snacks & Namkeen", "shelf": "Shelf C-1", "price": 110, "festive_boost": 2.4, "base_stock": 50},
    {"name": "Maggi 2-Minute Masala Noodles (Pack of 12)", "category": "Instant Foods", "shelf": "Shelf C-2", "price": 168, "festive_boost": 1.5, "base_stock": 45},
    {"name": "Surf Excel Matic Front Load Detergent (2kg)", "category": "Household Care", "shelf": "Shelf D-3", "price": 460, "festive_boost": 2.2, "base_stock": 30},
    {"name": "Dettol Liquid Handwash Refill (750ml)", "category": "Personal Care", "shelf": "Shelf D-4", "price": 135, "festive_boost": 1.4, "base_stock": 40},
]

ZONES = [
    {"name": "Entrance & Foyer", "camera": "cam_01", "base_dwell": 2.5},
    {"name": "Aisle 1 - Groceries & Staples", "camera": "cam_02", "base_dwell": 15.4},
    {"name": "Aisle 2 - Snacks & Dairy", "camera": "cam_02", "base_dwell": 11.2},
    {"name": "Aisle 3 - Puja & Festive Gifts", "camera": "cam_02", "base_dwell": 19.5},
    {"name": "Checkout Counters Area", "camera": "cam_03", "base_dwell": 5.4},
]

COUNTERS = [
    {"name": "Counter 1 (Express & UPI)", "camera": "cam_03", "speed": 1.2},
    {"name": "Counter 2 (Standard Lane)", "camera": "cam_03", "speed": 2.1},
    {"name": "Counter 3 (Bulk & Festive Cart)", "camera": "cam_03", "speed": 2.9},
    {"name": "Counter 4 (Customer Service & Overflow)", "camera": "cam_03", "speed": 2.5},
]

def generate_all_datasets():
    print(f"Generating comprehensive 60-day datasets from {START_DATE.date()} to {END_DATE.date()}...")
    
    # 1. Shopper Analytics
    shopper_file = os.path.join(DATA_DIR, "shopper_analytics.csv")
    shopper_headers = [
        "record_id", "date", "time", "festival", "month", "weather", "temperature",
        "camera_id", "zone", "people_detected", "avg_dwell_time_mins", "male_pct", "female_pct", "crowd_density"
    ]
    shopper_rows = []
    s_id = 1000
    
    # 2. Inventory Insights
    inv_file = os.path.join(DATA_DIR, "inventory_insights.csv")
    inv_headers = [
        "record_id", "date", "time", "festival", "month", "weather",
        "camera_id", "shelf_id", "product_name", "category",
        "stock_level", "quantity_sold", "price_inr", "revenue_inr", "restock_alert", "shelf_fill_pct"
    ]
    inv_rows = []
    inv_id = 2000
    
    # 3. Queue Monitoring
    queue_file = os.path.join(DATA_DIR, "queue_monitoring.csv")
    queue_headers = [
        "record_id", "date", "time", "festival", "month", "weather",
        "camera_id", "counter_name", "people_in_queue", "avg_wait_time_mins",
        "service_rate_per_hr", "cashier_status", "bottleneck_alert"
    ]
    queue_rows = []
    q_id = 3000
    
    current = START_DATE
    while current <= END_DATE:
        date_str = current.strftime("%Y-%m-%d")
        festival, month_name, weather, temp = get_festival_and_weather(current)
        is_festive = festival != "Normal Day"
        
        # --- Shopper Analytics (3 snapshots per day: 11 AM, 5 PM, 8 PM) ---
        for hour in [11, 17, 20]:
            if current.date() == END_DATE.date() and hour > END_DATE.hour:
                continue
            time_str = f"{hour:02d}:{random.randint(5, 55):02d}:00"
            for zone in ZONES:
                s_id += 1
                rush = 1.6 if hour in [17, 20] else 1.0
                if is_festive:
                    rush *= 1.45
                
                people = int(random.randint(9, 22) * rush)
                if zone["name"] == "Aisle 3 - Puja & Festive Gifts" and is_festive:
                    people = int(people * 1.6)
                    
                dwell = round(zone["base_dwell"] * (1.25 if is_festive else 1.0) + random.uniform(-1.0, 2.0), 1)
                dwell = max(1.5, dwell)
                
                female_pct = random.randint(50, 64) if is_festive else random.randint(44, 52)
                male_pct = 100 - female_pct
                
                density = "Congested" if people > 36 else ("High" if people > 22 else ("Moderate" if people > 12 else "Normal"))
                
                shopper_rows.append([
                    f"SA-{s_id}", date_str, time_str, festival, month_name, weather, temp,
                    zone["camera"], zone["name"], people, dwell, f"{male_pct}%", f"{female_pct}%", density
                ])
                
        # --- Inventory Insights (2 snapshots per day: 11:30 AM and 6:30 PM) ---
        for hour in [11, 18]:
            if current.date() == END_DATE.date() and hour > END_DATE.hour:
                continue
            time_str = f"{hour:02d}:{random.randint(10, 50):02d}:00"
            for prod in INDIAN_PRODUCTS:
                inv_id += 1
                boost = prod["festive_boost"] if is_festive else 1.0
                sold = int(random.randint(4, 10) * boost)
                
                max_stock = prod["base_stock"]
                left = max(2, max_stock - sold - random.randint(0, 10))
                
                # Near current date (Chhath Puja Kharna), show actual low stock alerts on Atta and Ghee
                if (END_DATE - current).days <= 2 and prod["name"] in ["Amul Pure Ghee (1L)", "Aashirvaad Shudh Chakki Atta (10kg)", "Brass Puja Diya & Camphor Set (Pack of 4)", "Organic Jaggery / Sugarcane Gud (1kg)"]:
                    left = random.randint(2, 6)
                
                fill_pct = min(100, int((left / max_stock) * 100))
                alert = "Urgent Restock Needed" if left <= 4 else ("Low Stock Alert" if left <= 10 else "Sufficient")
                revenue = sold * prod["price"]
                
                inv_rows.append([
                    f"INV-{inv_id}", date_str, time_str, festival, month_name, weather,
                    "cam_02", prod["shelf"], prod["name"], prod["category"],
                    left, sold, prod["price"], revenue, alert, f"{fill_pct}%"
                ])
                
        # --- Queue Monitoring (3 snapshots per day: 12:30 PM, 6:00 PM, 8:30 PM) ---
        for hour, minute in [(12, 30), (18, 0), (20, 30)]:
            if current.date() == END_DATE.date() and hour > END_DATE.hour:
                continue
            time_str = f"{hour:02d}:{minute:02d}:00"
            for counter in COUNTERS:
                q_id += 1
                rush = 1.7 if hour in [18, 20] else 1.0
                if is_festive:
                    rush *= 1.4
                    
                q_len = int(random.randint(1, 4) * rush)
                wait_mins = round(q_len * counter["speed"] + random.uniform(-0.3, 0.5), 1)
                wait_mins = max(0.5, wait_mins)
                serv_rate = random.randint(24, 40)
                status = "Busy" if q_len >= 4 else "Active"
                alert = "Threshold Breached (>4)" if q_len > 4 else ("Moderate Queue" if q_len >= 3 else "Normal Flow")
                
                queue_rows.append([
                    f"QM-{q_id}", date_str, time_str, festival, month_name, weather,
                    counter["camera"], counter["name"], q_len, wait_mins, serv_rate, status, alert
                ])
                
        current += timedelta(days=1)
        
    # Write files
    for filepath, headers, rows in [
        (shopper_file, shopper_headers, shopper_rows),
        (inv_file, inv_headers, inv_rows),
        (queue_file, queue_headers, queue_rows)
    ]:
        with open(filepath, "w", newline="", encoding="utf-8") as f:
            writer = csv.writer(f)
            writer.writerow(headers)
            writer.writerows(rows)
        print(f"Generated {len(rows)} records in {filepath}")

if __name__ == "__main__":
    generate_all_datasets()
