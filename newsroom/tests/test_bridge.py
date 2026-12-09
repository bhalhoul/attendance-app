"""Tests for the pipeline <-> office board bridge (offline)."""
import json
from datetime import datetime, timezone

from bridge.board import export, read_decisions
from intake.from_search import run as search_run
from tests_paths import DESKS, FIX

NOW = datetime(2026, 11, 23, 12, 0, 0, tzinfo=timezone.utc)


def make_raw(tmp_path):
    s = search_run("morocco", FIX / "search_sample.json", tmp_path / "data", DESKS, now=NOW)
    return tmp_path / "data" / "raw" / "2026-11-23", s


def test_export_writes_one_card_per_kept_item_and_a_run_summary(tmp_path):
    raw, s = make_raw(tmp_path)
    run = export(raw, tmp_path / "board", "2026-11-23", now=NOW)
    cards = [json.loads(p.read_text()) for p in (tmp_path / "board" / "news").glob("*.json")]
    assert run["total"] == len(cards) == s["items"] == 5
    assert run["counts"]["morocco"] == 5 and run["counts"]["sports"] == 0
    assert all("date_only" not in c["flags"] for c in cards)          # normal for search, not shown
    assert any("stale" in c["flags"] for c in cards)
    linked = [c for c in cards if c["linked"]]
    assert len(linked) == 2                                            # the copied wire story stays linked
    assert json.loads((tmp_path / "board" / "runs" / "latest.json").read_text())["source"] == "Parallel Search"


def test_decisions_are_read_and_unknown_values_reported(tmp_path):
    raw, _ = make_raw(tmp_path)
    export(raw, tmp_path / "board", "2026-11-23", now=NOW)
    ids = sorted(p.stem for p in (tmp_path / "board" / "news").glob("*.json"))
    d = tmp_path / "saved" / "decisions"
    d.mkdir(parents=True)
    (d / f"{ids[0]}.json").write_text(json.dumps({"decision": "candidate", "at": "2026-11-23T13:00:00Z"}))
    (d / f"{ids[1]}.json").write_text(json.dumps({"id": ids[1], "data": {"decision": "rejected"}}))
    (d / f"{ids[2]}.json").write_text(json.dumps({"decision": "maybe"}))
    (d / "raw_ffffffffffffffff.json").write_text(json.dumps({"decision": "candidate"}))
    got, problems = read_decisions(tmp_path / "saved", set(ids))
    assert got == {ids[0]: {"decision": "candidate", "at": "2026-11-23T13:00:00Z"}, ids[1]: {"decision": "rejected", "at": None}}
    assert len(problems) == 2
