// In-browser Python for meh.DataScience: runs Pyodide in a module Web Worker so the page stays responsive.
// (Pyodide 314 requires a module worker; classic workers with importScripts are no longer supported.)
// Messages in:  {type:"init", indexURL, compatURL} | {type:"run", id, code, load, micropip, deps, keep}
//               {type:"file", name, bytes}
// Messages out: {type:"status"|"stdout"|"stderr"|"image"|"result"|"error"|"done"|"ready"|"fatal", ...}
let pyodide = null;
let booting = null;
const installed = new Set();
const post = (type, data = {}) => self.postMessage({ type, ...data });

self.mehFigure = (b64) => post("image", { data: b64 });

async function boot(indexURL, compatURL) {
  post("status", { text: "Downloading Python (first run only; the browser caches it)…" });
  let loadPyodide;
  try {
    ({ loadPyodide } = await import(indexURL + "pyodide.mjs"));
  } catch (e) {
    throw new Error(`Couldn't load Python from ${new URL(indexURL).host}. The page may be offline, or this viewer blocks it. (${e.message || e})`);
  }
  pyodide = await loadPyodide({
    indexURL,
    stdout: (s) => post("stdout", { text: s }),
    stderr: (s) => post("stderr", { text: s }),
  });
  const compat = await (await fetch(compatURL)).text();
  pyodide.FS.writeFile("/home/pyodide/meh_compat.py", compat);
  post("ready", { python: pyodide.runPython("import sys; sys.version.split()[0]") });
}

const FIG_SETUP = `
import matplotlib
matplotlib.use("AGG")
import matplotlib.pyplot as _plt, warnings as _warnings, io as _io, base64 as _b64, js as _js
def _meh_show(*args, **kwargs):
    for num in _plt.get_fignums():
        fig = _plt.figure(num)
        buf = _io.BytesIO()
        with _warnings.catch_warnings():  # the browser version of matplotlib warns about its own code
            _warnings.simplefilter("ignore", DeprecationWarning)
            fig.savefig(buf, format="png", dpi=110, bbox_inches="tight")
        _js.mehFigure(_b64.b64encode(buf.getvalue()).decode())
    _plt.close("all")
_plt.show = _meh_show
`;

let persistent = null; // namespace kept between runs in the Playground

async function run({ id, code, load = [], micropip = [], deps = true, keep = false }) {
  const want = [...new Set(load)].filter((p) => !installed.has(p));
  if (want.length) {
    post("status", { text: `Loading ${want.join(", ")}…` });
    const failed = [];
    await pyodide.loadPackage(want, { messageCallback: () => {}, errorCallback: (m) => failed.push(m) });
    if (failed.length) {
      const names = [...new Set(failed.map((m) => (m.match(/loading (\S+?):/) || [])[1]).filter(Boolean))];
      throw new Error(`Couldn't download ${names.join(", ") || "the packages"} for the browser. Check your connection and try again.`);
    }
    want.forEach((p) => installed.add(p));
  }
  // Packages the code imports that weren't listed (Playground code): Pyodide finds and loads them.
  post("status", { text: "Checking imports…" });
  await pyodide.loadPackagesFromImports(code, { messageCallback: () => {} });
  const pip = micropip.filter((p) => !installed.has(p));
  if (pip.length) {
    post("status", { text: `Installing ${pip.join(", ")} from PyPI…` });
    await pyodide.loadPackage("micropip", { messageCallback: () => {} });
    const mp = pyodide.pyimport("micropip");
    // micropip logs its own progress ("micropip already loaded…", "No new packages to load") to Python's
    // output; mute it during the install. A failed install still raises, and run() reports the error.
    const quiet = { batched: () => {} };
    pyodide.setStdout(quiet); pyodide.setStderr(quiet);
    try { await mp.install.callKwargs(pip, { deps }); }
    finally {
      pyodide.setStdout({ batched: (s) => post("stdout", { text: s }) });
      pyodide.setStderr({ batched: (s) => post("stderr", { text: s }) });
    }
    pip.forEach((p) => installed.add(p));
  }
  const usesMpl = /\bmatplotlib\b|\bseaborn\b|\.plot\(|\.hist\(/.test(code);
  if (usesMpl && !installed.has("matplotlib")) {
    await pyodide.loadPackage("matplotlib", { messageCallback: () => {} });
    installed.add("matplotlib");
  }
  if (installed.has("matplotlib")) pyodide.runPython(FIG_SETUP);

  post("status", { text: "Running…" });
  const ns = keep ? (persistent ??= pyodide.globals.get("dict")()) : pyodide.globals.get("dict")();
  ns.set("__name__", "__main__");
  if (/\b(sklearn|statsmodels)\b/.test(code)) pyodide.runPython("import meh_compat", { globals: ns });
  let value;
  try {
    value = await pyodide.runPythonAsync(code, { globals: ns, filename: "example.py" });
  } finally {
    if (installed.has("matplotlib")) pyodide.runPython("_meh_show()", { globals: pyodide.globals });
  }
  if (value !== undefined && value !== null) {
    const r = pyodide.globals.get("repr")(value);
    post("result", { text: r });
    value.destroy?.();
  }
  if (!keep) ns.destroy();
}

self.onmessage = async ({ data }) => {
  try {
    if (data.type === "init") {
      booting ??= boot(data.indexURL, data.compatURL);
      await booting;
    } else if (data.type === "run") {
      await booting;
      await run(data);
      post("done", { id: data.id });
    } else if (data.type === "file") {
      await booting;
      pyodide.FS.writeFile(`/home/pyodide/${data.name}`, new Uint8Array(data.bytes));
      post("status", { text: `Saved ${data.name}. Read it with pd.read_csv("${data.name}").` });
    } else if (data.type === "reset") {
      persistent?.destroy?.();
      persistent = null;
      post("status", { text: "Variables cleared." });
    }
  } catch (e) {
    const msg = String(e?.message || e);
    // Show the Python traceback from the example onward, without Pyodide's internal frames.
    const i = msg.indexOf('File "example.py"');
    const text = i >= 0 ? "Traceback (most recent call last):\n  " + msg.slice(i) : msg;
    if (!pyodide) post("fatal", { text });
    else post("error", { id: data.id, text });
  }
};
