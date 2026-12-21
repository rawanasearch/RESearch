#!/usr/bin/env python3
"""
search_bot.py - an ethical local web crawler and full-text search indexer.

No Google APIs, no Google Custom Search, no SERP scraping. The bot:
  * discovers pages from seed URLs and optional sitemap.xml files,
  * obeys robots.txt (including Crawl-delay) and rate-limits each host,
  * stores cleaned page text in SQLite,
  * ranks results with FTS5 BM25 (or a pure-Python inverted index fallback).

Install:
    pip install requests beautifulsoup4 lxml

Examples:
    python search_bot.py crawl --seed https://example.com/ --sitemap --max-pages 200 --max-depth 3
    python search_bot.py search "solar energy" --limit 10
    python search_bot.py stats
"""
from __future__ import annotations

import argparse
import gzip
import hashlib
import logging
import math
import os
import re
import sqlite3
import sys
import time
from collections import Counter, deque
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Iterable, Optional
from urllib import robotparser
from urllib.parse import urljoin, urlsplit, urlunsplit
import xml.etree.ElementTree as ET
import ipaddress
import json
import socket
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import parse_qs

import requests
from bs4 import BeautifulSoup, FeatureNotFound

# Honest identity: site owners can see who is crawling and how to contact the operator.
USER_AGENT = "LocalSearchBot/1.0 (+https://example.com/bot; contact: admin@example.com)"

# Binary or media resources are skipped at the URL level, before any request is made.
SKIP_EXTENSIONS = {
    ".pdf", ".jpg", ".jpeg", ".png", ".gif", ".webp", ".svg", ".ico", ".bmp",
    ".zip", ".gz", ".tar", ".rar", ".7z", ".iso", ".exe", ".dmg", ".apk",
    ".mp3", ".mp4", ".avi", ".mov", ".webm", ".mkv", ".wav",
    ".css", ".js", ".woff", ".woff2", ".ttf", ".eot",
}

# Tags that carry no readable prose; removing them keeps the index clean.
NOISY_TAGS = ["script", "style", "noscript", "svg", "iframe", "template"]

# Letters and digits in Latin, Sinhala and Tamil scripts. Plain \w can split Sinhala
# words at vowel signs, so the Sinhala and Tamil Unicode blocks are listed explicitly.
TOKEN_RE = re.compile(r"[\w\u0D80-\u0DFF\u0B80-\u0BFF]+")

STOPWORDS = {
    "a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "how", "in",
    "is", "it", "of", "on", "or", "the", "to", "what", "when", "where", "which",
    "who", "why", "with",
}

log = logging.getLogger("searchbot")


# --------------------------------------------------------------------------- URLs

def canonicalize(url: str, base: Optional[str] = None) -> Optional[str]:
    """Return a normalized absolute http(s) URL, or None if the URL should not be crawled.

    * Fragments (#...) are dropped: they are client-side only, so they name the same page.
    * Scheme and host are lowercased, default ports removed, so duplicates collapse.
    * Empty paths become "/", so https://a.com and https://a.com/ are one page.
    * Binary or media file extensions are rejected here, before any network request.
    """
    try:
        absolute = urljoin(base, url.strip()) if base else url.strip()
        parts = urlsplit(absolute)
        scheme = parts.scheme.lower()
        if scheme not in ("http", "https") or not parts.hostname:
            return None
        host = parts.hostname.lower()
        port = parts.port  # may raise ValueError for a malformed port
    except ValueError:
        return None
    if port and not ((scheme == "http" and port == 80) or (scheme == "https" and port == 443)):
        netloc = f"{host}:{port}"
    else:
        netloc = host
    path = parts.path or "/"
    if os.path.splitext(path.lower())[1] in SKIP_EXTENSIONS:
        return None
    return urlunsplit((scheme, netloc, path, parts.query, ""))


def host_of(url: str) -> str:
    return urlsplit(url).netloc


def base_of(url: str) -> str:
    parts = urlsplit(url)
    return f"{parts.scheme}://{parts.netloc}"


# ----------------------------------------------------------------------- Politeness

