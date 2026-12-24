#!/usr/bin/env python3
"""Check every link in the site's content (docs and sources) still resolves.

    python3 tools/check_links.py

Broken links (404, 410, DNS errors) fail the check. Anything that fails is tried once more after a short wait. Sites that
block automated requests (401, 403, 429), or are down for the moment (timeouts, dropped connections, 5xx errors), are
reported as warnings, since they usually work in a browser or later on. So are 404s from sites in BOT_404, which answer
automated requests with "not found" although the page works in a browser. Standard library only.
"""
import concurrent.futures as cf
import pathlib
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
FILES = sorted((ROOT / "content").glob("*.js")) + [ROOT / "course" / "lessons.js"] + [ROOT / "README.md"]
# Local addresses, and made-up ones in examples (.test and example.com are reserved for that)
SKIP = re.compile(r"127\.0\.0\.1|localhost|example\.com|https?://[^/]+\.test(?:/|$)|cdn\.jsdelivr\.net/pyodide/v[\d.]+/full/$")
BOT_404 = {"www.kaggle.com"}  # checked by hand in a browser: the pages exist
UA = "Mozilla/5.0 (meh.DataScience link check; +https://mehtastable.github.io/mehDataScience/)"


def urls():
    found = set()
    for f in FILES:
        for u in re.findall(r"https?://[^\s\"'`<>)\]]+", f.read_text(encoding="utf-8")):
            u = u.rstrip(".,;*")  # trailing punctuation, and Markdown bold (**url**)
            if not SKIP.search(u):
                found.add(u)
    return sorted(found)


def check(url):
    for method in ("HEAD", "GET"):
        req = urllib.request.Request(url, method=method, headers={"User-Agent": UA})
        try:
            with urllib.request.urlopen(req, timeout=25) as r:
                return url, r.status, ""
        except urllib.error.HTTPError as e:
            if method == "HEAD" and e.code in (400, 403, 405, 501):
                continue  # some servers reject HEAD; retry with GET
            return url, e.code, ""
        except Exception as e:  # DNS failure, timeout, TLS
            if method == "HEAD":
                continue
            cause = getattr(e, "reason", e)  # urllib wraps errors made while connecting in URLError
            if isinstance(cause, TimeoutError):
                return url, None, "timeout"
            return url, None, type(cause if isinstance(cause, Exception) else e).__name__
    return url, None, "no response"


def temporary(status, err):
    return err in ("timeout", "ConnectionResetError", "RemoteDisconnected") or bool(status and status >= 500)


def main():
    todo = urls()
    broken, warn = [], []
    with cf.ThreadPoolExecutor(8) as ex:
        failed = [r for r in ex.map(check, todo) if not (r[1] and r[1] < 400)]
        if failed:
            time.sleep(10)
        for url, status, err in ex.map(check, [r[0] for r in failed]):
            if status and status < 400:
                continue
            bot = status == 404 and urllib.parse.urlsplit(url).hostname in BOT_404
            (warn if bot or status in (401, 403, 429) or temporary(status, err) else broken).append((url, status or err))
    for url, s in warn:
        print(f"warn  {s}  {url}")
    for url, s in broken:
        print(f"BROKEN {s}  {url}")
    print(f"\n{len(todo)} links checked: {len(broken)} broken, {len(warn)} could not be checked automatically")
    sys.exit(1 if broken else 0)


if __name__ == "__main__":
    main()
