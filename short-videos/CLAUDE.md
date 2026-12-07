
## قاعدة دائمة: العلامة المائية ضد السرقة
- كل فيديو (قصير، طويل، explainer) لازم يكون فيه `MovingMark` (src/studio/MovingMark.tsx): «بالمختصر @bilmukhtasarr» كيتنقل كل 6 ثواني بالتناوب بين وسط الفيديو والجوانب/الزوايا، وكيزحف بشوية.
- أي قالب فيديو جديد خاصو يزيد `<MovingMark name={tl.brand.name} handle={tl.brand.handle} seed={tl.id.length} />` قبل ما يتنشر.
- الشرح للمستخدم ديما بالعربية.

## قاعدة دائمة: الشكل حسب المنصة
- Facebook وInstagram وTikTok: كل فيديو خاصو يكون عمودي 9:16 (ريل). ممنوع ننشرو فيهم فيديو أفقي 16:9.
- الفيديو الأفقي (`"landscape":true`، LongVideo) كيتنشر غير فـYouTube.
- إلا بغينا ننشرو فيديو طويل فـFB/IG/TikTok، خاص نصاوبو منو نسخة عمودية (`"landscape":false`، id ب `-v`) قبل النشر.
- قبل أي نشر: تأكد من الأبعاد بـ ffprobe (1080x1920 لـFB/IG/TikTok).
