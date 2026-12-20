-- RESearchBot D1 index (env.DB). The Worker also creates these lazily on
-- first crawl (ensureD1), so this file is for explicit setup/inspection.
CREATE TABLE IF NOT EXISTS pages (
  id TEXT PRIMARY KEY, url TEXT, title TEXT, desc TEXT, snippet TEXT,
  host TEXT, hash TEXT, at INTEGER
);
CREATE TABLE IF NOT EXISTS postings (
  term TEXT, page_id TEXT, score INTEGER, PRIMARY KEY (term, page_id)
);
CREATE INDEX IF NOT EXISTS postings_term ON postings (term, score DESC);
CREATE TABLE IF NOT EXISTS crawl_queue (
  url TEXT PRIMARY KEY, depth INTEGER, src TEXT, priority INTEGER, at INTEGER
);
