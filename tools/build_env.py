#!/usr/bin/env python3
"""Build content/env.js: the library versions behind every code example.

For each entry it records
  - desktop: the versions of the packages the example imports, read from the Python environment you run this in
    (the one you tested the examples with), plus a `pip install` line that recreates it;
  - browser: whether the example can run in the in-browser Python (Pyodide), which Pyodide packages it loads,
    which pure-Python packages it installs with micropip, and their versions.

Run it after updating your test environment or the Pyodide version (tools/pyodide-packages.json):

    python3 tools/build_env.py

Standard library only (plus node, used to read the entries).
"""
import ast
import importlib.metadata as md
import json
import pathlib
import platform
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from run_examples import DUMP_JS  # noqa: E402  (reads the entries the same way the test runner does)

PYO = json.loads((ROOT / "tools" / "pyodide-packages.json").read_text())

# Pure-Python packages the browser installs from PyPI with micropip (checked: every dependency is either bundled
# with Pyodide or has a pure-Python wheel). "deps": False skips a dependency pin that is stricter than needed.
MICROPIP = {
    "seaborn": {"install": ["seaborn==0.13.2"]},
    "dice_ml": {"install": ["dice-ml==0.12", "raiutils==0.4.3"]},
    "lifelines": {"install": ["lifelines==0.30.3", "autograd==1.9.1", "autograd-gamma==0.4.2",
                              "formulaic==1.2.2", "interface-meta==2.0.1"], "deps": False,
                  "load": ["numpy", "scipy", "pandas", "matplotlib", "wrapt", "narwhals", "typing-extensions"],
                  "why": "lifelines asks for pandas < 3 but runs on pandas 3, so it is installed without that check"},
}
# Desktop packages whose metadata pin is stricter than needed: pip refuses requirements.txt with them in it, so
# they go to requirements-nodeps.txt (installed with --no-deps) and their other dependencies to requirements.txt.
DESKTOP_NODEPS = {"lifelines": "asks for pandas < 3 but runs on pandas 3"}
# Packages an example needs without importing them by name
IMPLICIT = {"viz-styler": ["jinja2"]}
# Examples that cannot run in the browser, and why
DESKTOP_ONLY = {
    "tfidf": "downloads the 20 Newsgroups dataset, which the browser can't fetch",
    "viz-tables": "great_tables depends on a compiled library Pyodide doesn't provide",
    "pytorch-mlp": "PyTorch isn't available in Pyodide",
    "cnn": "PyTorch isn't available in Pyodide",
    "lstm": "PyTorch isn't available in Pyodide",
    "integrated-gradients": "PyTorch and Captum aren't available in Pyodide",
    "shap": "SHAP has compiled parts with no Pyodide build",
    "lime": "lime is published only as source, which micropip can't install",
    "hf-transformers": "Transformers needs PyTorch, which isn't available in Pyodide",
    "embeddings": "sentence-transformers needs PyTorch, which isn't available in Pyodide",
    "llm-api": "calls the Claude API, which needs an API key and a server-side request",
    "rag": "calls the Claude API, which needs an API key and a server-side request",
    "serve-fastapi": "runs a web server, which a browser tab can't host",
    "mlflow-tracking": "MLflow isn't available in Pyodide (it needs a database and a local server)",
}
STDLIB = set(sys.stdlib_module_names) | {"__future__"}

dist_of = md.packages_distributions()  # import name -> [distribution names] in this environment
pyo_by_import = {imp: name for name, p in PYO["packages"].items() for imp in p["imports"]}


def _optional(tree):
    """Imports inside `try: ... except ImportError:` are optional: the example runs without them."""
    opt = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Try) and any(
                isinstance(h.type, ast.Name) and h.type.id in ("ImportError", "ModuleNotFoundError") for h in node.handlers):
            for sub in node.body:
                for n in ast.walk(sub):
                    if isinstance(n, ast.Import):
                        opt |= {a.name.split(".")[0] for a in n.names}
                    elif isinstance(n, ast.ImportFrom) and n.module:
                        opt.add(n.module.split(".")[0])
    return opt


def imports(code, required_only=False):
    mods = []
    tree = ast.parse(code)
    skip = _optional(tree) if required_only else set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            mods += [a.name.split(".")[0] for a in node.names]
        elif isinstance(node, ast.ImportFrom) and node.module and node.level == 0:
            mods.append(node.module.split(".")[0])
    seen = []
    for m in mods:
        if m not in STDLIB and m not in seen and m not in skip:
            seen.append(m)
    return seen


def desktop_versions(mods):
    out = {}
    for m in mods:
        dists = dist_of.get(m) or [m]
        norm = lambda x: x.lower().replace("-", "_")
        d = next((x for x in dists if norm(x) == norm(m)), dists[0])   # e.g. "mlflow", not "mlflow-tracing"
        try:
            out[md.metadata(d)["Name"]] = md.version(d)
        except md.PackageNotFoundError:
            out[d] = None  # imported by the example but not installed where the examples were tested
    return out


