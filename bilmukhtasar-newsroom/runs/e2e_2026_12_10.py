"""First end-to-end run on real news (2026-12-10). Records what the agents did, step by step, through the
core workflow so every gate is enforced. Nothing is published."""
import json, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ROOT))
from core import news, queue, scoring, costs, events
from core.store import now_iso, write_json

# ---- story 1: rejected at verification (single source) ------------------------------------------------
lorca = news.create(title="قنصلية متنقلة للمغرب في لوركا يوم السبت 12 دجنبر", category="جالية · خدمات قنصلية",
    sources=[{"name": "Islam en Murcia (مدونة تنقل بلاغ القنصلية)", "url": "https://islamenmurcia.blogspot.com/2026/12/el-consulado-de-marruecos-se-traslada.html", "published": "2026-12-09", "owner": "Islam en Murcia"}],
    discovered_by="EMP-03", event_time="2026-12-12T09:00:00Z", original_published="2026-12-09")
news.advance(lorca["id"], "ANALYZING", "EMP-06")
news.advance(lorca["id"], "VERIFYING", "EMP-07")
rec = news.get(lorca["id"]); rec["verification"].update(level="under_review", checked_at=now_iso(), checked_by="EMP-07",
    evidence=["المصدر الوحيد مدونة تنقل بلاغًا منسوبًا للقنصلية العامة في مرسية", "البحث لم يجد مصدرًا مستقلًا ثانيًا لهذا التاريخ (نتائج لوركا في 2023 وغرناطة ولاردة في 2026 لأحداث أخرى)"],
    unconfirmed=["تاريخ 12 دجنبر 2026 والخدمات المقدمة"]); news.save(rec)
news.advance(lorca["id"], "REJECTED", "EMP-07", note="مصدر واحد غير رسمي. يُعاد فتحه إذا نشرت القنصلية أو MAP البلاغ")

# ---- story 2: Ceuta official figures — full chain -------------------------------------------------------
S = [{"name": "Infobae (برقية وكالة)", "url": "https://www.infobae.com/america/agencias/2026/12/09/el-gobierno-cifra-en-3974-los-adultos-en-recursos-de-acogida-en-ceuta-y-en-18793-los-retornos-a-marruecos", "published": "2026-12-09", "owner": "Infobae"},
     {"name": "El Folio", "url": "https://elfolio.es/repatriacion-de-menores-en-ceuta/", "published": "2026-12-09", "owner": "El Folio"},
     {"name": "La Moncloa (الحصيلة السابقة 1 دجنبر، للمقارنة)", "url": "https://www.lamoncloa.gob.es/consejodeministros/resumenes/Paginas/2026/011226-rueda-prensa-ministros.aspx", "published": "2026-12-01", "owner": "Gobierno de España", "role": "context"}]
c = news.create(title="الحكومة الإسبانية: 18,793 عادوا من سبتة إلى المغرب منذ أزمة يوليوز", category="سبتة ومليلية · هجرة",
                sources=S, discovered_by="EMP-03", event_time="2026-12-09", original_published="2026-12-09")
ID = c["id"]
j = queue.enqueue(employee="EMP-06", kind="viral_score", news_id=ID, key=f"score:{ID}"); queue.claim("EMP-06")
news.advance(ID, "ANALYZING", "EMP-06")
viral = scoring.score({
    "freshness": {"value": 0.9, "evidence": "أرقام أعلنت يوم 9 دجنبر (بيانات حتى 7 دجنبر)"},
    "audience": {"value": 0.9, "evidence": "سبتة والهجرة من أنجح مواضيع الصفحة حسب published-log.md"},
    "signals": {"value": 0, "evidence": ""},
    "debate": {"value": 0.7, "evidence": "نقاش سياسي قائم حول أزمة سبتة وترحيل القاصرين"},
    "visuals": {"value": 0.4, "evidence": "لا صورة مرخصة موثقة لهذا الخبر؛ بطاقة أرقام دون صورة"},
    "angle": {"value": 0.8, "evidence": "زاوية جديدة: +1,777 عودة في أسبوع مقارنة بحصيلة 1 دجنبر (17,016)"}})
rec = news.get(ID); rec["viral"] = viral; news.save(rec); queue.complete(j["id"], {"score": viral["score"]})

