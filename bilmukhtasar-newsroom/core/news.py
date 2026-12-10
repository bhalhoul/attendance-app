"""News records (one JSON file per story) and guarded state changes."""
from __future__ import annotations

import re
from difflib import SequenceMatcher
from urllib.parse import urlsplit

from . import events
from .states import STATES, TERMINAL, TRANSITIONS
from .store import now_iso, read_json, slug, state_dir, write_json


class WorkflowError(Exception):
    pass


def _path(news_id: str):
    return state_dir("news") / f"{news_id}.json"


def get(news_id: str) -> dict:
    rec = read_json(_path(news_id))
    if rec is None:
        raise WorkflowError(f"unknown news id {news_id}")
    return rec


def all_news() -> list[dict]:
    return [read_json(p) for p in sorted(state_dir("news").glob("BM-*.json"))]


def save(rec: dict) -> dict:
    rec["updated_at"] = now_iso()
    write_json(_path(rec["id"]), rec)
    return rec


def _norm_title(t: str) -> str:
    t = re.sub(r"[ً-ٰٟـ]", "", t.lower())
    t = re.sub("[إأآ]", "ا", t).replace("ة", "ه").replace("ى", "ي")
    return re.sub(r"\W+", " ", t).strip()


def find_duplicate(title: str, urls: list[str]) -> dict | None:
    """Same canonical source URL, or a near-identical title in the last records → same story."""
    canon = {u.split("?")[0].rstrip("/").lower() for u in urls}
    nt = _norm_title(title)
    for rec in all_news():
        if rec["status"] in ("REJECTED", "EXPIRED"):
            continue
        if canon & {s["url"].split("?")[0].rstrip("/").lower() for s in rec["sources"]}:
            return rec
        if SequenceMatcher(None, nt, _norm_title(rec["title"])).ratio() >= 0.85:
            return rec
    return None


def create(*, title: str, category: str, sources: list[dict], discovered_by: str,
           event_time: str | None = None, original_published: str | None = None, demo: bool = False) -> dict:
    """sources: [{name, url, published, owner?}] — at least one, each with a URL. Returns the existing
    record instead of creating a duplicate."""
    if not sources or not all(s.get("url") for s in sources):
        raise WorkflowError("a story needs at least one source with a URL")
    dup = find_duplicate(title, [s["url"] for s in sources])
    if dup:
        events.log("duplicate", discovered_by, f"خبر مكرر لم يُنشأ: {title}", news_id=dup["id"])
        return dup
    day = now_iso()[:10].replace("-", "")
    n = len(list(state_dir("news").glob(f"BM-{day}-*.json"))) + 1
    rec = {
        "id": f"BM-{day}-{n:03d}", "demo": demo, "title": title, "category": category,
        "sources": sources, "event_time": event_time, "original_published": original_published,
        "discovered_at": now_iso(), "discovered_by": discovered_by,
        "status": "DISCOVERED", "owner": discovered_by,
        "viral": None, "verification": {"level": "under_review", "checked_at": None, "independent_sources": 0,
                                         "evidence": [], "unconfirmed": [], "checked_by": None},
        "decision": None, "content": {}, "visuals": [], "files": [], "qc": None,
        "approval": None, "schedule": None, "publish": {"status": "not_published", "links": []},
        "performance": None, "cost": {"usd": 0.0, "items": []},
        "history": [{"at": now_iso(), "status": "DISCOVERED", "by": discovered_by, "note": "اكتشاف"}],
        "slug": slug(title),
    }
    save(rec)
    events.log("news.discovered", discovered_by, title, news_id=rec["id"], demo=demo)
    return rec


def independent_sources(rec: dict) -> int:
    """Distinct owners (or domains when the owner is unknown), excluding sources marked as copies."""
    owners = set()
    for s in rec["sources"]:
        if s.get("copy_of"):
            continue
        owners.add((s.get("owner") or urlsplit(s["url"]).hostname or "").lower().removeprefix("www."))
    return len(owners)


def _guard(rec: dict, to: str, by: str) -> None:
    v = rec["verification"]
    if to == "VERIFIED":
        if v["level"] != "confirmed":
            raise WorkflowError("لا يُعتمد خبر غير مؤكد (verification.level != confirmed)")
        if independent_sources(rec) < 2:
            raise WorkflowError("يحتاج مصدرين مستقلين على الأقل")
    if to == "APPROVED_FOR_PRODUCTION":
        if by != "EMP-01":
            raise WorkflowError("قرار الإنتاج لرئيس التحرير فقط")
        if not rec.get("viral"):
            raise WorkflowError("يحتاج تقييم فرصة الانتشار قبل قرار الإنتاج")
    if to == "WAITING_APPROVAL":
        if not rec.get("qc") or rec["qc"].get("result") != "pass":
            raise WorkflowError("لا ينتقل للموافقة دون تقرير جودة ناجح")
    if to == "SCHEDULED":
        if not rec.get("approval") or rec["approval"].get("by") != "MANAGER" or rec["approval"].get("decision") != "approved":
            raise WorkflowError("الجدولة تحتاج موافقة المدير العام المسجلة")
    if to == "PUBLISHING":
        from .config import load
        pol = load("publishing")
        if not pol.get("enabled"):
            raise WorkflowError("النشر معطّل في هذا النظام (قاعدة الناشر الواحد). يُسلَّم للجلسة الناشرة.")
    if to == "PUBLISHED":
        if not rec["publish"].get("links"):
            raise WorkflowError("لا يُعتبر منشورًا دون رابط أو معرّف تؤكده المنصة")


def advance(news_id: str, to: str, by: str, note: str = "", **updates) -> dict:
    rec = get(news_id)
    if to not in STATES:
        raise WorkflowError(f"unknown state {to}")
    cur = rec["status"]
    if cur in TERMINAL:
        raise WorkflowError(f"{news_id} في حالة نهائية {cur}")
    if to not in TRANSITIONS[cur]:
        raise WorkflowError(f"انتقال غير مسموح: {cur} → {to}")
    for k, val in updates.items():
        rec[k] = val
    _guard(rec, to, by)
    rec["status"], rec["owner"] = to, by
    rec["history"].append({"at": now_iso(), "status": to, "by": by, "note": note})
    save(rec)
    events.log("news.state", by, f"{cur} → {to}" + (f" · {note}" if note else ""), news_id=news_id, title=rec["title"])
    return rec
