import os
import json
import logging
from pathlib import Path
from typing import Dict, Any, List, Optional
import httpx

logger = logging.getLogger("retaileye.gemini_service")

# Helper to read .env if python-dotenv is not installed
def load_env_file():
    env_path = Path(__file__).resolve().parent.parent / ".env"
    if env_path.is_file():
        with open(env_path, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith("#") and "=" in line:
                    k, v = line.split("=", 1)
                    k, v = k.strip(), v.strip().strip("'\"")
                    if k not in os.environ:
                        os.environ[k] = v

load_env_file()

class GeminiAIService:
    def __init__(self):
        self.api_key = os.getenv("GEMINI_API_KEY", "")
        self.model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
        self.api_url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent"
        self._cached_recommendations = None
        self._cached_recommendations_date = None
        self._cached_db_insight = None
        self._cached_db_insight_date = None

    def is_configured(self) -> bool:
        return bool(self.api_key and not self.api_key.startswith("YOUR_"))

    def set_api_key(self, key: str, model: Optional[str] = None):
        self.api_key = key.strip()
        if model:
            self.model = model.strip()
        self.api_url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent"
        # Save to .env
        env_path = Path(__file__).resolve().parent.parent / ".env"
        with open(env_path, "w", encoding="utf-8") as f:
            f.write(f"GEMINI_API_KEY={self.api_key}\nGEMINI_MODEL={self.model}\n")

    def _call_gemini(self, prompt: str, temperature: float = 0.2) -> str:
        if not self.is_configured():
            raise RuntimeError("Gemini API Key is not configured")

        models_to_try = [self.model, "gemini-2.5-flash-lite", "gemini-2.5-pro"]
        # Remove duplicates while preserving order
        unique_models = []
        for m in models_to_try:
            if m not in unique_models:
                unique_models.append(m)

        last_error = None
        for current_model in unique_models:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{current_model}:generateContent?key={self.api_key}"
            payload = {
                "contents": [
                    {
                        "parts": [{"text": prompt}]
                    }
                ],
                "generationConfig": {
                    "temperature": temperature,
                    "responseMimeType": "application/json"
                }
            }

            try:
                with httpx.Client(timeout=45.0) as client:
                    resp = client.post(url, json=payload)
                    if resp.status_code == 200:
                        data = resp.json()
                        candidates = data.get("candidates", [])
                        if candidates:
                            text = candidates[0].get("content", {}).get("parts", [{}])[0].get("text", "")
                            return text
                    logger.warning(f"Model {current_model} returned {resp.status_code}: {resp.text[:150]}, trying fallback...")
                    last_error = f"Status {resp.status_code}: {resp.text[:150]}"
            except Exception as exc:
                logger.warning(f"Model {current_model} call failed: {exc}, trying fallback...")
                last_error = str(exc)

        raise RuntimeError(f"All Gemini models failed. Last error: {last_error}")

    def get_context_summary(self) -> Dict[str, Any]:
        """Aggregate real metrics from the 3 CSV tables to supply to Gemini."""
        from .csv_service import CSVDatabaseService
        csv_service = CSVDatabaseService()

        # 1. Inventory data
        inv_rows = csv_service.read_table("inventory_insights")
        low_stock_items = [r for r in inv_rows if r.get("restock_alert") == "YES" or int(r.get("stock_level", 100)) <= 5]
        slow_movers = [r for r in inv_rows if int(r.get("quantity_sold", 0)) <= 2 and int(r.get("stock_level", 0)) > 15]

        # 2. Shopper analytics
        shopper_rows = csv_service.read_table("shopper_analytics")
        recent_shoppers = shopper_rows[:50] if shopper_rows else []
        avg_dwell = sum(float(r.get("avg_dwell_time_mins", 5)) for r in recent_shoppers) / max(len(recent_shoppers), 1)
        high_density_zones = list(set(r.get("zone") for r in recent_shoppers if r.get("crowd_density") == "HIGH"))

        # 3. Queue monitoring
        queue_rows = csv_service.read_table("queue_monitoring")
        recent_queues = queue_rows[:30] if queue_rows else []
        bottlenecks = [r.get("counter_name") for r in recent_queues if r.get("bottleneck_alert") == "YES"]

        from .calendar_context import get_realtime_calendar_context
        cal = get_realtime_calendar_context()

        return {
            "current_date": cal["current_date"],
            "formatted_date": cal["formatted_date"],
            "current_date_iso": cal["current_date_iso"],
            "current_season": cal["current_season"],
            "temp_range": cal["temp_range"],
            "retail_shift": cal["retail_shift"],
            "primary_festival": cal["primary_festival"],
            "target_festival_display": cal["target_festival_display"],
            "upcoming_festivals": cal["upcoming_festivals"],
            "today_staffing": cal["today_staffing"],
            "peak_staffing": cal["peak_staffing"],
            "low_stock_samples": low_stock_items[:5],
            "slow_moving_samples": slow_movers[:5],
            "avg_dwell_mins": round(avg_dwell, 1),
            "high_density_zones": high_density_zones,
            "queue_bottlenecks": list(set(bottlenecks))
        }

    def generate_recommendations(self, force_refresh: bool = False) -> List[Dict[str, Any]]:
        """Generate dynamic, intelligent store recommendations using Gemini."""
        context = self.get_context_summary()
        today_iso = context["current_date_iso"]
        if not force_refresh and self._cached_recommendations and self._cached_recommendations_date == today_iso:
            return self._cached_recommendations

        primary = context["primary_festival"]

        prompt = f"""
You are the Chief AI Retail Merchandiser and Business Intelligence Engine for a supermarket in Lucknow, India.
Analyze the following real-time store feed data and generate exactly 5 actionable, high-priority business recommendations for the store owner.

Current Store Data Context:
- Date: {context['current_date']} ({context['formatted_date']})
- Season / Weather: {context['current_season']}
- Upcoming Festivals: {json.dumps(context['upcoming_festivals'])}
- Today's Capacity Requirement: {context['today_staffing']['counters_needed']} of 4 counters, {context['today_staffing']['employees_needed']} employees ({context['today_staffing']['breakdown']}) due to {context['today_staffing']['reason']}
- Peak Occasion Requirement ({primary['short_name']} on {primary['dates']}): {context['peak_staffing']['counters_needed']} of 4 counters, {context['peak_staffing']['employees_needed']} employees ({context['peak_staffing']['breakdown']})
- Low Stock Alerts in Store: {json.dumps(context['low_stock_samples'])}
- Slow Moving Items with Excess Stock: {json.dumps(context['slow_moving_samples'])}
- Shopper Dwell Time: {context['avg_dwell_mins']} mins
- Congested Shelf Zones: {json.dumps(context['high_density_zones'])}
- Queue Bottlenecks: {json.dumps(context['queue_bottlenecks'])}

Requirements for Output:
Return a JSON array containing exactly 5 recommendation objects. Each object MUST strictly adhere to this JSON structure:
{{
  "id": "rec_<unique_short_id>",
  "category": "inventory_restock" | "clearance_discount" | "counter_queue" | "staffing" | "shelf_congestion",
  "categoryLabel": "Human friendly category name",
  "title": "Clear action-oriented title",
  "urgency": "critical" | "high" | "moderate",
  "urgencyLabel": "Urgency label string",
  "status": "pending",
  "timestamp": "Just now",
  "summary": "1-2 sentence executive summary with specific numbers",
  "details": {{
    "targetFestival": "Festival or season driving this recommendation",
    "seasonWeather": "e.g. Hemant Ritu (Pre-Winter)",
    "cameraSource": "Camera 1, 2, or 3 zone",
    "countersNeeded": "e.g. 3 of 4 Counters today • 4 of 4 Counters on peak day",
    "employeesNeeded": "e.g. 7 Employees (3 Cashiers + 3 Floor Staff + 1 Runner)",
    "occasionSummary": "Explicit sentence stating on which date, due to which occasion, how many counters and employees are needed",
    "currentStock": "Description of current stock or state",
    "burnRate": "Units per hour/day",
    "timeToEmpty": "Hours or days until stockout or expiry",
    "evidence": "Data-backed evidence from camera footfall and purchase logs",
    "reasonJustification": "Cultural, seasonal, and behavioral justification for why this recommendation is necessary",
    "recommendedAction": "Exact step 1, 2, 3 directive for store staff",
    "financialBreakdown": {{
      "costPricePerUnit": "₹XX CP",
      "mrpPerUnit": "₹XX MRP",
      "discountProvided": "XX% (or N/A for restock)",
      "discountedSellingPrice": "₹XX (or N/A)",
      "profitPerUnit": "₹XX margin",
      "totalBatchProfit": "₹XX or order cost",
      "riskOfInaction": "Quantified dead inventory loss or lost revenue if not acted upon"
    }}
  }}
}}

Make sure:
1. One recommendation is an urgent restock tailored to the next upcoming festival ({primary['name']} on {primary['dates']}) and {context['current_season']} demand ({primary['demand_items']}).
2. One recommendation is a clearance discount on slow-moving / perishable items (e.g., Kaju Katli / Soan Papdi) calculating exact CP, MRP, discount %, and dead stock loss prevention, with expiry dates relative to {context['current_date']}.
3. One recommendation is checkout counter & queue optimization stating the exact number of counters and employees needed on {context['formatted_date']} and on {primary['dates']} ({primary['short_name']}).
4. One recommendation is staffing allocation explicitly specifying the exact number of employees and counters needed due to {primary['name']} ({primary['dates']}).
5. All currency values must be in Indian Rupees (₹), and all dates/festivals must strictly match {context['current_date']} and the upcoming festivals listed above (do NOT reference past dates or wrong months).
"""

        try:
            response_text = self._call_gemini(prompt)
            data = json.loads(response_text)
            if isinstance(data, dict) and "recommendations" in data:
                data = data["recommendations"]
            if isinstance(data, list) and len(data) > 0:
                self._cached_recommendations = data
                self._cached_recommendations_date = today_iso
                return data
        except Exception as e:
            logger.error(f"Failed to generate recommendations from Gemini: {e}")
            if self._cached_recommendations and self._cached_recommendations_date == today_iso:
                return self._cached_recommendations

        # Fallback to real-time date-aware structured data if API temporarily unavailable
        from .seed_recommendations import get_fallback_recommendations
        return get_fallback_recommendations()

    def generate_database_time_series_insight(self) -> Dict[str, Any]:
        """Generate a dynamic time-series ML insight narrative for the Database banner."""
        context = self.get_context_summary()
        today_iso = context["current_date_iso"]
        if self._cached_db_insight and self._cached_db_insight_date == today_iso:
            return self._cached_db_insight

        target_fest = context["target_festival_display"]
        primary = context["primary_festival"]
        fallback_banner = (
            f"By analyzing the Date, Time, and Festival columns across these camera tables as of {context['current_date']}, "
            f"our machine learning pipeline forecasts a surge ahead of {target_fest} for {primary['demand_items']}, "
            f"alongside peak evening checkout lines exceeding 4 shoppers. Restock recommendations and cashier allocations "
            f"have been automatically fed into your Shopper Analytics, Inventory Insights, and Queue Monitoring dashboards."
        )

        prompt = f"""
You are the AI Time-Series Forecaster for RetailEye.
Write a concise, high-impact 2-sentence machine learning insight banner for the top of the Database page.
Context:
- Current Date: {context['current_date']}
- Current Season: {context['current_season']}
- Upcoming Festival: {target_fest}
- High-Demand Items: {primary['demand_items']}
- Analyzed Cameras: Camera 1, 2, and 3
- Data ingested: Date, Time, Festival, Product, Quantity Sold, Queue Length

Return JSON with keys:
{{
  "upcoming_festival": "{target_fest}",
  "banner_text": "{fallback_banner}"
}}
"""
        try:
            resp = self._call_gemini(prompt)
            data = json.loads(resp)
            self._cached_db_insight = data
            self._cached_db_insight_date = today_iso
            return data
        except Exception as e:
            logger.error(f"Database insight generation failed: {e}")
            return {
                "upcoming_festival": target_fest,
                "banner_text": fallback_banner
            }

gemini_ai = GeminiAIService()
