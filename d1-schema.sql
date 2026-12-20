-- RESearchBot D1 index (env.DB). The Worker also creates/migrates these
-- lazily on first crawl (ensureD1), so this file is for explicit setup.
-- pages holds web pages AND file/image metadata (kind: page|pdf|doc|sheet|
-- slides|text|image); image = og:image / image URL; content_type from HEAD.
CREATE TABLE IF NOT EXISTS pages (
  id TEXT PRIMARY KEY, url TEXT, title TEXT, desc TEXT, snippet TEXT,
  host TEXT, hash TEXT, at INTEGER,
  kind TEXT DEFAULT 'page', image TEXT, content_type TEXT
);
CREATE INDEX IF NOT EXISTS pages_at ON pages (at);
CREATE INDEX IF NOT EXISTS pages_host ON pages (host);
CREATE TABLE IF NOT EXISTS postings (
  term TEXT, page_id TEXT, score INTEGER, PRIMARY KEY (term, page_id)
);
CREATE INDEX IF NOT EXISTS postings_term ON postings (term, score DESC);
-- tries/next_at: transient failures retry with backoff instead of dropping.
CREATE TABLE IF NOT EXISTS crawl_queue (
  url TEXT PRIMARY KEY, depth INTEGER, src TEXT, priority INTEGER, at INTEGER,
  tries INTEGER DEFAULT 0, next_at INTEGER DEFAULT 0
);
-- v159 abilities: lang/published/structured, link authority, change-rate
-- recrawl (recrawl_h/next_crawl/changes), conditional GET validators.
-- (Worker ensureD1 adds these lazily; listed here for explicit setup.)
-- ALTER TABLE pages ADD COLUMN lang TEXT; ... authority REAL; etag TEXT; etc.
