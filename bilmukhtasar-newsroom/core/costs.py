"""Cost ledger and budget checks. Paid tools are refused before they run when a limit would be passed."""
from __future__ import annotations

import json

from . import events
from .config import load
from .store import append_jsonl, now_iso, state_dir

# approximate public prices, used only for estimates (verify against invoices)
PRICES = {"elevenlabs_char": 0.00018, "parallel_search": 0.0, "claude_sample": 0.0, "ffmpeg": 0.0, "remotion": 0.0}


class BudgetExceeded(Exception):
    pass


def spent_today(day: str | None = None) -> dict:
    day = day or now_iso()[:10]
    p = state_dir("costs") / f"{day}.jsonl"
    tot = {"usd": 0.0, "elevenlabs_chars": 0}
    if p.exists():
        for l in p.read_text(encoding="utf-8").splitlines():
            r = json.loads(l)
            tot["usd"] += r.get("usd", 0.0)
            if r["tool"].startswith("elevenlabs"):
                tot["elevenlabs_chars"] += r.get("units", 0)
    return tot


def check(tool: str, units: int, remaining_quota: int | None = None) -> float:
    b = load("budget")
    usd = units * PRICES.get(f"{tool}_char" if tool == "elevenlabs" else tool, 0.0)
    if spent_today()["usd"] + usd > b["daily_usd"]:
        raise BudgetExceeded(f"الميزانية اليومية {b['daily_usd']}$ ستُتجاوز")
    if tool == "elevenlabs":
        if remaining_quota is None:
            raise BudgetExceeded("رصيد ElevenLabs غير معروف: افحصه أولًا (account_get_usage)")
        if remaining_quota - units < b["elevenlabs_min_reserve"]:
            raise BudgetExceeded(f"رصيد ElevenLabs ({remaining_quota}) لا يكفي مع الاحتياطي {b['elevenlabs_min_reserve']}")
    return usd


def record(tool: str, units: int, unit: str, news_id: str | None = None, job_id: str | None = None, note: str = "") -> dict:
    usd = round(units * PRICES.get(f"{tool}_char" if tool == "elevenlabs" else tool, 0.0), 4)
    rec = {"at": now_iso(), "tool": tool, "units": units, "unit": unit, "usd": usd, "news_id": news_id, "job_id": job_id, "note": note}
    append_jsonl(state_dir("costs") / f"{rec['at'][:10]}.jsonl", rec)
    events.log("cost", tool, f"{units} {unit} ≈ {usd}$", news_id=news_id)
    return rec