def browser_plan(entry_id, mods):
    if entry_id in DESKTOP_ONLY:
        return {"runs": False, "reason": DESKTOP_ONLY[entry_id]}
    load, pip, versions, notes, deps = [], [], {}, [], True
    for m in mods + IMPLICIT.get(entry_id, []):
        if m in MICROPIP:
            spec = MICROPIP[m]
            pip += spec["install"]
            for name in spec.get("load", []):
                load.append(name)
                versions[name] = PYO["packages"][name]["version"]
            deps = deps and spec.get("deps", True)
            if spec.get("why"):
                notes.append(spec["why"])
            for s in spec["install"]:
                n, v = s.split("==")
                versions[n] = v
        elif m in pyo_by_import:
            name = pyo_by_import[m]
            load.append(name)
            versions[name] = PYO["packages"][name]["version"]
        else:
            return {"runs": False, "reason": f"{m} isn't available in Pyodide {PYO['pyodide']}"}
    if pip:
        load.append("micropip")
    return {"runs": True, "load": sorted(set(load)), "micropip": pip, "deps": deps, "versions": versions, "notes": notes}


def main():
    entries = json.loads(subprocess.run(["node", "-e", DUMP_JS], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
    info = {
        "desktop": {"python": platform.python_version()},
        "browser": {"pyodide": PYO["pyodide"], "python": PYO["python"],
                    "indexURL": f"https://cdn.jsdelivr.net/pyodide/v{PYO['pyodide']}/full/"},
        "entries": {},
    }
    for e in entries:
        mods = imports(e["code"])
        for _, code in e["alt"]:                       # versions in other libraries (the "alt" field)
            mods += [m for m in imports(code) if m not in mods]
        dv = desktop_versions(mods)
        pins = " ".join(f"{n}=={v}" for n, v in dv.items() if v)
        info["entries"][e["id"]] = {"desktop": dv, "pip": f"pip install {pins}" if pins else "",
                                    "browser": browser_plan(e["id"], imports(e["code"], required_only=True))}
    out = ROOT / "content" / "env.js"
    out.write_text("// Generated by tools/build_env.py. Do not edit by hand.\n"
                   "window.ENV_INFO = " + json.dumps(info, indent=1, ensure_ascii=False) + ";\n", encoding="utf-8")
    # requirements.txt: every package the examples import, at the versions they were tested with
    desk = {}
    for v in info["entries"].values():
        desk.update({n: ver for n, ver in v["desktop"].items() if ver})
    nodeps_desk = {n: desk.pop(n) for n in list(desk) if n in DESKTOP_NODEPS}
    for n in nodeps_desk:  # their dependencies, apart from the pin that conflicts, install normally
        for req in md.requires(n) or []:
            dep = req.split(";")[0].split("[")[0]
            for ch in "<>=!~ (":
                dep = dep.split(ch)[0]
            if dep and dep.lower() not in {d.lower() for d in desk}:
                try:
                    desk[md.metadata(dep)["Name"]] = md.version(dep)
                except md.PackageNotFoundError:
                    pass
    (ROOT / "requirements.txt").write_text(
        "# Versions the meh.DataScience examples were tested with (generated by tools/build_env.py).\n"
        f"# Python {platform.python_version()}. Install in a virtual environment:\n"
        "#   python3 -m venv .venv && source .venv/bin/activate\n"
        "#   pip install -r requirements.txt && pip install --no-deps -r requirements-nodeps.txt\n"
        "# Each example's page lists just the packages it needs.\n"
        + "".join(f"{n}=={desk[n]}\n" for n in sorted(desk, key=str.lower)), encoding="utf-8")
    (ROOT / "requirements-nodeps.txt").write_text(
        "# Installed with --no-deps after requirements.txt: their metadata pins are stricter than needed.\n"
        "# Generated by tools/build_env.py.\n"
        + "".join(f"{n}=={v}  # {DESKTOP_NODEPS[n]}\n" for n, v in sorted(nodeps_desk.items())), encoding="utf-8")
    # requirements-browser.txt: the same libraries at Pyodide's versions, for checking browser compatibility on desktop
    brow, nodeps = {}, set()
    for v in info["entries"].values():
        b = v["browser"]
        if b["runs"]:
            brow.update(b["versions"])
            if not b.get("deps", True):
                nodeps |= {p.split("==")[0] for p in b["micropip"]}
    skip = {"micropip"}
    (ROOT / "requirements-browser.txt").write_text(
        f"# Library versions in Pyodide {PYO['pyodide']} (the in-browser Python), generated by tools/build_env.py.\n"
        "# Used by tools/check_browser.py to test the examples against them without a browser.\n"
        + "".join(f"{n}=={brow[n]}\n" for n in sorted(brow, key=str.lower) if n not in skip and n not in nodeps),
        encoding="utf-8")
    (ROOT / "requirements-browser-nodeps.txt").write_text(
        "# Installed with --no-deps (their metadata pins are stricter than needed). Generated by tools/build_env.py.\n"
        + "".join(f"{n}=={brow[n]}\n" for n in sorted(nodeps)), encoding="utf-8")
    runs = sum(1 for v in info["entries"].values() if v["browser"]["runs"])
    missing = sorted({f"{n} ({i})" for i, v in info["entries"].items() for n, ver in v["desktop"].items() if ver is None})
    print(f"wrote {out.relative_to(ROOT)}: {len(entries)} entries, {runs} run in the browser")
    if missing:
        print("imported but not installed in this environment (shown as 'not tested'):", ", ".join(missing))


if __name__ == "__main__":
    main()
