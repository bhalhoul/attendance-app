# newsroom/ — GLOBAL NEWSROOM AI

خط إنتاج الأخبار. الخطة الكاملة والحالة في [`../NEWSROOM_AUDIT.md`](../NEWSROOM_AUDIT.md).

## ما هو جاهز (المهمة 1)

| الملف | الوظيفة |
|---|---|
| `schemas/raw_item.schema.json` | شكل الخبر الخام كما جاء من المصدر بعد التوحيد |
| `schemas/story.schema.json` | شكل الخبر الموحّد: المصادر، ومستوى التحقق، والأدلة، وسجل الحالات |
| `src/intake/parse_feed.py` | يحوّل RSS/Atom إلى سجلات موحدة. التاريخ يتحول إلى UTC، وإذا لم يوجد تاريخ يبقى فارغًا ويُعلَّم (`no_date`) ولا يُخمَّن |
| `src/intake/normalize.py` | تنظيف الروابط من معاملات التتبع، وتوحيد العناوين (التشكيل العربي، والهمزات، والحروف اللاتينية بعلامات) |
| `src/intake/dedupe.py` | حذف المكرر (نفس الرابط أو نفس الخبر من نفس المصدر)، وربط العناوين المتطابقة من مصادر مختلفة بدون اعتبارها تأكيدًا مستقلًا |
| `src/intake/run_intake.py` | تشغيل كامل: جلب، ثم تحليل، ثم إزالة تكرار، ثم كتابة `data/raw/` وسجل `data/logs/`. المصدر الفاشل يُسجَّل ويُتخطى |
| `config/desks.yaml` + `src/intake/from_search.py` | خطة البحث لكل مكتب، وتحويل نتائج Parallel Search إلى نفس شكل الخبر |
| `src/bridge/board.py` | تصدير بطاقات اللوحة وقراءة قرارات المدير من المكتب |
| `tests/` | 31 اختبارًا على ملفات RSS تجريبية وعلى رد بحث تجريبي (مكتوبة يدويًا، ونطاقاتها `.test`، وليست أخبارًا حقيقية) |

## جمع الأخبار عبر Parallel Search (قرار المدير 2026-11-23)

المصدر المعتمد لجمع الأخبار هو أداة **Parallel Search** المربوطة بحساب المدير، وليس RSS. ملف `config/desks.yaml` فيه لكل مكتب هدف بحث و1 إلى 3 عبارات بحث قصيرة.

**الخطوات:**
1. Claude ينفّذ `web_search` لكل مكتب بنفس الهدف والعبارات، ويحفظ الرد في `data/inbox/<desk>.json`.
2. يحوّل الرد إلى سجلات موحدة:
   ```bash
   PYTHONPATH=src .venv/bin/python -m intake.from_search --desk morocco --input ../data/inbox/morocco.json --data ../data
   ```
3. الناتج يُحفظ في `data/raw/YYYY-MM-DD/search-<desk>-*.json`، والسجل في `data/logs/`.

**القواعد (`src/intake/from_search.py`):**
- الصفحات الرئيسية وصفحات الأقسام والنتائج والوسوم لا تُعتبر أخبارًا، فتُتخطى وتُسجَّل.
- تاريخ الأداة يوم بدون ساعة، فيُحفظ كما هو ويُعلَّم `date_only`، ولا تُخترع ساعة.
- المصدر هو نطاق الموقع. الحكم على الاستقلالية (مثلًا العربية والحدث من نفس المجموعة) يتم في مرحلة التحقق.

## الربط مع المكتب (لوحة غرفة الأخبار)

المكتب ثلاثي الأبعاد (`office/index.html`) فيه لوحة "غرفة الأخبار". تقرأ اللوحة من قاعدة بيانات صفحة المكتب، والبيانات تُكتب فيها من هنا (`src/bridge/board.py`).

| المجموعة | من يكتبها | المحتوى |
|---|---|---|
| `news/<raw id>` | خط الإنتاج (Claude) | بطاقة لكل خبر: المكتب، العنوان العربي (`title_ar`) والأصلي، المصدر، التاريخ، العلامات، والروابط مع النسخ المنقولة |
| `runs/latest` | خط الإنتاج | يوم آخر تحديث وعدد الأخبار في كل مكتب |
| `decisions/<raw id>` | المدير من داخل المكتب | `candidate` (مرشح للنشرة) أو `rejected` (مستبعد) |

**دورة العمل اليومية:**
1. جمع الأخبار: `web_search` لكل مكتب، ثم `intake.from_search` (انظر أعلاه).
2. **الترجمة إلى العربية:** كل الأخبار تُعرض للمدير بالعربية. Claude يكتب `../data/translations/<day>.json` بالشكل `{raw id: {title_ar, summary_ar}}`، وهي ترجمة أمينة بلا إضافة. الأخبار العربية لا تحتاج ترجمة.
3. تجهيز اللوحة: `PYTHONPATH=src .venv/bin/python -m bridge.board export --raw ../data/raw/<day> --out ../data/board/<day> --translations ../data/translations/<day>.json`. حقل `untranslated` في الناتج يجب أن يكون فارغًا قبل الرفع.
4. Claude يرفع ملفات `data/board/<day>/news/*.json` و`runs/latest.json` إلى قاعدة بيانات المكتب (ArtifactData batch).
5. المدير يفتح المكتب، ثم "غرفة الأخبار"، ويختار ما يدخل النشرة. يقدر يرسل المرشحين لماجد ليكتب مسودة.
6. Claude يقرأ القرارات (ArtifactData list `decisions` مع `out_dir`)، ثم: `python -m bridge.board decisions --in <out_dir> --board ../data/board/<day> --out ../data/decisions/<day>.json`

## التشغيل

```bash
cd newsroom
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/pytest -q                                   # الاختبارات (بدون إنترنت)
PYTHONPATH=src .venv/bin/python -m intake.run_intake \
    --sources tests/fixtures/sources.fixtures.yaml --data ../data   # تشغيل تجريبي على العينات
```

## مستويات علامات الخبر الخام (`flags`)
- `no_date`: المصدر لم يذكر تاريخًا.
- `future_date`: التاريخ بعد وقت الجلب بأكثر من ساعة.
- `stale`: أقدم من `max_age_hours` للمصدر (افتراضيًا 48 ساعة)، وقد يكون خبرًا قديمًا أعيد نشره.
- `no_summary`: لا يوجد ملخص.

## لم يُنفَّذ بعد
التجميع (توحيد المقالات التي تتحدث عن نفس الحدث)، و والتحقق والتحرير والفيديو (الخطوات 4 إلى 11).