j = queue.enqueue(employee="EMP-07", kind="verify", news_id=ID, key=f"verify:{ID}"); queue.claim("EMP-07")
news.advance(ID, "VERIFYING", "EMP-07")
rec = news.get(ID); rec["verification"].update(level="confirmed", checked_at=now_iso(), checked_by="EMP-07", independent_sources=2, evidence=[
    "مصدران مستقلان (Infobae برقية وكالة، El Folio) ينقلان أرقام الناطقة باسم الحكومة إلما سايث، بيانات حتى 7 دجنبر",
    "تناقض داخلي في Infobae: العنوان 18,793 والنص 18,768. المجموع 17,853 + 332 + 608 = 18,793 يطابق العنوان، فالنص خطأ مطبعي",
    "اتساق مع حصيلة La Moncloa في 1 دجنبر (17,016 عودة) وزيادة معقولة خلال أسبوع",
    "رقم 88-93 ألف (الحرس المدني/الداخلية) يخص الدخول لا العودة، فلا تعارض"],
    unconfirmed=["عدد البالغين في الإيواء لا يشمل من يعيشون في الشارع (حسب Ceuta TV)"],
    statements_vs_facts=[{"text": "الأرقام", "kind": "statement", "attributed_to": "الحكومة الإسبانية (إلما سايث)"}]); news.save(rec)
news.advance(ID, "VERIFIED", "EMP-07"); queue.complete(j["id"], {"level": "confirmed"})

news.advance(ID, "APPROVED_FOR_PRODUCTION", "EMP-01", note=f"تقييم {viral['score']}: بطاقة + ريل قصير بلا صوت (رصيد ElevenLabs منخفض)",
             decision={"by": "EMP-01", "formats": ["card_feed", "card_story", "reel_silent"], "voice": "مؤجل: يحتاج موافقة المدير على ~600 حرف من رصيد 6,454",
                       "dedupe_check": "لم يُنشر رقم 7 دجنبر في published-log.md (المنشور السابق بطاقة 1 دجنبر 17,016)"})

news.advance(ID, "WRITING", "EMP-08")
rec = news.get(ID); rec["content"] = {
  "headline": "18,793 عادوا إلى المغرب منذ أزمة سبتة",
  "post_text": ("ما حجم العودة إلى المغرب منذ أزمة سبتة؟\n\n"
                "حسب الحكومة الإسبانية، بلغ عدد من عادوا من سبتة إلى المغرب 18,793 شخصًا منذ أزمة يوليوز، وفق بيانات حتى 7 دجنبر 2026:\n"
                "• 17,853 عودة طوعية\n• 332 حالة طرد\n• 608 حالات إرجاع\n\n"
                "ولا يزال 3,974 بالغًا في مراكز الإيواء من أصل 5,879 مكانًا، بينما يرعى نظام الحماية في سبتة 3,896 قاصرًا، ونُقل 407 إلى شبه الجزيرة.\n"
                "تنبيه: رقم الإيواء لا يشمل من يعيشون في الشارع.\n\n"
                "برأيك، هل تكفي هذه الأرقام لإنهاء الأزمة؟\n\n"
                "📰 المصادر: الحكومة الإسبانية (إلما سايث) · Infobae · El Folio\n#بالمختصر #سبتة #المغرب #إسبانيا"),
  "question": "برأيك، هل تكفي هذه الأرقام لإنهاء الأزمة؟",
  "platforms": {"facebook": "بطاقة feed", "instagram": "بطاقة feed + story", "tiktok": "الريل"},
  "language": "العربية الفصحى (قرار المدير 10 دجنبر)"}
news.save(rec)

rec = news.get(ID); rec["content"]["script"] = {"by": "EMP-09", "duration_s": 34, "scenes": [
  {"n": 1, "s": "0-7", "on_screen": "كم شخصًا عاد إلى المغرب منذ أزمة سبتة؟", "vo": "كم شخصًا عاد إلى المغرب منذ أزمة سبتة؟ الجواب في آخر هذا الفيديو."},
  {"n": 2, "s": "7-13", "on_screen": "7,487 بالغًا مرّوا بالفرز", "vo": "منذ الثلاثين من يوليوز، مرّ سبعة آلاف وأربعمئة وسبعة وثمانون بالغًا بإجراءات الفرز في سبتة، حسب الحكومة الإسبانية."},
  {"n": 3, "s": "13-20", "on_screen": "3,974 بالغًا في مراكز الإيواء", "vo": "ولا يزال ثلاثة آلاف وتسعمئة وأربعة وسبعون بالغًا في مراكز الإيواء، إلى جانب ثلاثة آلاف وثمانمئة وستة وتسعين قاصرًا."},
  {"n": 4, "s": "20-27", "on_screen": "18,793 عادوا إلى المغرب", "vo": "أما الجواب: ثمانية عشر ألفًا وسبعمئة وثلاثة وتسعون شخصًا عادوا إلى المغرب، أغلبهم بشكل طوعي."},
  {"n": 5, "s": "27-34", "on_screen": "تابع الصفحة وشارك مع أصدقائك", "vo": "تابع صفحة بالمختصر، وشارك الفيديو مع أصدقائك."}],
  "voice": {"provider": "ElevenLabs", "voice": "Mazen Lawand (rPNcQ53R703tTmtue1AT)", "status": "not_generated", "chars_estimate": 560}}
