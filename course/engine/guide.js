// One language: lesson list, lesson pages, the Python playground, routing.
// A language supplies window.GUIDE (guide.js), window.ENTRIES (content/*.js) and window.OUTPUTS (outputs.js, generated).
(function () {
  const { $, esc, store, root, SITE, OWN, LANG, copy, highlight } = MT;
  // Where "look it up" links go: this language in meh.Reference, or the topic site the course belongs to.
  const G = window.GUIDE, own = !!G.site, SITE_NAME = own ? OWN.name : "meh.Reference";
  const REF = own ? `${root}/` : `${SITE("mehReference")}${G.id}/`, REF_LABEL = own ? `All of ${SITE_NAME}` : `${G.name} cheat sheet ↗`;
  const COURSES = own ? `${SITE("mehTutorials")}index.html` : `${root}/index.html`;
  const OUT = window.OUTPUTS || {}, VERS = window.TOOLCHAIN || {};
  const ENTRIES = window.ENTRIES.slice().sort((a, b) => a.lesson - b.lesson);
  const byId = Object.fromEntries(ENTRIES.map(e => [e.id, e]));
  const langOf = e => e.lang || G.lang;
  const isPy = G.lang === "python";
  // Lessons marked as done, remembered in this browser only.
  const DONE = `mehtut-done-${G.id}`;
  const done = new Set((() => { try { return JSON.parse(store.get(DONE)) || []; } catch { return []; } })());
  const setDone = (id, on) => { on ? done.add(id) : done.delete(id); store.set(DONE, JSON.stringify([...done])); };

  $("#app").innerHTML = `<div class="layout">
    <aside id="sidebar" class="sidebar"><nav id="nav" aria-label="Lessons"></nav></aside>
    <main id="main" class="main" tabindex="-1"></main></div>`;
  const nav = $("#nav"), main = $("#main"), sidebar = $("#sidebar");
  $("#menu-btn").onclick = () => sidebar.classList.toggle("open");
  const title = t => (document.title = (t ? t + " · " : "") + `${G.name} · ${OWN.name}`);
  const hashId = () => decodeURIComponent(location.hash.replace(/^#\/?/, "").replace(/\/try$/, ""));   // "#first-loops/try" opens at the exercise

  // ── Sidebar ──
  function renderNav() {
    const cur = hashId(), feat = (id, label) => `<a class="nav-link nav-feature${cur === id ? " active" : ""}" href="#${id}">${label} →</a>`;
    nav.innerHTML = `<div class="nav-guides"><a href="${COURSES}">All courses</a>${(window.GUIDES || []).filter(g => g.id !== G.id).map(g => `<a href="${root}/${g.id}/index.html">${esc(g.name)}</a>`).join("")}</div>
      ${isPy ? feat("playground", "Playground") : ""}
      <div class="nav-items nav-lessons">${ENTRIES.map(e => `<a class="nav-link${e.id === cur ? " active" : ""}" href="#${e.id}">${done.has(e.id) ? "✓" : e.lesson + "."} ${esc(e.title)}</a>`).join("")}</div>
      <a class="nav-link nav-feature" href="${REF}index.html">${esc(REF_LABEL)}</a>`;
  }

  // ── Entry page ──
  const LOCAL = {
    python: ["try.py", "python3 try.py"], c: ["try.c", "gcc -Wall try.c -o try && ./try"], java: ["Main.java", "java Main.java"], bash: ["try.sh", "bash try.sh"],
  };
  function tryHTML(lang) {
    const [file, cmd] = LOCAL[lang] || [];
    const local = file ? `save your answer as <code>${file}</code> and run <code>${esc(cmd)}</code> in a terminal` : "";
    return STARTER[lang] ? `<p class="try-note">Type your answer here and press Run. It's saved in this browser.${local ? ` To do it on your own machine, ${local}.` : ""}</p><div class="try-host"></div>` : "";
  }
  const list = items => `<ul class="clean">${items.map(i => `<li>${esc(i)}</li>`).join("")}</ul>`;
  const rows = syn => syn.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join("");
  function renderEntry(e) {
    const i = ENTRIES.indexOf(e), prev = ENTRIES[i - 1], next = ENTRIES[i + 1], L = LANG[langOf(e)];
    const tested = e.id in OUT;
    const canRun = tested && !e.desktop && !!STARTER[langOf(e)];
    main.innerHTML = `<article>
      <div class="crumbs"><a href="#">${esc(G.name)}</a><span class="sep">/</span><span>Lesson ${e.lesson} of ${ENTRIES.length}</span>
        ${G.id === "cpp" && /^c(pp)?$/.test(langOf(e)) ? `<em class="badge std">${L.name}</em>` : ""}${e.std ? `<em class="badge std">${esc(e.std)}</em>` : ""}</div>
      <h1>${esc(e.title)}</h1><p class="summary">${esc(e.sum)}</p>
      ${e.steps?.length ? `<section class="sec sec-when"><h2>Step by step</h2><div class="when-box"><ol class="steps">${e.steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol></div></section>` : ""}
      ${e.syn?.length ? `<section class="sec sec-params"><h2>Syntax at a glance</h2><table class="params">${rows(e.syn)}</table></section>` : ""}
      <section class="sec sec-code"><h2>Example</h2>
        ${e.norun ? `<p class="run-note"><b>Not run in testing.</b> ${esc(e.norun)}</p>` : ""}
        <div class="code-wrap"><div class="code-bar"><span>${L.name} · ${langOf(e) === "java" ? "Main.java" : langOf(e) === "bash" ? "terminal" : `${esc(e.id.replace(/-/g, "_"))}_demo.${L.ext}`}${tested ? ` <em class="badge ok">tested</em>` : ""}</span>
          <span class="code-actions">${canRun ? `<button class="run-open-btn" type="button">▶ Edit and run</button>` : ""}<button class="copy-btn" type="button">Copy</button></span></div>
          <pre><code class="language-${L.hl}">${esc(e.code)}</code></pre><div class="runner-host" hidden></div></div></section>
      ${e.figure ? `<section class="sec sec-output"><h2>Chart</h2><img class="figure" src="figures/${e.id}.png" alt="${esc(e.figure)}"></section>` : ""}
      ${tested ? `<section class="sec sec-output"><h2>Output</h2><pre class="out">${esc(OUT[e.id] || "(no output)")}</pre>
        <p class="how">Captured from a real run: ${esc(VERS[langOf(e)]?.version || "")} · <code>${esc(VERS[langOf(e)]?.command || "")}</code></p></section>` : ""}
      ${e.task ? `<section class="sec sec-task"><h2>Your turn</h2><div class="task"><p>${esc(e.task)}</p>${tryHTML(langOf(e))}<details><summary>Show a solution</summary>
        <pre><code class="language-${L.hl}">${esc(e.solution)}</code></pre>${OUT[e.id + "~solution"] ? `<p class="sol-out">Prints:</p><pre class="out">${esc(OUT[e.id + "~solution"])}</pre>` : ""}</details>
        <label class="mark"><input type="checkbox" id="mark-done"${done.has(e.id) ? " checked" : ""}> Mark lesson ${e.lesson} as done</label></div></section>` : ""}
      ${e.gotchas?.length ? `<section class="sec sec-gotchas"><h2>Gotchas</h2><div class="callout">${list(e.gotchas)}</div></section>` : ""}
      ${e.docs?.length ? `<section class="sec sec-docs"><h2>Docs &amp; sources</h2><ul class="docs">${e.docs.map(([l, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(l)} ↗</a></li>`).join("")}</ul></section>` : ""}
      ${e.see?.length ? `<p class="see">See also: ${e.see.map(s => `<a href="#${s}">${esc(byId[s].title)}</a>`).join(" · ")}</p>` : ""}
      ${e.ref?.length ? `<p class="see">Look it up in ${esc(SITE_NAME)}: ${e.ref.map(([id, t]) => `<a href="${REF}index.html#${id}">${esc(t)}${own ? "" : " ↗"}</a>`).join(" · ")}</p>` : ""}
      ${own ? "" : `<p class="see">Same lesson, other languages: <a href="${root}/index.html#lesson/${e.id}">see it side by side</a></p>`}
      <nav class="pager" aria-label="Previous and next"><span>${prev ? `<a href="#${prev.id}"><small>← Previous</small>${esc(prev.title)}</a>` : ""}</span><span style="text-align:right">${next ? `<a href="#${next.id}"><small>Next →</small>${esc(next.title)}</a>` : ""}</span></nav>
    </article>`;
    highlight(main);
    main.querySelector(".copy-btn").onclick = ev => copy(e.code, ev.currentTarget);
    const tryHost = main.querySelector(".try-host");
    if (tryHost) mountExercise(tryHost, langOf(e), e.id);
    const mark = $("#mark-done");
    if (mark) mark.onchange = () => { setDone(e.id, mark.checked); renderNav(); };
    const run = main.querySelector("button.run-open-btn");
    if (run) run.onclick = () => {
      const host = main.querySelector(".runner-host"), pre = main.querySelector(".code-wrap > pre");
      if (host.hidden) { pre.hidden = true; host.hidden = false; run.textContent = "Show original"; mountEditor(host, { lang: langOf(e), code: e.code, onReset() {} }).run(); }
      else { if (window.PyRunner?.busy) PyRunner.stop(); host.innerHTML = ""; host.hidden = true; pre.hidden = false; run.textContent = "▶ Edit and run"; }
    };
    title(e.title);
  }

  // ── Playground (Python only) ──
  let pgCode = null;
  function renderPlayground() {
    main.innerHTML = `<div class="playground"><p class="eyebrow">Python playground</p><h1>Try Python in your browser</h1>
      <p class="summary">Runs on your computer in this tab (Pyodide ${esc(PYODIDE_INFO.version)}, Python ${esc(PYODIDE_INFO.python)}); your code isn't sent to a server. The first run downloads Python. Variables stay between runs. ${"Ctrl/⌘"}+Enter runs.</p>
      <div class="pg-runner"></div><p class="pg-hint" style="margin-top:14px">No keyboard <code>input()</code>, threads, subprocesses or direct network sockets here. For those, run Python locally.</p></div>`;
    const starter = `# Edit me, then press Run\nfrom collections import Counter\n\ntext = "the quick brown fox jumps over the lazy dog the end"\nfor word, n in Counter(text.split()).most_common(3):\n    print(f"{word:<8}{n}")`;
    const r = mountRunner(main.querySelector(".pg-runner"), { code: starter, keep: true, onReset() { pgCode = null; } });
    r.setCode(pgCode ?? starter);
    r.textarea.addEventListener("input", () => (pgCode = r.textarea.value));
    title("Playground");
  }

  // ── Guide home ──
  function renderHome() {
    const next = ENTRIES.find(e => !done.has(e.id));
    main.innerHTML = `<div class="home"><section class="hero"><p class="eyebrow">Course · ${esc(G.name)}</p><h1>${esc(G.headline)}<i>.</i></h1><p>${esc(G.intro)}</p>
        <div class="hero-actions">${next ? `<a class="btn primary" href="#${next.id}">${done.size ? `Continue: lesson ${next.lesson}` : "Start lesson 1"}</a>` : ""}${isPy ? `<a class="btn ghost" href="#playground">Playground</a>` : ""}<a class="btn ghost" href="${COURSES}">All courses</a></div></section>
      <h2>Lessons</h2><p class="lead">New to ${esc(G.name)}? Do these in order. Each one is short and ends with an exercise.</p>
      <ol class="workflow lessons">${ENTRIES.map(e => `<li${done.has(e.id) ? ' class="done"' : ""}><a href="#${e.id}"><i>${done.has(e.id) ? "✓ Done" : e.lesson}</i><b>${esc(e.title)}</b><span>${esc(e.sum)}</span></a></li>`).join("")}</ol>
      <p class="lookup">${own ? `Ready for more? <a href="${REF}index.html">${esc(SITE_NAME)}</a> has every method, with examples.` : `Just need the syntax? <a href="${REF}index.html">Open the ${esc(G.name)} cheat sheet in meh.Reference</a>.`}</p>
      <p class="footnote">${esc(G.footnote)}</p></div>`;
    title("");
  }

  function route() {
    const id = hashId();
    if (window.PyRunner && PyRunner.busy) PyRunner.stop();
    if (id === "playground" && isPy) renderPlayground();
    else if (byId[id]) renderEntry(byId[id]);
    else renderHome();
    renderNav();
    main.scrollTop = 0; main.focus({ preventScroll: true });
    if (location.hash.endsWith("/try")) requestAnimationFrame(() => main.querySelector(".sec-task")?.scrollIntoView()); sidebar.classList.remove("open");
    nav.querySelector(".nav-link.active")?.scrollIntoView({ block: "nearest" });
  }
  addEventListener("hashchange", route); route();
})();
