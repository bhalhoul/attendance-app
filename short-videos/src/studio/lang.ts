// لغة الفيديو: العربية (RTL) افتراضياً، أو الإسبانية (LTR)
export let LANG: 'ar' | 'es' = 'ar';
export let DIR: 'rtl' | 'ltr' = 'rtl';
export const setLang = (l?: string) => { LANG = l === 'es' ? 'es' : 'ar'; DIR = LANG === 'ar' ? 'rtl' : 'ltr'; };
const STR = {
  ar: { answer: '✅ الجواب', answerIn: '⏳ الجواب بعد', sec: 'ث', q: '؟' },
  es: { answer: '✅ Respuesta', answerIn: '⏳ Respuesta en', sec: 's', q: '?' },
};
export const tr = (k: keyof typeof STR.ar) => STR[LANG][k];