class RobotsCache:
    """Caches one robots.txt parser per host.

    Failure policy (documented so it is easy to audit):
      * 401/403 on robots.txt  -> the whole site is treated as disallowed.
      * 404 or other 4xx       -> no robots rules, crawling is allowed.
      * network error or 5xx   -> disallowed for now, and NOT cached, so it is retried later.
    """

    def __init__(self, session: requests.Session, timeout: float):
        self.session = session
        self.timeout = timeout
        self._parsers: dict[str, robotparser.RobotFileParser] = {}

    def parser_for(self, url: str) -> robotparser.RobotFileParser:
        host = host_of(url)
        if host in self._parsers:
            return self._parsers[host]
        rp = robotparser.RobotFileParser()
        robots_url = f"{base_of(url)}/robots.txt"
        try:
            resp = self.session.get(robots_url, timeout=self.timeout)
            if resp.status_code in (401, 403):
                rp.disallow_all = True
                log.warning("robots.txt %s returned %s: site treated as disallowed", host, resp.status_code)
            elif resp.status_code >= 400 and resp.status_code < 500:
                rp.allow_all = True
            elif resp.status_code == 200:
                rp.parse(resp.text.splitlines())
            else:
                rp.disallow_all = True
                log.warning("robots.txt %s returned %s: skipping host for now", host, resp.status_code)
                return rp  # not cached, so the next call retries
            self._parsers[host] = rp
        except requests.RequestException as exc:
            log.warning("robots.txt %s unreachable (%s): skipping host for now", host, exc.__class__.__name__)
            rp.disallow_all = True
        return rp

    def allowed(self, url: str) -> bool:
        return self.parser_for(url).can_fetch(USER_AGENT, url)

    def crawl_delay(self, url: str) -> Optional[float]:
        value = self.parser_for(url).crawl_delay(USER_AGENT)
        try:
            return float(value) if value is not None else None
        except (TypeError, ValueError):
            return None

    def sitemaps_for(self, url: str) -> list[str]:
        rp = self.parser_for(url)
        found = []
        try:
            found = rp.site_maps() or []
        except AttributeError:  # Python < 3.8
            pass
        return found


class HostThrottle:
    """Sleeps so that consecutive requests to the same host are at least `delay` seconds apart."""

    def __init__(self) -> None:
        self._last: dict[str, float] = {}

    def wait(self, host: str, delay: float) -> None:
        last = self._last.get(host)
        if last is not None:
            remaining = delay - (time.monotonic() - last)
            if remaining > 0:
                time.sleep(remaining)
        self._last[host] = time.monotonic()


# -------------------------------------------------------------------------- Fetch

@dataclass
class FetchResult:
    url: str
    status: Optional[int]
    content_type: str
    text: str
    error: Optional[str] = None


def fetch_page(session: requests.Session, url: str, timeout: float, max_bytes: int) -> FetchResult:
    """Download one page. Never raises: every failure becomes a FetchResult with an error."""
    try:
        resp = session.get(url, timeout=timeout, stream=True, allow_redirects=True)
    except requests.TooManyRedirects:
        return FetchResult(url, None, "", "", "too many redirects")
    except requests.RequestException as exc:
        return FetchResult(url, None, "", "", f"network error: {exc.__class__.__name__}")

    final_url = canonicalize(resp.url) or resp.url
    ctype = resp.headers.get("Content-Type", "").split(";")[0].strip().lower()
    try:
        if resp.status_code != 200:
            return FetchResult(final_url, resp.status_code, ctype, "", f"HTTP {resp.status_code}")
        if "html" not in ctype:
            return FetchResult(final_url, resp.status_code, ctype, "", "not an HTML page")
        # Read at most max_bytes so one huge page cannot exhaust memory.
        chunks, total = [], 0
        for chunk in resp.iter_content(chunk_size=65536):
            total += len(chunk)
            chunks.append(chunk)
            if total >= max_bytes:
                break
        text = b"".join(chunks).decode(resp.encoding or "utf-8", errors="replace")
        return FetchResult(final_url, 200, ctype, text)
    finally:
        resp.close()


# ------------------------------------------------------------------------ Parsing

@dataclass
class PageData:
    url: str
    canonical_url: str
    title: str
    meta_description: str
    headings: str
    body: str
    word_count: int
    status_code: int
    content_type: str
    content_hash: str
    outlinks: list[str] = field(default_factory=list)
    crawled_at: str = ""


def _make_soup(html: str) -> BeautifulSoup:
    # lxml is faster and more forgiving; fall back to the standard library parser if it is missing.
    try:
        return BeautifulSoup(html, "lxml")
    except FeatureNotFound:
        return BeautifulSoup(html, "html.parser")


def tokenize(text: str) -> list[str]:
    return [t.lower() for t in TOKEN_RE.findall(text)]


