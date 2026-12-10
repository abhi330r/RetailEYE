from datetime import date, datetime
from typing import Any, Dict, List, Optional


FESTIVALS = [
    {"name": "Ganesh Chaturthi & Ganeshotsav", "short_name": "Ganeshotsav", "start": "2026-09-14", "end": "2026-09-25", "demand_items": "Besan, Suji, Coconut, Pure Ghee, Puja Camphor"},
    {"name": "Pitru Paksha (Shradh Period)", "short_name": "Pitru Paksha", "start": "2026-09-26", "end": "2026-10-10", "demand_items": "Basmati Rice, Milk, Atta, Pure Ghee, Black Sesame"},
    {"name": "Sharad Navratri & Durga Puja", "short_name": "Sharad Navratri", "start": "2026-10-11", "end": "2026-10-19", "demand_items": "Kuttu Atta, Sabudana, Makhana, Sendha Namak, Pure Ghee"},
    {"name": "Dussehra (Vijayadashami)", "short_name": "Dussehra", "start": "2026-10-20", "end": "2026-10-20", "demand_items": "Besan, Cooking Oil, Namkeen, Sweet Gift Boxes"},
    {"name": "Karwa Chauth", "short_name": "Karwa Chauth", "start": "2026-10-29", "end": "2026-10-29", "demand_items": "Dry Fruits, Sargi Sweets, Gift Packs"},
    {"name": "Dhanteras", "short_name": "Dhanteras", "start": "2026-11-06", "end": "2026-11-06", "demand_items": "Brass Puja Sets, Cookware, Sweets, Namkeen"},
    {"name": "Diwali (Deepawali & Lakshmi Puja)", "short_name": "Diwali", "start": "2026-11-08", "end": "2026-11-08", "demand_items": "Kaju Katli, Soan Papdi, Ferrero Rocher, Cadbury Celebrations, Diyas, Ghee"},
    {"name": "Bhai Dooj", "short_name": "Bhai Dooj", "start": "2026-11-11", "end": "2026-11-11", "demand_items": "Kaju Katli, Cadbury Celebrations, Dry Fruits"},
    {"name": "Chhath Puja", "short_name": "Chhath Puja", "start": "2026-11-13", "end": "2026-11-16", "demand_items": "Amul Pure Ghee, Aashirvaad Atta, Organic Jaggery, Basmati Rice"},
    {"name": "Dev Uthani Ekadashi & Tulsi Vivah", "short_name": "Tulsi Vivah", "start": "2026-11-20", "end": "2026-11-20", "demand_items": "Sugarcane, Sweets, Dry Fruits, Wedding Gift Hampers"},
    {"name": "Guru Nanak Jayanti & Kartik Purnima", "short_name": "Kartik Purnima", "start": "2026-11-24", "end": "2026-11-24", "demand_items": "Atta (10kg), Pure Ghee (1L), Bulk Rice, Toor Dal, Diyas"},
    {"name": "Vivah Panchami (Shri Ram-Sita Vivah Utsav)", "short_name": "Vivah Panchami", "start": "2026-12-14", "end": "2026-12-14", "demand_items": "Amul Pure Ghee (1L), Aashirvaad Atta (10kg), Basmati Rice (5kg), Dry Fruits, Cadbury Gift Packs"},
    {"name": "Dhanu Sankranti & Kharmas Winter Shift", "short_name": "Dhanu Sankranti", "start": "2026-12-16", "end": "2026-12-16", "demand_items": "Organic Jaggery, Til, Pure Ghee, Tea/Coffee, Chyawanprash, Toor Dal"},
    {"name": "Gita Jayanti & Mokshada Ekadashi", "short_name": "Gita Jayanti", "start": "2026-12-20", "end": "2026-12-20", "demand_items": "Sabudana, Makhana, Sendha Namak, California Almonds, Milk, Agarbatti"},
    {"name": "Margashirsha Purnima & Dattatreya Jayanti", "short_name": "Margashirsha Purnima", "start": "2026-12-23", "end": "2026-12-23", "demand_items": "Suji, Pure Ghee, Milk, Bananas, Puja Camphor, Sweets"},
    {"name": "Christmas & Winter Holiday Eve", "short_name": "Christmas", "start": "2026-12-25", "end": "2026-12-25", "demand_items": "Ferrero Rocher, Cadbury Celebrations, Bakery Cakes, Haldiram's Aloo Bhujia, Beverages"},
    {"name": "New Year's Eve Celebration Rush", "short_name": "New Year's Eve", "start": "2026-12-31", "end": "2026-12-31", "demand_items": "Haldiram's Namkeen, Maggi 12-Packs, Soft Drinks, Amul Butter & Paneer, Gift Boxes"},
    {"name": "New Year's Day 2027", "short_name": "New Year 2027", "start": "2027-01-01", "end": "2027-01-01", "demand_items": "Kaju Katli, Paneer, Basmati Rice, Pure Ghee, Gift Boxes"},
    {"name": "Lohri (Winter Harvest Bonfire)", "short_name": "Lohri", "start": "2027-01-13", "end": "2027-01-13", "demand_items": "Organic Jaggery, Til Gajak, Peanuts, Pure Ghee, Dry Fruits"},
    {"name": "Makar Sankranti / Khichdi / Pongal", "short_name": "Makar Sankranti", "start": "2027-01-14", "end": "2027-01-14", "demand_items": "Arwa Rice, Dal, Amul Pure Ghee, Jaggery, Til Ladoo"},
    {"name": "Republic Day Holiday", "short_name": "Republic Day", "start": "2027-01-26", "end": "2027-01-26", "demand_items": "Instant Noodles, Namkeen, Dairy, Breakfast Staples"},
    {"name": "Vasant Panchami (Saraswati Puja)", "short_name": "Vasant Panchami", "start": "2027-02-11", "end": "2027-02-11", "demand_items": "Besan, Suji, Pure Ghee, Basmati Rice, Puja Essentials"},
    {"name": "Maha Shivaratri", "short_name": "Maha Shivaratri", "start": "2027-03-06", "end": "2027-03-06", "demand_items": "Milk, Curd, Honey, Sabudana, Kuttu Atta, Makhana"},
    {"name": "Holika Dahan & Rangwali Holi", "short_name": "Holi", "start": "2027-03-21", "end": "2027-03-22", "demand_items": "Cooking Oil, Pure Ghee, Dry Fruits, Namkeen, Cold Beverages"},
    {"name": "Raksha Bandhan", "short_name": "Raksha Bandhan", "start": "2027-08-17", "end": "2027-08-17", "demand_items": "Kaju Katli, Cadbury Celebrations, Ferrero Rocher, Dry Fruits"},
    {"name": "Shri Krishna Janmashtami", "short_name": "Janmashtami", "start": "2027-08-25", "end": "2027-08-25", "demand_items": "Amul Butter, Milk, Curd, Pure Ghee, Makhana, Dry Fruits"},
    {"name": "Ganesh Chaturthi 2027", "short_name": "Ganesh Chaturthi", "start": "2027-09-04", "end": "2027-09-14", "demand_items": "Besan, Suji, Jaggery, Pure Ghee, Camphor, Agarbatti"},
    {"name": "Sharad Navratri 2027", "short_name": "Sharad Navratri", "start": "2027-09-30", "end": "2027-10-08", "demand_items": "Kuttu Atta, Sabudana, Makhana, Sendha Namak, Pure Ghee"},
    {"name": "Dussehra 2027", "short_name": "Dussehra", "start": "2027-10-09", "end": "2027-10-09", "demand_items": "Besan, Cooking Oil, Namkeen, Sweet Boxes"},
    {"name": "Diwali (Deepawali) 2027", "short_name": "Diwali", "start": "2027-10-29", "end": "2027-10-29", "demand_items": "Kaju Katli, Soan Papdi, Ferrero Rocher, Diyas, Pure Ghee"},
    {"name": "Chhath Puja 2027", "short_name": "Chhath Puja", "start": "2027-11-02", "end": "2027-11-05", "demand_items": "Amul Pure Ghee, Aashirvaad Atta, Jaggery, Basmati Rice"},
    {"name": "Christmas 2027", "short_name": "Christmas", "start": "2027-12-25", "end": "2027-12-25", "demand_items": "Ferrero Rocher, Cadbury Celebrations, Bakery Cakes, Namkeen"},
]


