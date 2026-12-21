# RESearchBot: crawl, index, search, and grow the index from opened results

## Idea
1. **Crawl:** the bot visits seed sites and follows links, obeying `robots.txt` and rate limits.
2. **Index:** page text is cleaned and saved in SQLite (`crawl_index.db`), with FTS5 search when available.
3. **Search:** `GET /search?q=...` returns ranked results from the index.
4. **Grow on open:** when a user opens a result, the app calls `POST /index` with that URL. The bot fetches that one
   page and adds it. Over time the index covers what people actually read.

## Safety rules (why they exist)
* **SSRF guard:** a server that fetches user-supplied URLs must not reach private networks. `ssrf_guard()` refuses
  non-http(s) URLs, `localhost`, cloud metadata names, and any address that is private, loopback, link-local,
  multicast, reserved or unspecified. Every DNS answer is checked, so a name pointing at a private address is refused.
* **Opt-in:** `POST /index` is off unless the server runs with `--allow-open-index`.
* **Per-host cooldown** (30 s) and an **hourly cap** (200) protect a small free server.
* **robots.txt** is checked for every page that is indexed.
* **Size limit** (2 MB) and a 10 s timeout per page.

## Use
    python search_bot.py --db crawl_index.db crawl --seed https://example.lk/ --max-pages 500 --delay 2
    python search_bot.py --db crawl_index.db serve --port 8787 --allow-open-index

    curl -X POST -H "Content-Type: application/json" -d '{"url":"https://example.lk/page"}' http://127.0.0.1:8787/index

Responses: `indexed` (with title and word count), `blocked` (robots), `rejected` (unsafe or invalid URL),
`failed` (network or HTTP error). Search stays `GET /search?q=...`.

## Limits and honest expectations
* This is a focused index, not Google. Google runs very large crawling infrastructure; a free server cannot match that.
* Opening pages only adds pages people visit. Pages nobody opens or links to are not discovered this way.
* Pages that need JavaScript to show their text are indexed as empty text.
* Check each site's terms before crawling it at scale.

## Tests
    python test_researchbot.py    # 21 checks: SSRF rules, cooldown and cap, single-page indexing (no network needed)
