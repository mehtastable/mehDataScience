"""Run every code example in content/ and rebuild the gallery images.

Usage (from the project folder):
    python3 tools/run_examples.py              # run all examples, rebuild all images
    python3 tools/run_examples.py shap viz-bar # only these entry ids

Needs: node (to read the content files), Pillow, and the libraries the examples import.
Table images (great_tables, pandas Styler) also need: pip install playwright && playwright install chromium

Examples with a runNote (model downloads or API keys) are skipped unless you pass --all.
Each example runs in its own temporary folder; plt.show() is captured and saved as the entry's
images, in order. Examples that write an .html table instead are screenshotted.
"""
import glob, json, os, shutil, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOW_SHIM = '''
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
_n = [0]
def _show(*a, **k):
    for num in plt.get_fignums():
        _n[0] += 1
        plt.figure(num).savefig(f"_out_{_n[0]}.png", dpi=170, bbox_inches="tight", facecolor="white")
    plt.close("all")
plt.show = _show
'''
DUMP_JS = r'''
const fs=require("fs"), vm=require("vm"), ctx={window:{}}; vm.createContext(ctx);
const html=fs.readFileSync("index.html","utf8");
for (const m of html.matchAll(/src="(content\/[a-z]+\.js)(?:\?[^"]*)?"/g)) vm.runInContext(fs.readFileSync(m[1],"utf8"), ctx, {filename:m[1]});
process.stdout.write(JSON.stringify(ctx.window.ENTRIES.map(e=>({id:e.id, code:e.code, images:(e.images||[]).map(i=>i[0]), runNote:!!e.runNote}))));
'''


def screenshot_html(html_path, png_path):
    from playwright.sync_api import sync_playwright
    body = open(html_path, encoding="utf-8").read()
    page_html = ('<html><body style="margin:0;padding:28px;background:#fff;font-family:system-ui,'
                 f'-apple-system,Segoe UI,sans-serif;display:inline-block">{body}</body></html>')
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 1100, "height": 800}, device_scale_factor=2)
        page.set_content(page_html)
        page.wait_for_timeout(300)
        page.locator("body").screenshot(path=png_path)
        browser.close()


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    run_all = "--all" in sys.argv
    entries = json.loads(subprocess.run(["node", "-e", DUMP_JS], cwd=ROOT, capture_output=True,
                                        text=True, check=True).stdout)
    if args:
        entries = [e for e in entries if e["id"] in args]
    failures, skipped = [], []
    for e in entries:
        if e["runNote"] and not run_all:
            skipped.append(e["id"]); continue
        work = tempfile.mkdtemp(prefix=f"ex_{e['id']}_")
        with open(os.path.join(work, "main.py"), "w", encoding="utf-8") as f:
            f.write((SHOW_SHIM if e["images"] else "") + e["code"])
        r = subprocess.run([sys.executable, "main.py"], cwd=work, capture_output=True, text=True,
                           env=dict(os.environ, MPLBACKEND="Agg"))
        if r.returncode:
            last = (r.stderr.strip().splitlines() or ["(no error output)"])[-1]
            failures.append(e["id"]); print(f"FAIL {e['id']}: {last[:200]}"); continue
        if e["images"]:
            outs = sorted(glob.glob(os.path.join(work, "_out_*.png")), key=lambda p: int(p.rsplit("_", 1)[1][:-4]))
            if not outs:
                outs = []
                for h in sorted(glob.glob(os.path.join(work, "*.html"))):
                    screenshot_html(h, h[:-5] + ".png"); outs.append(h[:-5] + ".png")
            if len(outs) != len(e["images"]):
                failures.append(e["id"]); print(f"FAIL {e['id']}: made {len(outs)} images, expected {len(e['images'])}"); continue
            from PIL import Image
            for src, dst in zip(outs, e["images"]):
                im = Image.open(src).convert("RGB")
                if im.width > 2000:
                    im = im.resize((2000, round(im.height * 2000 / im.width)), Image.LANCZOS)
                im.save(os.path.join(ROOT, dst), "WEBP", quality=88, method=6)
        shutil.rmtree(work, ignore_errors=True)
        print(f"ok   {e['id']}" + (f"  ({len(e['images'])} image)" if e["images"] else ""))
    print(f"\n{len(entries) - len(failures) - len(skipped)} passed, {len(failures)} failed, "
          f"{len(skipped)} skipped (need downloads/keys; use --all): {', '.join(skipped) or '-'}")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
