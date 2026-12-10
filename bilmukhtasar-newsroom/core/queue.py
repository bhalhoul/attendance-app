"""Persistent job queue (state/jobs/<id>.json). Event-driven: a job exists only when there is real work.

- enqueue is idempotent (same key → same job, no double work)
- claim gives a job a lease; if the worker dies, the lease expires and the job is requeued (resume after restart)
- transient failures retry with backoff up to max_attempts; then the job FAILS and the editor-in-chief is told
- employees can be paused; a paused employee gets no jobs
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone

from . import events
from .store import now_iso, read_json, state_dir, write_json

LEASE_MIN = 20


def _p(job_id):
    return state_dir("jobs") / f"{job_id}.json"


def _t(iso: str) -> datetime:
    return datetime.strptime(iso, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)


def all_jobs() -> list[dict]:
    return [read_json(p) for p in sorted(state_dir("jobs").glob("J-*.json"))]


def get(job_id: str) -> dict:
    return read_json(_p(job_id))


def _save(job):
    write_json(_p(job["id"]), job)
    return job


def paused_employees() -> set[str]:
    return set((read_json(state_dir("jobs") / "_paused.json", {}) or {}).get("paused", []))


def set_paused(emp: str, paused: bool) -> None:
    p = paused_employees()
    p.add(emp) if paused else p.discard(emp)
    write_json(state_dir("jobs") / "_paused.json", {"paused": sorted(p)})
    events.log("employee.paused" if paused else "employee.resumed", "MANAGER", emp)


def enqueue(*, employee: str, kind: str, news_id: str | None, key: str, payload: dict | None = None,
            priority: int = 50, max_attempts: int = 3, by: str = "EMP-01") -> dict:
    for j in all_jobs():
        if j["key"] == key and j["status"] not in ("cancelled",):
            return j
    n = len(list(state_dir("jobs").glob("J-*.json"))) + 1
    job = {"id": f"J-{n:05d}", "key": key, "employee": employee, "kind": kind, "news_id": news_id,
           "payload": payload or {}, "priority": priority, "status": "queued", "attempts": 0,
           "max_attempts": max_attempts, "lease_until": None, "not_before": None, "error": None,
           "output": None, "created_at": now_iso(), "created_by": by, "started_at": None, "finished_at": None}
    _save(job)
    events.log("job.queued", by, f"{kind} → {employee}", job_id=job["id"], news_id=news_id)
    return job


def recover_expired(now: datetime | None = None) -> list[str]:
    now = now or datetime.now(timezone.utc)
    back = []
    for j in all_jobs():
        if j["status"] == "running" and j["lease_until"] and _t(j["lease_until"]) < now:
            j["status"], j["lease_until"] = "queued", None
            _save(j); back.append(j["id"])
            events.log("job.recovered", "SYSTEM", "انتهت مهلة المهمة فأعيدت للطابور", job_id=j["id"])
    return back


def claim(employee: str, now: datetime | None = None) -> dict | None:
    now = now or datetime.now(timezone.utc)
    recover_expired(now)
    if employee in paused_employees():
        return None
    ready = [j for j in all_jobs() if j["employee"] == employee and j["status"] == "queued"
             and (not j["not_before"] or _t(j["not_before"]) <= now)]
    if not ready:
        return None
    j = sorted(ready, key=lambda x: (-x["priority"], x["created_at"]))[0]
    j["status"], j["attempts"] = "running", j["attempts"] + 1
    j["started_at"] = now.strftime("%Y-%m-%dT%H:%M:%SZ")
    j["lease_until"] = (now + timedelta(minutes=LEASE_MIN)).strftime("%Y-%m-%dT%H:%M:%SZ")
    _save(j)
    events.log("job.started", employee, j["kind"], job_id=j["id"], news_id=j["news_id"])
    return j


def complete(job_id: str, output: dict | None = None) -> dict:
    j = get(job_id)
    j.update(status="done", output=output or {}, lease_until=None, finished_at=now_iso(), error=None)
    _save(j)
    events.log("job.done", j["employee"], j["kind"], job_id=job_id, news_id=j["news_id"])
    return j


def fail(job_id: str, error: str, transient: bool = True, now: datetime | None = None) -> dict:
    now = now or datetime.now(timezone.utc)
    j = get(job_id)
    j["error"], j["lease_until"] = error, None
    if transient and j["attempts"] < j["max_attempts"]:
        j["status"] = "queued"
        j["not_before"] = (now + timedelta(minutes=2 ** j["attempts"])).strftime("%Y-%m-%dT%H:%M:%SZ")
        events.log("job.retry", j["employee"], f"إعادة المحاولة بعد خطأ: {error}", job_id=job_id)
    else:
        j["status"], j["finished_at"] = "failed", now_iso()
        events.log("job.failed", j["employee"], error, job_id=job_id, news_id=j["news_id"], notify="EMP-01")
    return _save(j)


def cancel(job_id: str, by: str = "MANAGER") -> dict:
    j = get(job_id)
    if j["status"] in ("done", "failed"):
        return j
    j.update(status="cancelled", lease_until=None, finished_at=now_iso())
    events.log("job.cancelled", by, j["kind"], job_id=job_id)
    return _save(j)