def parse_page(url: str, html: str, status: int, content_type: str) -> PageData:
    soup = _make_soup(html)

    # Links are collected before noisy tags are removed, so navigation links are kept for the graph.
    outlinks: list[str] = []
    seen_links: set[str] = set()
    for a in soup.find_all("a", href=True):
        target = canonicalize(a["href"], base=url)
        if target and target not in seen_links:
            seen_links.add(target)
            outlinks.append(target)

    canonical_tag = soup.find("link", rel=lambda v: v and "canonical" in v, href=True)
    canonical = canonicalize(canonical_tag["href"], base=url) if canonical_tag else None

    for tag in soup(NOISY_TAGS):
        tag.decompose()

    title = soup.title.get_text(strip=True) if soup.title else ""
    meta = soup.find("meta", attrs={"name": re.compile("^description$", re.I)})
    meta_description = (meta.get("content") or "").strip() if meta else ""
    headings = " | ".join(h.get_text(" ", strip=True) for h in soup.find_all(["h1", "h2"])[:20])

    root = soup.body or soup
    body = re.sub(r"\s+", " ", root.get_text(" ", strip=True)).strip()
    word_count = len(tokenize(body))
    content_hash = hashlib.sha256(body.encode("utf-8")).hexdigest()

    return PageData(
        url=url,
        canonical_url=canonical or url,
        title=title,
        meta_description=meta_description,
        headings=headings,
        body=body,
        word_count=word_count,
        status_code=status,
        content_type=content_type,
        content_hash=content_hash,
        outlinks=outlinks,
        crawled_at=datetime.now(timezone.utc).isoformat(timespec="seconds"),
    )


# ------------------------------------------------------------------------ Storage

SCHEMA = """
CREATE TABLE IF NOT EXISTS pages (
    id               INTEGER PRIMARY KEY,
    url              TEXT UNIQUE NOT NULL,
    canonical_url    TEXT,
    title            TEXT,
    meta_description TEXT,
    headings         TEXT,
    body             TEXT,
    word_count       INTEGER,
    status_code      INTEGER,
    content_type     TEXT,
    content_hash     TEXT,
    depth            INTEGER,
    outlinks         TEXT,
    crawled_at       TEXT
);
CREATE INDEX IF NOT EXISTS idx_pages_hash ON pages(content_hash);
CREATE TABLE IF NOT EXISTS postings (
    term        TEXT NOT NULL,
    page_id     INTEGER NOT NULL,
    tf          INTEGER NOT NULL,
    title_hits  INTEGER NOT NULL,
    PRIMARY KEY (term, page_id)
);
CREATE INDEX IF NOT EXISTS idx_postings_term ON postings(term);
"""


