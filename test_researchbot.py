"""Tests for the open-index safety rules and the single-page index path (no real internet needed)."""
import socket
import search_bot as sb

def fake_resolve(mapping):
    def _r(host, port, type=0):
        if host not in mapping:
            raise socket.gaierror("no such host")
        return [(socket.AF_INET, socket.SOCK_STREAM, 6, "", (ip, port)) for ip in mapping[host]]
    return _r

res = fake_resolve({"public.example": ["93.184.216.34"], "lan.example": ["192.168.1.10"],
                    "mixed.example": ["93.184.216.34", "10.0.0.5"]})
checks = []
def ck(name, cond): checks.append((name, bool(cond)))

ck("public https host allowed", sb.ssrf_guard("https://public.example/a", res)[0])
ck("public literal IP allowed", sb.ssrf_guard("https://8.8.8.8/", res)[0])
ck("file:// refused", not sb.ssrf_guard("file:///etc/passwd", res)[0])
ck("localhost refused", not sb.ssrf_guard("http://localhost:8080/", res)[0])
ck("127.0.0.1 refused", not sb.ssrf_guard("http://127.0.0.1/", res)[0])
ck("10.x literal refused", not sb.ssrf_guard("http://10.1.2.3/", res)[0])
ck("cloud metadata 169.254.169.254 refused", not sb.ssrf_guard("http://169.254.169.254/latest/meta-data", res)[0])
ck("IPv6 loopback refused", not sb.ssrf_guard("http://[::1]/", res)[0])
ck("name resolving to private LAN refused", not sb.ssrf_guard("http://lan.example/", res)[0])
ck("name with ANY private address refused", not sb.ssrf_guard("http://mixed.example/", res)[0])
ck("unresolvable host refused", not sb.ssrf_guard("http://nope.invalid/", res)[0])
ck("metadata.google.internal refused", not sb.ssrf_guard("http://metadata.google.internal/", res)[0])

lim = sb.OpenIndexLimiter(per_host_seconds=30, per_hour=3)
ck("first request to a host allowed", lim.allow("a.lk", now=0)[0])
ck("same host within 30 s refused", not lim.allow("a.lk", now=10)[0])
ck("other host allowed", lim.allow("b.lk", now=11)[0])
ck("third host allowed (cap is 3)", lim.allow("c.lk", now=12)[0])
ck("hourly cap stops the 4th", not lim.allow("d.lk", now=13)[0])
ck("cap resets after an hour", lim.allow("e.lk", now=3700)[0])

idx = sb.Index(":memory:", use_fts=False)
class FakeResp:
    status_code = 200; headers = {"Content-Type": "text/html"}; encoding = "utf-8"; url = "https://public.example/a"
    def iter_content(self, chunk_size=0):
        yield b"<html><head><title>Kottu guide</title></head><body><p>Kottu roti in Colombo.</p></body></html>"
    def close(self): pass
class FakeSession:
    headers = {}
    def get(self, url, **kw):
        return FakeResp()
sb.RobotsCache.allowed = lambda self, url: True
r = sb.index_one_page("https://public.example/a", idx, FakeSession(), respect_robots=False, resolve=res)
ck("single page gets indexed", r["status"] == "indexed" and r["title"] == "Kottu guide")
ck("indexed page can be searched", any("kottu" in h["title"].lower() for h in idx.search("kottu", 5)))
r2 = sb.index_one_page("http://127.0.0.1/x", idx, FakeSession(), respect_robots=False, resolve=res)
ck("private URL never fetched", r2["status"] == "rejected")

for name, ok in checks: print("✓" if ok else "✗", name)
print(sum(1 for _, ok in checks if ok), "/", len(checks), "passed")
