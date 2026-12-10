# Tool Registry — سجل الأدوات

كل أداة هنا اختُبرت فعلًا في 2026-12-10، أو مكتوب بوضوح أنها لم تُختبر. المصدر الآلي: `config/tools.json`. لا مفاتيح ولا أسرار في هذا الملف.

| الأداة | الإصدار | الحالة | نتيجة الاختبار | الموظفون | التكلفة |
|---|---|---|---|---|---|
| Parallel Search (MCP) | connector | works | 2026-12-10 web_search returned current articles | EMP-02, EMP-03, EMP-04, EMP-05, EMP-07, EMP-11 | included |
| ElevenLabs (MCP) | connector | works | account_get_usage: creator tier, 6,454 characters left this month; Mazen Lawand voice found (Arabic, male) | EMP-12 | ~0.00018 USD/char; keep 1,500 chars for the publishing session |
| ElevenLabs (direct API via proxy) | v1 | fails | HTTP 401 on /v1/user/subscription and /v1/voices/{id} | - | - |
| vidIQ (MCP) | connector | connected, no credits | vidiq_balance: 0 credits (renews 2026-12-15, max 150) | EMP-05, EMP-16 | credits |
| Gmail (MCP) | connector | works | search_threads returned results | EMP-01 | free |
| Google Sheets (MCP) | connector | untested | - | EMP-16 | free |
| Scheduled tasks (claude-code-remote) | - | works | list_triggers: 2 active tasks belong to the short-videos session (they publish via vidIQ) | EMP-01 | session usage |
| Remotion | 4.0.540 | works | rendered BM-20261210-002 cards (1080x1350, 1080x1920) via short-videos engine | EMP-10, EMP-13 | local |
| FFmpeg | 6.1.1 | works | reel-draft.mp4 1080x1920 h264 34.03s; blackdetect 0 | EMP-12, EMP-13, EMP-14 | local |
| ImageMagick | 6.9.12 | works | convert available (no `magick`) | EMP-10 | local |
| Playwright + Chromium | 1.63.0 | works | UI screenshots and Remotion browser | EMP-14 | local |
| Node.js / npm | 22.23.5 | works | npm ci in engine | - | local |
| Python | 3.13 | works | pytest 7 tests | - | local |
| yt-dlp | - | missing | not installed | - | - |
| Meta / TikTok publishing APIs | - | not connected here | publishing belongs to the short-videos session | - | - |
| Context7, 21st.dev, Superpowers | - | not found in this session | not in tool list | - | - |
| Canva, Google Drive/Docs, WordPress, Make, Shopify | connector | listed, untested | - | - | - |
