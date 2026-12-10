"""Core workflow tests. All stories here are DEMO data on .test domains."""
from datetime import datetime, timedelta, timezone
import pytest

S1 = {"name": "DEMO Source A", "url": "https://a.test/n/1", "published": "2026-12-10", "owner": "Group A"}
S2 = {"name": "DEMO Source B", "url": "https://b.test/n/9", "published": "2026-12-10", "owner": "Group B"}
S2_SAME_OWNER = {"name": "DEMO Source A2", "url": "https://a2.test/x", "published": "2026-12-10", "owner": "Group A"}


def make(nr, title="[DEMO] خبر تجريبي عن قرار حكومي"):
    return nr.news.create(title=title, category="spain", sources=[S1], discovered_by="EMP-03", demo=True)


def test_ids_and_duplicates(nr):
    a = make(nr)
    assert a["id"].startswith("BM-") and a["demo"] is True
    assert make(nr, "[DEMO] خبرٌ تجريبيٌ عن قرارٍ حكومي")["id"] == a["id"]           # same story, diacritics differ
    b = nr.news.create(title="[DEMO] موضوع آخر تمامًا", category="sports", sources=[S1], discovered_by="EMP-04", demo=True)
    assert b["id"] == a["id"]                                                         # same source URL


def test_cannot_skip_verification_or_verify_with_copies(nr):
    a = make(nr)
    with pytest.raises(nr.news.WorkflowError):
        nr.news.advance(a["id"], "APPROVED_FOR_PRODUCTION", "EMP-01")                # skipping states
    nr.news.advance(a["id"], "ANALYZING", "EMP-06")
    nr.news.advance(a["id"], "VERIFYING", "EMP-07")
    rec = nr.news.get(a["id"]); rec["verification"]["level"] = "confirmed"; rec["sources"].append(S2_SAME_OWNER); nr.news.save(rec)
    with pytest.raises(nr.news.WorkflowError, match="مصدرين"):
        nr.news.advance(a["id"], "VERIFIED", "EMP-07")                                # two outlets, one owner
    rec = nr.news.get(a["id"]); rec["sources"].append(S2); nr.news.save(rec)
    assert nr.news.advance(a["id"], "VERIFIED", "EMP-07")["status"] == "VERIFIED"


def test_only_chief_approves_production_and_needs_score(nr):
    a = make(nr)
    for to, by in (("ANALYZING", "EMP-06"), ("VERIFYING", "EMP-07")):
        nr.news.advance(a["id"], to, by)
    rec = nr.news.get(a["id"]); rec["verification"]["level"] = "confirmed"; rec["sources"].append(S2); nr.news.save(rec)
    nr.news.advance(a["id"], "VERIFIED", "EMP-07")
    with pytest.raises(nr.news.WorkflowError, match="رئيس التحرير"):
        nr.news.advance(a["id"], "APPROVED_FOR_PRODUCTION", "EMP-08")
    with pytest.raises(nr.news.WorkflowError, match="تقييم"):
        nr.news.advance(a["id"], "APPROVED_FOR_PRODUCTION", "EMP-01")
    v = nr.scoring.score({"freshness": {"value": 1, "evidence": "اليوم"}})
    assert nr.news.advance(a["id"], "APPROVED_FOR_PRODUCTION", "EMP-01", viral=v)["status"] == "APPROVED_FOR_PRODUCTION"


def full_to_qc(nr):
    a = make(nr)
    for to, by in (("ANALYZING", "EMP-06"), ("VERIFYING", "EMP-07")):
        nr.news.advance(a["id"], to, by)
    rec = nr.news.get(a["id"]); rec["verification"]["level"] = "confirmed"; rec["sources"].append(S2); nr.news.save(rec)
    nr.news.advance(a["id"], "VERIFIED", "EMP-07")
    nr.news.advance(a["id"], "APPROVED_FOR_PRODUCTION", "EMP-01", viral=nr.scoring.score({}))
    for to, by in (("WRITING", "EMP-08"), ("DESIGNING", "EMP-10"), ("QUALITY_CHECK", "EMP-10")):
        nr.news.advance(a["id"], to, by)
    return a


def test_no_approval_without_qc_and_no_schedule_without_manager(nr):
    a = full_to_qc(nr)
    with pytest.raises(nr.news.WorkflowError, match="جودة"):
        nr.news.advance(a["id"], "WAITING_APPROVAL", "EMP-14")
    nr.news.advance(a["id"], "WAITING_APPROVAL", "EMP-14", qc={"result": "pass", "checks": []})
    with pytest.raises(nr.news.WorkflowError, match="المدير"):
        nr.news.advance(a["id"], "SCHEDULED", "EMP-15")
    nr.news.advance(a["id"], "SCHEDULED", "EMP-15", approval={"by": "MANAGER", "decision": "approved", "at": "x"})
    with pytest.raises(nr.news.WorkflowError, match="الناشر الواحد"):
        nr.news.advance(a["id"], "PUBLISHING", "EMP-15")                              # publishing disabled by default


def test_viral_score_bands_and_missing_signals(nr):
    full = {k: {"value": 1, "evidence": "x"} for k in nr.scoring.WEIGHTS}
    assert nr.scoring.score(full)["score"] == 100 and nr.scoring.score(full)["confidence"] == "عالية"
    no_sig = dict(full); no_sig["signals"] = {"value": 1, "evidence": ""}
    r = nr.scoring.score(no_sig)
    assert r["score"] == 80 and r["confidence"] != "عالية"                            # no invented signal points
    assert r["band"] == "فرصة قوية لفيديو وبطاقات" and "ليس ضمانًا" in r["note"]


def test_queue_idempotent_lease_recovery_retry_pause(nr):
    q = nr.queue
    j = q.enqueue(employee="EMP-07", kind="verify", news_id="BM-X", key="verify:BM-X")
    assert q.enqueue(employee="EMP-07", kind="verify", news_id="BM-X", key="verify:BM-X")["id"] == j["id"]
    t0 = datetime(2026, 12, 10, 10, 0, tzinfo=timezone.utc)
    c = q.claim("EMP-07", now=t0); assert c["status"] == "running"
    assert q.claim("EMP-07", now=t0) is None
    assert q.claim("EMP-07", now=t0 + timedelta(minutes=q.LEASE_MIN + 1))["id"] == j["id"]   # crashed worker → resumed
    f = q.fail(j["id"], "timeout", now=t0)
    assert f["status"] == "queued" and f["not_before"]
    q.set_paused("EMP-07", True)
    assert q.claim("EMP-07", now=t0 + timedelta(hours=1)) is None
    q.set_paused("EMP-07", False)
    c3 = q.claim("EMP-07", now=t0 + timedelta(hours=1)); assert c3["attempts"] == 3
    assert q.fail(j["id"], "still failing", now=t0)["status"] == "failed"


def test_budget_blocks_paid_voice_without_known_quota(nr):
    with pytest.raises(nr.costs.BudgetExceeded, match="غير معروف"):
        nr.costs.check("elevenlabs", 500)
    with pytest.raises(nr.costs.BudgetExceeded, match="الاحتياطي"):
        nr.costs.check("elevenlabs", 500, remaining_quota=1800)
    assert nr.costs.check("ffmpeg", 1) == 0.0