class Index:
    """SQLite storage. Uses FTS5 when the SQLite build has it, otherwise the postings table."""

    def __init__(self, path: str, use_fts: bool = True):
        self.conn = sqlite3.connect(path)
        self.conn.row_factory = sqlite3.Row
        self.conn.execute("PRAGMA journal_mode=WAL")
        self.conn.executescript(SCHEMA)
        self.fts = use_fts and self._create_fts()
        if not self.fts:
            log.info("FTS5 not in use: searching with the pure-Python postings index")

    def _create_fts(self) -> bool:
        try:
            self.conn.execute(
                "CREATE VIRTUAL TABLE IF NOT EXISTS pages_fts USING fts5("
                "title, headings, body, tokenize='unicode61 remove_diacritics 2')"
            )
            return True
        except sqlite3.OperationalError:
            return False

    def page_id_for(self, url: str) -> Optional[int]:
        row = self.conn.execute("SELECT id FROM pages WHERE url = ?", (url,)).fetchone()
        return row["id"] if row else None

    def upsert(self, page: PageData, depth: int) -> int:
        values = (
            page.canonical_url, page.title, page.meta_description, page.headings, page.body,
            page.word_count, page.status_code, page.content_type, page.content_hash,
            depth, "\n".join(page.outlinks), page.crawled_at,
        )
        pid = self.page_id_for(page.url)
        if pid is None:
            cur = self.conn.execute(
                "INSERT INTO pages (url, canonical_url, title, meta_description, headings, body, "
                "word_count, status_code, content_type, content_hash, depth, outlinks, crawled_at) "
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                (page.url,) + values,
            )
            pid = cur.lastrowid
        else:
            self.conn.execute(
                "UPDATE pages SET canonical_url=?, title=?, meta_description=?, headings=?, body=?, "
                "word_count=?, status_code=?, content_type=?, content_hash=?, depth=?, outlinks=?, "
                "crawled_at=? WHERE id=?",
                values + (pid,),
            )
        self._refresh_index(pid, page)
        return pid

    def _refresh_index(self, pid: int, page: PageData) -> None:
        if self.fts:
            # FTS rows are keyed by the page id, so an update replaces the old row.
            self.conn.execute("DELETE FROM pages_fts WHERE rowid = ?", (pid,))
            self.conn.execute(
                "INSERT INTO pages_fts (rowid, title, headings, body) VALUES (?, ?, ?, ?)",
                (pid, page.title, page.headings, page.body),
            )
            return
        self.conn.execute("DELETE FROM postings WHERE page_id = ?", (pid,))
        body_tf = Counter(tokenize(page.body))
        title_tf = Counter(tokenize(f"{page.title} {page.headings}"))
        rows = [(term, pid, tf, title_tf.get(term, 0)) for term, tf in body_tf.items()]
        rows += [(term, pid, 0, n) for term, n in title_tf.items() if term not in body_tf]
        self.conn.executemany("INSERT INTO postings (term, page_id, tf, title_hits) VALUES (?, ?, ?, ?)", rows)

    def duplicates_of(self, content_hash: str, url: str) -> list[str]:
        rows = self.conn.execute(
            "SELECT url FROM pages WHERE content_hash = ? AND url != ? LIMIT 5", (content_hash, url)
        ).fetchall()
        return [r["url"] for r in rows]

    def commit(self) -> None:
        self.conn.commit()

    def close(self) -> None:
        self.conn.commit()
        self.conn.close()

    def stats(self) -> dict:
        pages = self.conn.execute("SELECT COUNT(*) AS n, COALESCE(SUM(word_count),0) AS w FROM pages").fetchone()
        return {"pages": pages["n"], "words": pages["w"], "fts5": self.fts}

    # ------------------------------------------------------------------ search

    def search(self, query: str, limit: int = 10) -> list[dict]:
        terms = [t for t in tokenize(query) if t not in STOPWORDS] or tokenize(query)
        if not terms:
            return []
        scored = self._search_fts(terms, limit) if self.fts else self._search_postings(terms, limit)
        results = []
        for score, row in scored:
            results.append({
                "score": round(score, 4),
                "title": row["title"] or row["url"],
                "url": row["url"],
                "snippet": make_snippet(row["body"] or "", terms),
            })
        return results

    def _search_fts(self, terms: list[str], limit: int):
        # Terms are plain word tokens, so they are safe as FTS5 barewords; "*" enables prefix matching.
        match = " OR ".join(f"{t}*" for t in terms)
        # bm25 column weights: title x10, headings x4, body x1. bm25() is lower for better matches.
        sql = (
            "SELECT p.id, p.url, p.title, p.body, bm25(pages_fts, 10.0, 4.0, 1.0) AS rank "
            "FROM pages_fts JOIN pages p ON p.id = pages_fts.rowid "
            "WHERE pages_fts MATCH ? ORDER BY rank LIMIT ?"
        )
        try:
            rows = self.conn.execute(sql, (match, limit)).fetchall()
        except sqlite3.OperationalError as exc:
            log.error("search query failed: %s", exc)
            return []
        return [(-row["rank"], row) for row in rows]

    def _search_postings(self, terms: list[str], limit: int):
        # Pure-Python TF-IDF with a title bonus and light length normalization.
        total_pages = self.conn.execute("SELECT COUNT(*) FROM pages").fetchone()[0]
        if total_pages == 0:
            return []
        marks = ",".join("?" * len(terms))
        postings = self.conn.execute(
            f"SELECT term, page_id, tf, title_hits FROM postings WHERE term IN ({marks})", terms
        ).fetchall()
        df = Counter(row["term"] for row in postings if row["tf"] > 0 or row["title_hits"] > 0)
        scores: Counter = Counter()
        for row in postings:
            idf = math.log(1 + total_pages / (1 + df[row["term"]]))
            tf_weight = 1 + math.log(row["tf"]) if row["tf"] > 0 else 0.0
            scores[row["page_id"]] += (tf_weight + 3.0 * row["title_hits"]) * idf
        if not scores:
            return []
        top = scores.most_common(limit * 3)
        out = []
        for pid, raw in top:
            row = self.conn.execute("SELECT id, url, title, body, word_count FROM pages WHERE id = ?", (pid,)).fetchone()
            if row is None:
                continue
            normalized = raw / math.log(2 + (row["word_count"] or 0))  # long pages must earn their score
            out.append((normalized, row))
        out.sort(key=lambda item: item[0], reverse=True)
        return out[:limit]


