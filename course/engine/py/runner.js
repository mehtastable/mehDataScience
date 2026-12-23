// Page side of the in-browser Python runner. One shared worker; created on first use, replaced by Stop.
(function () {
  // Pyodide version for every guide. Update here, then rerun the Python examples.
  const PYODIDE = { version: "314.0.8", python: "3.14.2", indexURL: "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/" };
  window.PYODIDE_INFO = PYODIDE;
  let worker = null, booted = false, current = null, seq = 0;
  const listeners = new Set();

  function ensureWorker() {
    if (worker) return worker;
    const indexURL = (window.SITE_CONFIG && window.SITE_CONFIG.pyodideIndexURL) || PYODIDE.indexURL;
    worker = new Worker("data:text/javascript;charset=utf-8," + encodeURIComponent(`(${window.PY_WORKER})()`), { type: "module" });
    worker.onmessage = ({ data }) => {
      if (data.type === "ready") booted = true;
      listeners.forEach((fn) => fn(data));
      if (current && (data.type === "done" || data.type === "error" || data.type === "fatal")) {
        const c = current; current = null; c.resolve(data);
      }
    };
    worker.onerror = (e) => {
      listeners.forEach((fn) => fn({ type: "fatal", text: e.message || "The Python worker couldn't start in this page." }));
      if (current) { const c = current; current = null; c.resolve({ type: "fatal" }); }
    };
    worker.postMessage({ type: "init", indexURL });
    return worker;
  }

  window.PyRunner = {
    get booted() { return booted; },
    get busy() { return !!current; },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    run(code, plan = {}, keep = false) {
      ensureWorker();
      if (current) return Promise.resolve({ type: "error", text: "Python is still running. Press Stop first." });
      const id = ++seq;
      return new Promise((resolve) => {
        current = { id, resolve };
        worker.postMessage({ type: "run", id, code, load: plan.load || [], micropip: plan.micropip || [], deps: plan.deps !== false, keep });
      });
    },
    sendFile(name, bytes) { ensureWorker().postMessage({ type: "file", name, bytes }, [bytes]); },
    resetVars() { if (worker) worker.postMessage({ type: "reset" }); },
    stop() {
      if (worker) worker.terminate();
      worker = null; booted = false;
      if (current) { const c = current; current = null; c.resolve({ type: "stopped" }); }
      listeners.forEach((fn) => fn({ type: "stopped" }));
    },
  };

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // An editor + output panel. opts: {code, plan, keep, onReset}
  window.mountRunner = function (host, opts) {
    host.innerHTML = `
      <div class="runner">
        <textarea class="runner-code" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Python code"></textarea>
        <div class="runner-bar">
          <button class="run-btn" type="button">▶ Run</button>
          <button class="stop-btn" type="button" disabled>Stop</button>
          ${opts.onReset ? `<button class="reset-btn" type="button">Reset code</button>` : ""}
          ${opts.keep ? `<button class="clear-vars-btn" type="button">Clear variables</button>` : ""}
          <span class="runner-status" role="status" aria-live="polite"></span>
        </div>
        <div class="runner-out" hidden></div>
      </div>`;
    const ta = host.querySelector(".runner-code"), out = host.querySelector(".runner-out");
    const runBtn = host.querySelector(".run-btn"), stopBtn = host.querySelector(".stop-btn"), status = host.querySelector(".runner-status");
    const fit = () => { ta.style.height = "auto"; ta.style.height = Math.min(Math.max(ta.scrollHeight + 4, 160), 640) + "px"; };
    ta.value = opts.code || ""; requestAnimationFrame(fit);
    ta.addEventListener("input", fit);
    ta.addEventListener("keydown", (e) => {
      if (e.key === "Tab" && !e.shiftKey) { e.preventDefault(); ta.setRangeText("    ", ta.selectionStart, ta.selectionEnd, "end"); }
      if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); go(); }
    });
    const add = (cls, html) => { out.hidden = false; const d = document.createElement("div"); d.className = cls; d.innerHTML = html; out.appendChild(d); out.scrollTop = out.scrollHeight; return d; };
    let mine = false;
    const unsub = PyRunner.subscribe((m) => {
      if (!mine && m.type !== "stopped") return;
      if (m.type === "status") status.textContent = m.text;
      else if (m.type === "stdout") add("o", esc(m.text));
      else if (m.type === "stderr") add("e", esc(m.text));
      else if (m.type === "result") add("r", esc(m.text));
      else if (m.type === "image") add("img", `<img alt="Figure produced by the code" src="data:image/png;base64,${m.data}">`);
      else if (m.type === "error") add("e err", esc(m.text));
      else if (m.type === "fatal") add("e err", esc(m.text) + `<br><span class="hint">The site needs to reach cdn.jsdelivr.net to download Python. It works on the published site; some private previews block it.</span>`);
    });
    async function go() {
      if (PyRunner.busy) return;
      out.innerHTML = ""; mine = true;
      runBtn.disabled = true; stopBtn.disabled = false;
      const t0 = performance.now();
      const r = await PyRunner.run(ta.value, opts.plan || {}, !!opts.keep);
      const secs = ((performance.now() - t0) / 1000).toFixed(1);
      status.textContent = r.type === "done" ? `Finished in ${secs} s` : r.type === "stopped" ? "Stopped" : r.type === "error" ? "Error" : "Couldn't start Python";
      if (r.type === "done" && !out.children.length) add("note", "(no output)");
      runBtn.disabled = false; stopBtn.disabled = true; mine = false;
    }
    runBtn.onclick = go;
    stopBtn.onclick = () => { PyRunner.stop(); status.textContent = "Stopped (Python restarts on the next run)"; };
    host.querySelector(".reset-btn")?.addEventListener("click", () => { ta.value = opts.code; fit(); opts.onReset?.(); });
    host.querySelector(".clear-vars-btn")?.addEventListener("click", () => PyRunner.resetVars());
    return { textarea: ta, run: go, destroy: unsub, setCode(c) { ta.value = c; fit(); } };
  };
})();