def get_active_ritu(today: date) -> Dict[str, str]:
    md = today.month * 100 + today.day
    if md >= 1115 or md <= 114:
        return {"name": "Hemant Ritu (Pre-Winter)", "temp_range": "12°C - 23°C", "retail_shift": "Winter Wellness, Hot Beverages, Ghee & Dry Fruits"}
    if 115 <= md <= 314:
        return {"name": "Shishir Ritu (Winter)", "temp_range": "9°C - 21°C", "retail_shift": "Warm Beverages, Chyawanprash, Skincare & Winter Staples"}
    if 315 <= md <= 514:
        return {"name": "Vasanta Ritu (Spring)", "temp_range": "20°C - 33°C", "retail_shift": "Festive Snacks, Cooling Drinks & Household Refresh"}
    if 515 <= md <= 714:
        return {"name": "Grishma Ritu (Summer)", "temp_range": "30°C - 42°C", "retail_shift": "Cold Beverages, Juices, Ice Cream & Hydration"}
    if 715 <= md <= 914:
        return {"name": "Varsha Ritu (Monsoon)", "temp_range": "26°C - 33°C", "retail_shift": "Immunity Care, Hot Snacks, Packaged Foods & Home Hygiene"}
    return {"name": "Sharad Ritu (Autumn)", "temp_range": "19°C - 29°C", "retail_shift": "Festive Sweets, Dry Fruits, Puja Essentials & Gifting"}


