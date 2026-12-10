# bilmukhtasar-newsroom — غرفة أخبار «بالمختصر»

نظام حالات وطابور مهام لـ 16 موظفًا (`agents/EMP-*.md`). كل خبر ملف JSON في `state/news/BM-YYYYMMDD-NNN.json` يمر بحالات محروسة (`core/states.py`).

## التشغيل
```bash
python3 -m venv .venv && .venv/bin/pip install pytest
.venv/bin/pytest -q                       # اختبارات النواة
.venv/bin/python runs/e2e_2026_12_10.py   # الاختبار المتكامل المسجل (خبر حقيقي)
```
الإنتاج يستخدم محرك Remotion الموجود في فرع `claude/short-video-challenge-system-adv6u3` (مجلد `short-videos`).

## الإيقاف
لا توجد عمليات دائمة حاليًا. إيقاف موظف: `core.queue.pause("EMP-xx")`، والاستئناف `resume`. المهام المحجوزة تعود للطابور تلقائيًا بعد انتهاء المهلة (20 دقيقة).

## الإعدادات (`config/`)
- `publishing.json`: النشر معطّل (قاعدة الناشر الواحد).
- `budget.json`: الميزانية اليومية والشهرية وحدود ElevenLabs والإنتاج.
- `schedule.json`: دورات الرصد والتقارير بتوقيت مدريد.
- `tools.json`: سجل الأدوات المختبرة (انظر `TOOLS.md`).

## الصلاحيات
انظر `CLAUDE.md`. الموافقة والجدولة للمدير العام فقط.

## العمل 24/7
الحاوية السحابية مؤقتة. التشغيل المستمر يحتاج «مهام مجدولة» أو جهازًا دائمًا. الحالة محفوظة في ملفات داخل git، والمهام تُستأنف بعد إعادة التشغيل.
