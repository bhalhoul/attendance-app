# بالمختصر — دليل العمل (اقرأه أولاً في كل جلسة جديدة)

## الهوية والقنوات
- علامة أخبار للمغاربة في المغرب وإسبانيا. الكلام مع المستخدم بالفصحى، والتعليقات (captions) بالدارجة.
- Facebook: FACEBOOK_PAGES 1515724341625625 · Instagram: 29779369011689386 · TikTok: _000r7634m4IdAtJnCOJxHV8pTOk2sehWuJe · YouTube: UCcwcoLNp9fLDvmjNXtrzR0g (كلها عبر أدوات vidIQ).
- الفرع: claude/short-video-challenge-system-adv6u3 · المجلد: short-videos/

## موافقة دائمة
«دائما انشره دون انتظار موافقتي» — انشر البطاقات والمنشورات والفيديوهات مباشرة ثم أخبر المستخدم.

## قواعد التحرير
- كل خبر من مصدرين موثوقين على الأقل، مع النسبة («حسب …»). لا اختلاق.
- إذا تعارضت الأرقام الرسمية: لا تنشر بطاقة سريعة.
- صور حقيقية مرخّصة فقط (Wikimedia عبر upload.wikimedia.org: مقاس 1280px أو الأصل؛ 960px يعطي 429 غالباً). لا وجوه مولّدة لأشخاص حقيقيين، لا رسوم كرتونية.
- حقوق الصورة في النص (caption) وليس على الصورة. الصورة كاملة وكبيرة.
- فيسبوك: صورة واحدة لكل منشور. إنستغرام: يمكن عدة صور.
- لا لقطات مباريات (حقوق البث).
- الفيديو > 60 ثانية. أول لقطة: مذيع + عنوان كبير (hookTitle). سطر إفصاح: «🤖 المذيع شخصية مولّدة بالذكاء الاصطناعي».

## البطاقات
- spec: studio/cards/<date>-<slug>.json → {tag, tagColor, lines[2], highlight:1, image, imagePos, rows[≤3 {e,t,v,c}], source}
- إخراج: `export REMOTION_BROWSER=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell; node scripts/news-card.mjs <spec> out/cards both`
- راجع -feed.jpg: لا نص مقطوع (…). git add -f ثم commit/push، ثم vidiq_upload_image من raw.githubusercontent.com/bhalhoul/attendance-app/<SHA>/short-videos/out/cards/<file>.
- نص المنشور بالدارجة: hook، 3–4 معلومات، سؤال، «📰 المصادر»، «📷 الصورة: المؤلف / الرخصة»، #بالمختصر.

## الفيديو (توفير الكريديت)
- استعمل مقاطع المذيع الجاهزة في public/studio-assets/anchor/ (hook-*.mp4) قبل توليد مقطع جديد (المقطع الجديد ≈ 3,300 كريديت ElevenLabs لكل 10 ث).
- الصوت: Mazen rPNcQ53R703tTmtue1AT، eleven_multilingual_v2 (يُولَّد تلقائياً في scripts/studio-build.mjs).
- حلقة: studio/episodes/<id>.json (انسخ 2026-12-02-pp-vox-video.json). إخراج: `nohup node scripts/studio.mjs studio/episodes/<id>.json &` → out/studio/<id>.mp4
- رفع: vidiq_video_upload من رابط raw بالـ SHA.

## التوفير في حصة Claude
- جلسة جديدة قصيرة لكل دفعة عمل. أنجز عدة بطاقات/فيديوهات في جلسة واحدة. لا تكرر قراءة ملفات كبيرة.
- سجل كل منشور في studio/cards/published-log.md.