def _format_short_date(d: date) -> str:
    return f"{d.strftime('%b')} {d.day}"


_MEGA_KEYWORDS = ("diwali", "dhanteras", "holi", "chhath", "navratri", "ganesh", "new year's eve")
_HIGH_KEYWORDS = ("vivah", "sankranti", "lohri", "christmas", "raksha", "janmashtami", "dussehra", "karwa", "bhai dooj", "kartik purnima", "tulsi")


def _infer_tier(name: str) -> str:
    lower = name.lower()
    if any(k in lower for k in _MEGA_KEYWORDS):
        return "mega"
    if any(k in lower for k in _HIGH_KEYWORDS):
        return "high"
    return "moderate"


def _build_staffing(counters_needed: int, employees_needed: int, reason: str) -> Dict[str, Any]:
    total_counters = 4
    cashiers = counters_needed
    remaining = max(1, employees_needed - cashiers)
    floor_staff = (remaining * 7 + 9) // 10
    support_staff = max(0, remaining - floor_staff)
    parts = [f"{cashiers} Cashiers", f"{floor_staff} Aisle/Floor Staff"]
    if support_staff > 0:
        parts.append(f"{support_staff} Bagging & Express Runner{'s' if support_staff > 1 else ''}")
    return {
        "counters_needed": counters_needed,
        "total_counters": total_counters,
        "employees_needed": employees_needed,
        "cashiers": cashiers,
        "floor_staff": floor_staff,
        "support_staff": support_staff,
        "breakdown": " + ".join(parts),
        "reason": reason,
    }


def _festival_peak_staffing(entry: Dict[str, Any]) -> Dict[str, Any]:
    tier = _infer_tier(entry["name"])
    start_d = date.fromisoformat(entry["start_iso"])
    is_weekend = start_d.weekday() in (5, 6)
    if tier == "mega":
        return _build_staffing(4, 10, f"{entry['short_name']} Peak Rush")
    if tier == "high":
        return _build_staffing(4, 10 if is_weekend else 9, f"{entry['short_name']} Festive Surge")
    return _build_staffing(4 if is_weekend else 3, 8 if is_weekend else 7, f"{entry['short_name']} Occasion Demand")