def make_snippet(body: str, terms: list[str], width: int = 200) -> str:
    """A short excerpt around the first matched term, with matches wrapped in [brackets]."""
    if not body:
        return ""
    first = None
    for term in terms:
        m = re.search(re.escape(term), body, flags=re.IGNORECASE)
        if m and (first is None or m.start() < first.start()):
            first = m
    if first is None:
        excerpt = body[:width]
        return excerpt + ("..." if len(body) > width else "")
    start = max(0, first.start() - width // 3)
    end = min(len(body), start + width)
    excerpt = body[start:end]
    for term in terms:
        excerpt = re.sub(f"({re.escape(term)})", r"[\1]", excerpt, flags=re.IGNORECASE)
    return ("..." if start > 0 else "") + excerpt + ("..." if end < len(body) else "")


# ------------------------------------------------------------------------ Topics
# Topic presets keep the index focused. A page is stored only if it mentions at least one
# term; its links are still followed so the crawl can reach relevant pages.
CULINARY_TERMS = [
    "sri lankan food", "rice and curry", "curry", "kottu", "hopper", "string hopper", "sambol",
    "kiribath", "wade", "lunu miris", "recipe", "restaurant", "dhal", "roti",
    "කිරිබත්", "කොත්තු", "ආප්ප", "සම්බෝල", "කරි",
]
TOURISM_TERMS = [
    "sri lanka", "travel", "tourism", "hotel", "beach", "temple", "sigiriya", "ella", "kandy",
    "galle", "nuwara eliya", "yala", "mirissa", "trincomalee", "arugam bay", "jaffna",
    "ශ්‍රී ලංකා", "සංචාර",
]
TOPIC_PRESETS = {"culinary": CULINARY_TERMS, "tourism": TOURISM_TERMS, "both": CULINARY_TERMS + TOURISM_TERMS}


def topic_match(text: str, terms: list[str]) -> bool:
    """True if any topic term appears in the text. Case-insensitive substring match, which also
    works for Sinhala and Tamil script (where \\w word boundaries are unreliable)."""
    low = text.lower()
    return any(term.lower() in low for term in terms)


# ------------------------------------------------------------------------ Crawler

@dataclass
class CrawlConfig:
    seeds: list[str]
    max_pages: int = 100
    max_depth: int = 2
    delay: float = 1.0
    timeout: float = 15.0
    max_bytes: int = 2_000_000
    use_sitemaps: bool = False
    same_domain_only: bool = True
    allowed_domains: list[str] = field(default_factory=list)
    topic_terms: list[str] = field(default_factory=list)  # empty = store every HTML page


class Crawler:
    def __init__(self, index: Index, cfg: CrawlConfig):
        self.index = index
        self.cfg = cfg
        self.session = requests.Session()
        self.session.headers.update({"User-Agent": USER_AGENT, "Accept": "text/html,*/*;q=0.5"})
        self.session.max_redirects = 5
        self.robots = RobotsCache(self.session, cfg.timeout)
        self.throttle = HostThrottle()
        self.frontier: deque[tuple[str, int]] = deque()
        self.seen: set[str] = set()
        self.allowed_hosts = self._build_allowed_hosts()
        self.stats = Counter()

    def _build_allowed_hosts(self) -> set[str]:
        hosts = {host_of(s) for s in self.cfg.seeds}
        hosts.update(d.lower() for d in self.cfg.allowed_domains)
        return hosts

    def _host_allowed(self, url: str) -> bool:
        if not self.cfg.same_domain_only:
            return True
        host = host_of(url).split(":")[0]
        for allowed in self.allowed_hosts:
            domain = allowed.split(":")[0]
            if host == domain or host.endswith("." + domain):
                return True
        return False

    def enqueue(self, url: str, depth: int) -> bool:
        clean = canonicalize(url)
        if clean is None or clean in self.seen or not self._host_allowed(clean):
            return False
        self.seen.add(clean)
        self.frontier.append((clean, depth))
        return True

    def discover_sitemap_urls(self, seed: str) -> Iterable[str]:
        """Read sitemap URLs from robots.txt, falling back to /sitemap.xml, following sitemap indexes."""
        self.robots.parser_for(seed)  # load robots.txt once for this host
        candidates = self.robots.sitemaps_for(seed) or [f"{base_of(seed)}/sitemap.xml"]
        pending = [(c, 0) for c in candidates]
        visited: set[str] = set()
        while pending:
            sitemap_url, level = pending.pop()
            if sitemap_url in visited or level > 2:
                continue
            visited.add(sitemap_url)
            try:
                resp = self.session.get(sitemap_url, timeout=self.cfg.timeout)
            except requests.RequestException as exc:
                log.warning("sitemap %s failed: %s", sitemap_url, exc.__class__.__name__)
                continue
            if resp.status_code != 200:
                log.info("sitemap %s returned HTTP %s", sitemap_url, resp.status_code)
                continue
            payload = resp.content
            if sitemap_url.endswith(".gz"):
                try:
                    payload = gzip.decompress(payload)
                except OSError:
                    continue
            try:
                root = ET.fromstring(payload)
            except ET.ParseError as exc:
                log.warning("sitemap %s is not valid XML: %s", sitemap_url, exc)
                continue
            is_index = root.tag.endswith("sitemapindex")
            locs = [el.text.strip() for el in root.iter() if el.tag.endswith("loc") and el.text]
            if is_index:
                pending.extend((loc, level + 1) for loc in locs)
            else:
                log.info("sitemap %s lists %d URLs", sitemap_url, len(locs))
                yield from locs

    def run(self) -> dict:
        for seed in self.cfg.seeds:
            self.enqueue(seed, 0)
        if self.cfg.use_sitemaps:
            for seed in self.cfg.seeds:
                for url in self.discover_sitemap_urls(seed):
                    self.enqueue(url, 0)
        log.info("frontier ready: %d URLs queued", len(self.frontier))

        stored = 0
        while self.frontier and stored < self.cfg.max_pages:
            url, depth = self.frontier.popleft()

            if not self.robots.allowed(url):
                self.stats["robots_blocked"] += 1
                log.info("robots.txt disallows %s, skipping", url)
                continue

            crawl_delay = self.robots.crawl_delay(url) or 0.0
            self.throttle.wait(host_of(url), max(self.cfg.delay, crawl_delay))

            result = fetch_page(self.session, url, self.cfg.timeout, self.cfg.max_bytes)
            if result.error:
                self.stats["fetch_errors"] += 1
                log.warning("skip %s: %s", url, result.error)
                continue

            page = parse_page(result.url, result.text, result.status or 200, result.content_type)
            if page.canonical_url != page.url and self._host_allowed(page.canonical_url):
                # The page declares a different primary URL. Index it under the canonical one.
                self.seen.add(page.canonical_url)
            if self.cfg.topic_terms and not topic_match(f"{page.title} {page.headings} {page.body}", self.cfg.topic_terms):
                self.stats["off_topic"] += 1
                log.info("off-topic, not stored: %s", page.url)
                if depth < self.cfg.max_depth:
                    for link in page.outlinks:
                        self.enqueue(link, depth + 1)
                continue
            dupes = self.index.duplicates_of(page.content_hash, page.url)
            if dupes:
                self.stats["duplicates"] += 1
                log.info("%s has the same content as %s", page.url, dupes[0])

            self.index.upsert(page, depth)
            stored += 1
            self.stats["stored"] += 1
            log.info("[%d/%d] depth=%d words=%d %s", stored, self.cfg.max_pages, depth, page.word_count, page.url)

            if depth < self.cfg.max_depth:
                for link in page.outlinks:
                    self.enqueue(link, depth + 1)
            if stored % 20 == 0:
                self.index.commit()

        self.index.commit()
        return dict(self.stats)


# ---------------------------------------------------------------- Index-on-open
# Open-index: when someone opens a result, the bot fetches that one page and adds it to the index.
# A server that fetches user-supplied URLs must never reach private networks (SSRF). The guard below
# refuses anything that is not plain http(s) to a public address.

BLOCKED_HOSTNAMES = {"localhost", "localhost.localdomain", "metadata.google.internal"}


def ssrf_guard(url: str, resolve=socket.getaddrinfo) -> tuple[bool, str]:
    """Return (ok, reason). ok=True only for http(s) URLs whose every address is public."""
    try:
        parts = urlsplit(url.strip())
    except ValueError:
        return False, "bad URL"
    if parts.scheme not in ("http", "https"):
        return False, "only http and https are allowed"
    host = (parts.hostname or "").lower().rstrip(".")
    if not host:
        return False, "no host"
    if host in BLOCKED_HOSTNAMES or host.endswith(".localhost") or host.endswith(".internal"):
        return False, "internal host name"
    candidates = []
    try:
        candidates.append(ipaddress.ip_address(host))
    except ValueError:
        try:
            infos = resolve(host, parts.port or (443 if parts.scheme == "https" else 80), type=socket.SOCK_STREAM)
        except OSError:
            return False, "host does not resolve"
        for info in infos:
            candidates.append(ipaddress.ip_address(info[4][0]))
    for ip in candidates:
        if (ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_multicast
                or ip.is_reserved or ip.is_unspecified):
            return False, "address is not public"
    return True, "ok"


class OpenIndexLimiter:
    """Per-host cooldown plus an hourly cap, so a free server is not overloaded."""

    def __init__(self, per_host_seconds: float = 30.0, per_hour: int = 200):
        self.per_host_seconds = per_host_seconds
        self.per_hour = per_hour
        self._last: dict[str, float] = {}
        self._hour: list[float] = []

    def allow(self, host: str, now: float | None = None) -> tuple[bool, str]:
        now = time.monotonic() if now is None else now
        self._hour = [t for t in self._hour if now - t < 3600]
        if len(self._hour) >= self.per_hour:
            return False, "hourly limit reached, try later"
        last = self._last.get(host)
        if last is not None and now - last < self.per_host_seconds:
            return False, "this site was indexed a moment ago"
        self._last[host] = now
        self._hour.append(now)
        return True, "ok"


def index_one_page(url: str, index: "Index", session: requests.Session, timeout: float = 10.0,
                   max_bytes: int = 2_000_000, respect_robots: bool = True, resolve=socket.getaddrinfo) -> dict:
    """Fetch one page, obey robots.txt, store it. Returns a small status dict for the API."""
    clean = canonicalize(url)
    if clean is None:
        return {"status": "rejected", "reason": "not a valid http(s) URL"}
    ok, reason = ssrf_guard(clean, resolve)
    if not ok:
        return {"status": "rejected", "reason": reason}
    if respect_robots:
        robots = RobotsCache(session, timeout)
        if not robots.allowed(clean):
            return {"status": "blocked", "reason": "robots.txt disallows this page"}
    result = fetch_page(session, clean, timeout, max_bytes)
    if result.error:
        return {"status": "failed", "reason": result.error}
    page = parse_page(result.url, result.text, result.status or 200, result.content_type)
    index.upsert(page, depth=0)
    index.commit()
    return {"status": "indexed", "url": page.url, "title": page.title, "words": page.word_count}


# ------------------------------------------------------------------------ Server

def make_handler(index: "Index", allow_open_index: bool = False):
    limiter = OpenIndexLimiter()
    session = requests.Session()
    session.headers.update({"User-Agent": USER_AGENT})

    class SearchHandler(BaseHTTPRequestHandler):
        def do_OPTIONS(self):  # noqa: N802 (CORS preflight for the browser's POST /index)
            self.send_response(204)
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")
            self.send_header("Access-Control-Max-Age", "600")
            self.end_headers()

        def do_POST(self):  # noqa: N802
            url = urlsplit(self.path)
            if url.path != "/index":
                return self._send(404, {"error": "use POST /index with JSON {url}"})
            if not allow_open_index:
                return self._send(403, {"error": "open-index is disabled on this server"})
            try:
                length = min(int(self.headers.get("Content-Length", "0")), 4096)
                body = json.loads(self.rfile.read(length) or b"{}")
            except (ValueError, json.JSONDecodeError):
                return self._send(400, {"error": "send JSON {url}"})
            target = str(body.get("url", ""))[:2000]
            host = urlsplit(target).hostname or ""
            allowed, why = limiter.allow(host)
            if not allowed:
                return self._send(429, {"error": why})
            return self._send(200, index_one_page(target, index, session))

        def do_GET(self):  # noqa: N802 (stdlib naming)
            url = urlsplit(self.path)
            if url.path != "/search":
                return self._send(404, {"error": "use /search?q=...&limit=10"})
            qs = parse_qs(url.query)
            q = (qs.get("q", [""])[0] or "").strip()[:200]
            try:
                limit = min(50, max(1, int(qs.get("limit", ["10"])[0])))
            except ValueError:
                limit = 10
            if not q:
                return self._send(400, {"error": "missing q"})
            return self._send(200, {"query": q, "results": index.search(q, limit=limit)})

        def _send(self, code: int, payload: dict):
            body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
            self.send_response(code)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, fmt, *args):  # keep the console quiet
            log.debug("%s - %s", self.address_string(), fmt % args)

    return SearchHandler


