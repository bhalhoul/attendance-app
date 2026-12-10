"""Viral Opportunity Score (0-100). Components are given with their evidence; a component with no
evidence scores 0 and lowers confidence. Never a promise of views."""
from __future__ import annotations

WEIGHTS = {"freshness": 25, "audience": 25, "signals": 20, "debate": 15, "visuals": 10, "angle": 5}
NAMES = {"freshness": "حداثة الخبر", "audience": "اهتمام الجمهور", "signals": "مؤشرات الانتشار الفعلية",
         "debate": "إثارة النقاش المشروع", "visuals": "توفر مواد بصرية", "angle": "زاوية جديدة"}


def band(score: int) -> str:
    if score >= 90: return "فرصة عاجلة ذات أولوية قصوى"
    if score >= 80: return "فرصة قوية لفيديو وبطاقات"
    if score >= 60: return "مناسبة للبطاقات"
    return "مراقبة أو استبعاد"


def score(components: dict) -> dict:
    """components: {name: {"value": 0..1, "evidence": "..."}} — value is the share of that component's points."""
    total, parts, evidenced = 0, [], 0
    for k, w in WEIGHTS.items():
        c = components.get(k) or {}
        ev = (c.get("evidence") or "").strip()
        val = max(0.0, min(1.0, float(c.get("value", 0)))) if ev else 0.0
        pts = round(w * val)
        evidenced += bool(ev)
        total += pts
        parts.append({"key": k, "name": NAMES[k], "points": pts, "max": w, "evidence": ev or "لا توجد بيانات متاحة"})
    conf = "عالية" if evidenced == 6 else "متوسطة" if evidenced >= 4 else "منخفضة"
    if not (components.get("signals") or {}).get("evidence"):
        conf = "منخفضة" if conf == "منخفضة" else "متوسطة"
    return {"score": total, "band": band(total), "confidence": conf, "parts": parts,
            "note": "التقييم تقدير لأولوية الإنتاج وليس ضمانًا للمشاهدات."}