def _today_staffing(today: date, primary: Dict[str, Any], is_today: bool) -> Dict[str, Any]:
    is_weekend = today.weekday() in (5, 6)
    tier = _infer_tier(primary["name"])
    days_until = primary["days_until"]
    if is_today:
        return _festival_peak_staffing(primary)
    if days_until == 1:
        if tier == "mega":
            return _build_staffing(4, 9, f"{primary['short_name']} Eve Rush")
        if tier == "high":
            return _build_staffing(4, 8, f"{primary['short_name']} Eve Prep")
        return _build_staffing(4 if is_weekend else 3, 8 if is_weekend else 7, f"{primary['short_name']} Eve Prep")
    if days_until <= 5:
        if tier == "mega":
            return _build_staffing(4, 8, f"Pre-{primary['short_name']} Prep ({days_until}d out)")
        if tier == "high":
            return _build_staffing(4 if is_weekend else 3, 8 if is_weekend else 7, f"Pre-{primary['short_name']} Prep ({days_until}d out)")
        return _build_staffing(3, 7 if is_weekend else 6, f"Pre-{primary['short_name']} Prep ({days_until}d out)")
    return _build_staffing(3 if is_weekend else 2, 6 if is_weekend else 5, "Weekend Baseline Traffic" if is_weekend else "Standard Weekday Baseline")


def get_realtime_calendar_context(now: Optional[datetime] = None) -> Dict[str, Any]:
    now_dt = now or datetime.now()
    today = now_dt.date()
    ritu = get_active_ritu(today)

    today_festival = None
    upcoming: List[Dict[str, Any]] = []

    for f in FESTIVALS:
        start_d = date.fromisoformat(f["start"])
        end_d = date.fromisoformat(f["end"])
        diff = (start_d - today).days
        dates_label = (
            _format_short_date(start_d)
            if start_d == end_d
            else f"{_format_short_date(start_d)}–{_format_short_date(end_d)}"
        )
        entry = {
            "name": f["name"],
            "short_name": f["short_name"],
            "dates": dates_label,
            "start_iso": f["start"],
            "days_until": max(0, diff),
            "demand_items": f["demand_items"],
        }
        if start_d <= today <= end_d and today_festival is None:
            today_festival = entry
        elif start_d > today:
            upcoming.append(entry)

    if not upcoming:
        f = FESTIVALS[0]
        upcoming.append({
            "name": f["name"],
            "short_name": f["short_name"],
            "dates": f["start"],
            "start_iso": f["start"],
            "days_until": 0,
            "demand_items": f["demand_items"],
        })

    primary = today_festival or upcoming[0]
    peak_staffing = _festival_peak_staffing(primary)
    today_staffing = _today_staffing(today, primary, today_festival is not None)
    active_festival_label = (
        f"{today_festival['short_name']} (Today)"
        if today_festival
        else f"Pre-{primary['short_name']} Prep ({primary['dates']})"
    )

    return {
        "current_date": f"{today.day:02d} {today.strftime('%b %Y')}",
        "formatted_date": f"{today.strftime('%A')}, {today.day:02d} {today.strftime('%b %Y')}",
        "current_date_iso": today.isoformat(),
        "current_season": ritu["name"],
        "temp_range": ritu["temp_range"],
        "retail_shift": ritu["retail_shift"],
        "today_festival": today_festival,
        "primary_festival": primary,
        "upcoming_festivals": upcoming[:3],
        "today_staffing": today_staffing,
        "peak_staffing": peak_staffing,
        "active_festival_label": active_festival_label,
        "target_festival_display": f"{primary['short_name']} ({primary['dates']})",
    }
