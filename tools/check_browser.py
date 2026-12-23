#!/usr/bin/env python3
"""Check that the examples marked "Run in browser" work on Pyodide's library versions.

This runs on desktop Python with the versions from requirements-browser.txt, which is close to what the
in-browser Python (Pyodide) provides. It catches API differences, which is the common way an example breaks
in the browser. It doesn't test Pyodide itself: open the site and press Run for that.

    python3 -m venv .venv-browser && . .venv-browser/bin/activate
    pip install -r requirements-browser.txt && pip install --no-deps -r requirements-browser-nodeps.txt
    python tools/check_browser.py            # all browser-runnable examples
    python tools/check_browser.py shap pca   # just these

Exits with status 1 if any example fails.
"""
import json
import os
import pathlib
import subprocess
import sys
import tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from run_examples import DUMP_JS  # noqa: E402

PRELUDE = f"import sys; sys.path.insert(0, {str(ROOT / 'assets' / 'py')!r}); import compat\n"


def main():
    env_js = (ROOT / "content" / "env.js").read_text(encoding="utf-8")
    info = json.loads(env_js[env_js.index("=") + 1:].strip().rstrip(";"))
    entries = json.loads(subprocess.run(["node", "-e", DUMP_JS], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
    only = set(sys.argv[1:])
    todo = [e for e in entries if info["entries"][e["id"]]["browser"]["runs"] and (not only or e["id"] in only)]
    failures = []
    env = dict(os.environ, MPLBACKEND="Agg", PYTHONWARNINGS="ignore")
    for e in todo:
        with tempfile.TemporaryDirectory() as d:
            f = pathlib.Path(d) / "example.py"
            f.write_text(PRELUDE + e["code"], encoding="utf-8")
            try:
                r = subprocess.run([sys.executable, str(f)], cwd=d, env=env, capture_output=True, text=True, timeout=300)
                ok, err = r.returncode == 0, r.stderr
            except subprocess.TimeoutExpired:
                ok, err = False, "timed out after 300 s"
        last = [l for l in err.strip().splitlines() if l.strip() and "browser compatibility" not in l]
        print(f"{'ok  ' if ok else 'FAIL'} {e['id']}" + ("" if ok else f"\n     {last[-1] if last else 'no output'}"))
        if not ok:
            failures.append(e["id"])
    print(f"\n{len(todo) - len(failures)} of {len(todo)} browser-runnable examples passed on these library versions")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
