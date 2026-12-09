"""Move news between the pipeline and the office page's database.

The office page (office/index.html, published as a claude.ai Artifact) keeps three collections:

    news/<raw id>        one card per intake item, written here (export) and uploaded by Claude
    runs/latest          when the board was last filled and how many items each desk has
    decisions/<raw id>   the editor's choice made in the office: "candidate" or "rejected"

Export:    python -m bridge.board export --raw ../data/raw/2026-12-09 --out ../data/board/2026-12-09
           -> one JSON file per document, ready for an ArtifactData batch (file_path per entry)
Decisions: python -m bridge.board decisions --in <dir saved by ArtifactData list out_dir> --out ../data/decisions/2026-12-09.json
"""
from __future__ import annotations

import argparse
import json
import sys
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

DESKS = ("morocco", "spain_ceuta", "world", "sports", "economy")
DECISIONS = ("candidate", "rejected")
SHOWN_FLAGS = ("no_date", "stale", "future_date", "no_summary")   # date_only is normal for search items


def load_items(raw_dir: Path) -> list[dict]:
    items: list[dict] = []
    for f in sorted(raw_dir.glob("*.json")):
        if f.name.endswith("-duplicates.json") or f.name.startswith("duplicates-"):
            continue
        data = json.loads(f.read_text(encoding="utf-8"))
        if isinstance(data, list):
            items.extend(data)
    return items


def to_card(item: dict, day: str, tr: dict | None = None) -> dict:
    tr = tr or {}
    title_ar = (tr.get("title_ar") or "").strip() or (item["title"] if item["language"] == "ar" else "")
    summary_ar = (tr.get("summary_ar") or "").strip() or ((item.get("summary") or "") if item["language"] == "ar" else "")
    return {
        "title_ar": title_ar[:300], "summary_ar": summary_ar[:400],
        "id": item["id"], "day": day, "desk": item["desk"], "title": item["title"][:300],
        "summary": (item.get("summary") or "")[:400], "source": item["source_name"], "url": item["url"],
        "published": item.get("published_at") or item.get("published_at_raw"), "language": item["language"],
        "flags": [f for f in item.get("flags", []) if f in SHOWN_FLAGS],
        "linked": list(item.get("same_title_as", [])), "origin": item.get("origin", "rss"),
    }


def load_translations(path: Path | None) -> dict:
    """{raw id: {title_ar, summary_ar}} written by Claude (the newsroom shows everything in Arabic)."""
    if not path:
        return {}
    data = json.loads(path.read_text(encoding="utf-8"))
    return {k: v for k, v in data.items() if k.startswith("raw_") and isinstance(v, dict)}


def export(raw_dir: Path, out_dir: Path, day: str, now: datetime | None = None, translations: Path | None = None) -> dict:
    now = now or datetime.now(timezone.utc)
    tr = load_translations(translations)
    items = [i for i in load_items(raw_dir) if i.get("desk") in DESKS and not i.get("duplicate_of")]
    seen, cards = set(), []
    for i in items:                                  # the same article can surface on two desks: keep the first
        if i["id"] in seen:
            continue
        seen.add(i["id"])
        cards.append(to_card(i, day, tr.get(i["id"])))
    (out_dir / "news").mkdir(parents=True, exist_ok=True)
    (out_dir / "runs").mkdir(parents=True, exist_ok=True)
    for c in cards:
        (out_dir / "news" / f"{c['id']}.json").write_text(json.dumps(c, ensure_ascii=False, indent=1), encoding="utf-8")
    counts = Counter(c["desk"] for c in cards)
    run = {"day": day, "at": now.strftime("%Y-%m-%dT%H:%M:%SZ"), "total": len(cards),
           "counts": {d: counts.get(d, 0) for d in DESKS}, "source": "Parallel Search",
           "untranslated": [c["id"] for c in cards if not c["title_ar"]]}
    (out_dir / "runs" / "latest.json").write_text(json.dumps(run, ensure_ascii=False, indent=1), encoding="utf-8")
    return run


def read_decisions(in_dir: Path, known_ids: set[str] | None = None) -> tuple[dict, list[str]]:
    """Read decision documents saved by ArtifactData (one JSON file per document).
    Returns ({id: {decision, at}}, problems). Unknown values are reported, never guessed."""
    out, problems = {}, []
    for f in sorted(in_dir.rglob("*.json")):
        try:
            doc = json.loads(f.read_text(encoding="utf-8"))
        except ValueError as e:
            problems.append(f"{f.name}: not JSON ({e})")
            continue
        body = doc.get("data", doc) if isinstance(doc, dict) else {}
        doc_id = (doc.get("id") if isinstance(doc, dict) else None) or f.stem
        decision = body.get("decision")
        if decision not in DECISIONS:
            problems.append(f"{doc_id}: unknown decision {decision!r}")
            continue
        if known_ids is not None and doc_id not in known_ids:
            problems.append(f"{doc_id}: not on today's board")
            continue
        out[doc_id] = {"decision": decision, "at": body.get("at")}
    return out, problems


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="Newsroom <-> office board bridge")
    sub = ap.add_subparsers(dest="cmd", required=True)
    e = sub.add_parser("export"); e.add_argument("--raw", type=Path, required=True); e.add_argument("--out", type=Path, required=True)
    e.add_argument("--day", default=None)
    e.add_argument("--translations", type=Path, default=None, help="JSON {raw id: {title_ar, summary_ar}}")
    d = sub.add_parser("decisions"); d.add_argument("--in", dest="inp", type=Path, required=True); d.add_argument("--out", type=Path, required=True)
    d.add_argument("--board", type=Path, default=None, help="board export dir, to reject ids that are not on it")
    a = ap.parse_args(argv)
    if a.cmd == "export":
        print(json.dumps(export(a.raw, a.out, a.day or a.raw.name, translations=a.translations), ensure_ascii=False, indent=1))
        return 0
    known = {p.stem for p in (a.board / "news").glob("*.json")} if a.board else None
    decisions, problems = read_decisions(a.inp, known)
    a.out.parent.mkdir(parents=True, exist_ok=True)
    a.out.write_text(json.dumps(decisions, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps({"decisions": len(decisions), "candidates": sum(v["decision"] == "candidate" for v in decisions.values()),
                      "problems": problems}, ensure_ascii=False, indent=1))
    return 0


if __name__ == "__main__":
    sys.exit(main())