def serve(index: "Index", host: str, port: int, allow_open_index: bool = False) -> None:
    httpd = HTTPServer((host, port), make_handler(index, allow_open_index))
    log.info("search API on http://%s:%d/search?q=... (Ctrl+C to stop)", host, port)
    try:
        httpd.serve_forever()
    finally:
        httpd.server_close()


# ---------------------------------------------------------------------------- CLI

def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(description="Ethical local web crawler and search indexer (no Google APIs).")
    p.add_argument("--db", default="crawl_index.db", help="SQLite database file (default: crawl_index.db)")
    p.add_argument("--no-fts", action="store_true", help="Force the pure-Python search index")
    p.add_argument("-v", "--verbose", action="store_true", help="Show debug logs")
    sub = p.add_subparsers(dest="command", required=True)

    c = sub.add_parser("crawl", help="Crawl from seed URLs and/or sitemaps")
    c.add_argument("--seed", action="append", required=True, help="Seed URL (repeatable)")
    c.add_argument("--sitemap", action="store_true", help="Also read sitemap URLs (robots.txt, then /sitemap.xml)")
    c.add_argument("--max-pages", type=int, default=100)
    c.add_argument("--max-depth", type=int, default=2)
    c.add_argument("--delay", type=float, default=1.0, help="Seconds between requests to one host")
    c.add_argument("--timeout", type=float, default=15.0)
    c.add_argument("--allow-domain", action="append", default=[], help="Extra domain to crawl (repeatable)")
    c.add_argument("--cross-domain", action="store_true", help="Follow links to any domain (off by default)")
    c.add_argument("--topic", choices=sorted(TOPIC_PRESETS), help="Store only pages that match this topic preset")
    c.add_argument("--topic-file", help="Text file with one extra topic term per line")

    s = sub.add_parser("search", help="Search the local index")
    s.add_argument("query")
    s.add_argument("--limit", type=int, default=10)

    sub.add_parser("stats", help="Show index statistics")
    v = sub.add_parser("serve", help="Run a JSON search API over the index")
    v.add_argument("--host", default="127.0.0.1")
    v.add_argument("--port", type=int, default=8787)
    v.add_argument("--allow-open-index", action="store_true", help="Let POST /index add a page to the index")
    return p


