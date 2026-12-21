## RESearchBot (PR #14)

Adds an index-on-open feature to the search bot.

* `search_bot.py`
  * `ssrf_guard()`: rejects non-http(s), localhost, metadata names, and any private/loopback/link-local/reserved address, after DNS resolution.
  * `OpenIndexLimiter`: per-host 30 s cooldown and 200 pages per hour.
  * `index_one_page()`: fetches one page, checks robots.txt, stores it in the index.
  * `POST /index` on `serve`, off unless `--allow-open-index` is given.
* `test_researchbot.py`: 21 offline checks (SSRF cases, limits, single-page indexing, fake HTTP session).
* `RESEARCHBOT.md`: design, safety rules, usage, limits.

### Testing
* `python test_researchbot.py` → 21/21
* Live server: POST /index disabled → 403; enabled with a metadata IP → `rejected`; bad JSON → 400; GET /search → 200.

### Not included
* The app side (sending the URL when a result is opened). That needs a small client call to `POST /index`, after the bot is hosted and reachable over https.
