"""Settings in config/*.json (budgets, publishing policy, schedules). Edited by the manager only."""
from __future__ import annotations

from .store import ROOT, read_json

DEFAULTS = {
    "publishing": {"enabled": False, "publisher": "short-videos session (single-publisher rule)",
                   "handoff_dir": "short-videos/office/ready", "auto_publish": False},
    "budget": {"daily_usd": 3.0, "monthly_usd": 60.0, "elevenlabs_chars_month": 0, "elevenlabs_min_reserve": 1500,
               "ai_usd_day": 2.0, "videos_per_day": 4, "cards_per_day": 20, "max_concurrent_agents": 3},
    "schedule": {"monitor_minutes": 15, "trends_minutes": 30, "viral_minutes": 30, "morning_report": "08:30",
                 "evening_report": "21:30", "timezone": "Europe/Madrid"},
}


def load(name: str) -> dict:
    return {**DEFAULTS.get(name, {}), **(read_json(ROOT / "config" / f"{name}.json", {}) or {})}