news.save(rec)

news.advance(ID, "DESIGNING", "EMP-10")
A = f"assets/{ID}/out"
rec = news.get(ID)
rec["visuals"] = [{"by": "EMP-11", "file": "public/photos/tarajal-2026.jpg (المحرك السابق)", "decision": "لم تُستخدم",
                   "reason": "السجل يذكر «Wikimedia Commons» فقط دون المؤلف والترخيص؛ ذكر المصدر وحده ليس إذنًا"}]
rec["files"] = [{"kind": "card_feed", "path": f"{A}/card-feed.jpg", "size": "1080x1350"},
                {"kind": "card_story", "path": f"{A}/card-story.jpg", "size": "1080x1920"},
                {"kind": "reel_silent", "path": f"{A}/reel-draft.mp4", "size": "1080x1920", "duration_s": 34.03, "audio": "none"},
                {"kind": "scene_specs", "path": f"assets/{ID}/specs/"}]
news.save(rec)
news.advance(ID, "EDITING", "EMP-13", note="FFmpeg: 5 مشاهد Remotion ثابتة + انتقالات")
news.advance(ID, "QUALITY_CHECK", "EMP-13")
probe = json.load(open(ROOT / A / "probe.json"))
qc = {"by": "EMP-14", "at": now_iso(), "result": "pass", "checks": [
  {"check": "صحة المعلومات", "ok": True, "note": "تطابق الأرقام مع المصدرين، والمجموع محسوب"},
  {"check": "حداثة الخبر", "ok": True, "note": "أُعلن 9 دجنبر، والبيانات حتى 7 دجنبر مذكورة في البطاقة"},
  {"check": "سلامة العربية واتجاه RTL", "ok": True, "note": "مراجعة بصرية للبطاقة والمشاهد: لا قطع ولا تداخل"},
  {"check": "مصطلحات", "ok": True, "note": "رُفضت النسخة الأولى: «المقاعد» ترجمة خاطئة لـ plazas، صُححت إلى «الأماكن»"},
  {"check": "أبعاد الملفات", "ok": True, "note": f"{probe['streams'][0]['width']}x{probe['streams'][0]['height']}، البطاقة 1080x1350"},
  {"check": "المدة", "ok": True, "note": "رُفضت نسختان: 921 ثانية (خطأ برمجي) ثم 28.8 ثانية (أقل من 30)؛ النهائية 34 ثانية"},
  {"check": "الشاشات السوداء", "ok": True, "note": "blackdetect: 0"},
  {"check": "شريط المصدر", "ok": True, "note": "رُفض التكبير لأنه قطع سطر المصدر؛ المشاهد ثابتة الآن"},
  {"check": "حقوق المواد البصرية", "ok": True, "note": "لا صور خارجية؛ رموز تعبيرية وتصميم القالب فقط"},
  {"check": "الصوت", "ok": None, "note": "لا يوجد تعليق صوتي: فيديو صامت. التعليق ينتظر موافقة المدير على الرصيد"}],
  "revisions": 4}
news.advance(ID, "WAITING_APPROVAL", "EMP-14", qc=qc, note="مسودة جاهزة لموافقة المدير — لا نشر")
costs.record("remotion", 8, "still", news_id=ID, note="محلي، بدون تكلفة")
costs.record("ffmpeg", 4, "render", news_id=ID, note="محلي، بدون تكلفة")
costs.record("parallel_search", 4, "search", news_id=ID, note="طبقة مجانية")
write_json(ROOT / "state" / "drafts" / f"{ID}.json", {"news_id": ID, "status": "WAITING_APPROVAL", "files": rec["files"],
           "post_text": news.get(ID)["content"]["post_text"], "publish": "لا نشر. بعد موافقة المدير يُسلَّم لجلسة النشر (قاعدة الناشر الواحد)"})
events.log("draft.ready", "EMP-14", "مسودة جاهزة للموافقة", news_id=ID)
print(json.dumps({"rejected": lorca["id"], "ready": ID, "score": viral["score"], "band": viral["band"], "confidence": viral["confidence"]}, ensure_ascii=False))
