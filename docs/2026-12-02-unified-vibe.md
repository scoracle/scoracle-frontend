# December 2, 2026 — Journalist retirement

Profiles no longer request or deal Narratives. The leaderboard has a direct Transfers/Trades tab; old News and Narratives page links select Vibe. The approved Vibe writing skill and the database/worker rollback procedure live in the backend repository, `docs/progress_docs/2026-12-02-journalist-retirement.md`.

Before cutover: frontend `f706c27`, tag `pre-unified-vibe-2026-12-02`; production Worker version `f8135f8c-f6c3-4911-a748-3b510ac394d5` (100%). Restore the backend first; from this repository use `npx wrangler rollback f8135f8c-f6c3-4911-a748-3b510ac394d5` to restore the matching frontend.

Released at 16:14:51 UTC: frontend `ef92c3163060`, Worker `c51018ed-88d6-45aa-93b1-90e03f6bd735`. Nine targeted Chromium checks passed on scoracle.com, including old News profile links and mobile/desktop board switching.
