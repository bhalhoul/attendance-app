"""Audit log / live activity feed: one JSON line per real event (state/events/YYYY-MM-DD.jsonl)."""
from __future__ import annotations

from .store import append_jsonl, now_iso, state_dir


def log(kind: str, actor: str, message: str, **data) -> dict:
    rec = {"at": now_iso(), "kind": kind, "actor": actor, "message": message, **data}
    append_jsonl(state_dir("events") / f"{rec['at'][:10]}.jsonl", rec)
    return rec


def read_day(day: str) -> list[dict]:
    import json
    p = state_dir("events") / f"{day}.jsonl"
    return [json.loads(l) for l in p.read_text(encoding="utf-8").splitlines()] if p.exists() else []