def topic_terms_from_args(args) -> list[str]:
    terms = list(TOPIC_PRESETS[args.topic]) if getattr(args, "topic", None) else []
    if getattr(args, "topic_file", None):
        with open(args.topic_file, encoding="utf-8") as fh:
            terms += [line.strip() for line in fh if line.strip() and not line.startswith("#")]
    return terms


def main(argv: Optional[list[str]] = None) -> int:
    args = build_parser().parse_args(argv)
    logging.basicConfig(
        level=logging.DEBUG if args.verbose else logging.INFO,
        format="%(asctime)s %(levelname)-7s %(message)s",
        datefmt="%H:%M:%S",
    )
    index = Index(args.db, use_fts=not args.no_fts)
    try:
        if args.command == "crawl":
            seeds = [canonicalize(s) for s in args.seed]
            seeds = [s for s in seeds if s]
            if not seeds:
                log.error("no valid http(s) seed URLs given")
                return 2
            cfg = CrawlConfig(
                seeds=seeds, max_pages=args.max_pages, max_depth=args.max_depth, delay=args.delay,
                timeout=args.timeout, use_sitemaps=args.sitemap, same_domain_only=not args.cross_domain,
                allowed_domains=args.allow_domain,
                topic_terms=topic_terms_from_args(args),
            )
            log.info("crawl started: seeds=%s max_pages=%d max_depth=%d delay=%.2fs",
                     seeds, cfg.max_pages, cfg.max_depth, cfg.delay)
            try:
                summary = Crawler(index, cfg).run()
            except KeyboardInterrupt:
                log.warning("interrupted: progress saved")
                summary = {"interrupted": True}
            print("Crawl summary:", summary)
        elif args.command == "search":
            hits = index.search(args.query, limit=args.limit)
            if not hits:
                print("No matches.")
            for i, hit in enumerate(hits, 1):
                print(f"{i}. {hit['title']}\n   {hit['url']}\n   score={hit['score']}\n   {hit['snippet']}\n")
        elif args.command == "stats":
            print("Index stats:", index.stats())
        elif args.command == "serve":
            serve(index, args.host, args.port, allow_open_index=args.allow_open_index)
    finally:
        index.close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
