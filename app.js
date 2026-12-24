(function () {
  const ENTRIES = window.ENTRIES || [];
  const GROUPS = window.GROUPS || [];
  const CATEGORIES = window.CATEGORIES || [];
  const CH = window.CHOOSER;
  const byId = Object.fromEntries(ENTRIES.map(e => [e.id, e]));
  const ordered = CATEGORIES.flatMap(c => ENTRIES.filter(e => e.category === c));

  const $ = s => document.querySelector(s);
  const nav = $("#nav"), main = $("#main"), search = $("#search"), sidebar = $("#sidebar");
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch {} },
  };

  // ── Appearance ──
  // Same logic and storage key ("appearance") as mehtastable.github.io's site.js, so choices carry over
  // between the two sites when both are served from mehtastable.github.io. Lists come from
  // aether/atmospheres/catalog.js.
  (function appearance() {
    const CAT = window.AETHER_CATALOG || {}, SITE = window.SITE_CONFIG || {};
    const THEMES = CAT.themes || [{ id: "midnight", label: "Midnight", bg: "deep-space" }];
    const BACKGROUNDS = (CAT.backgrounds || [{ id: "recommended", label: "Match theme" }]).slice();
    BACKGROUNDS.splice(1, 0, { id: "random", label: "Random each visit" });
    const INTENSITIES = CAT.intensities || [{ id: "balanced", label: "Balanced" }];
    const DEFAULTS = Object.assign({ theme: "midnight", background: "recommended", intensity: "balanced" }, CAT.defaults || {},
      SITE.defaultBackground ? { background: SITE.defaultBackground } : {},
      SITE.defaultIntensity ? { intensity: SITE.defaultIntensity } : {});
    const d = document.documentElement.dataset;
    let saved = {};
    try { saved = JSON.parse(store.get("appearance") || "{}") || {}; } catch {}
    let state = { ...DEFAULTS, ...saved };
    if (!saved.theme && d.aetherTheme && THEMES.some(t => t.id === d.aetherTheme)) state.theme = d.aetherTheme;  // e.g. a light-mode viewer
    if (!THEMES.some(t => t.id === state.theme)) state.theme = DEFAULTS.theme;
    if (!BACKGROUNDS.some(b => b.id === state.background)) state.background = DEFAULTS.background;
    if (!INTENSITIES.some(i => i.id === state.intensity)) state.intensity = DEFAULTS.intensity;

    function apply(save, reshuffle) {
      const theme = THEMES.find(t => t.id === state.theme) || THEMES[0];
      d.aetherTheme = theme.id;
      d.atmosphereTheme = theme.id;
      d.atmosphereBackground = window.aetherResolveBackground
        ? window.aetherResolveBackground(state.background, theme, reshuffle)
        : (state.background === "recommended" || state.background === "random" ? theme.bg : state.background);
      d.atmosphereIntensity = state.intensity;
      d.scheme = theme.scheme || (/light/.test(theme.label || "") ? "light" : "dark");
      if (save) store.set("appearance", JSON.stringify(state));  // only choices the visitor actually made
    }
    function fill(select, items, value) {
      let parent = select;
      for (const it of items) {
        if (it.group) { parent = document.createElement("optgroup"); parent.label = it.group; select.appendChild(parent); continue; }
        parent.appendChild(new Option(it.label, it.id, false, it.id === value));
      }
      select.value = value;
    }
    const themeSel = $("#themeSelect"), bgSel = $("#bgSelect"), intSel = $("#intensitySelect");
    fill(themeSel, THEMES, state.theme); fill(bgSel, BACKGROUNDS, state.background); fill(intSel, INTENSITIES, state.intensity);
    themeSel.onchange = () => { state.theme = themeSel.value; apply(true); };
    bgSel.onchange = () => { state.background = bgSel.value; apply(true, state.background === "random"); };
    intSel.onchange = () => { state.intensity = intSel.value; apply(true); };
    $("#appearanceReset").onclick = () => {
      state = { ...DEFAULTS };
      themeSel.value = state.theme; bgSel.value = state.background; intSel.value = state.intensity;
      try { localStorage.removeItem("appearance"); } catch {}
      apply(false);
    };
    const btn = $("#appearanceBtn"), panel = $("#appearancePanel");
    const setOpen = open => { panel.hidden = !open; btn.setAttribute("aria-expanded", open); };
    btn.onclick = e => { e.stopPropagation(); setOpen(panel.hidden); };
    document.addEventListener("click", e => { if (!panel.hidden && !panel.contains(e.target)) setOpen(false); });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && !panel.hidden) { setOpen(false); btn.focus(); } });
    apply(false);
  })();
  $("#menu-btn").onclick = () => sidebar.classList.toggle("open");

  // ── Sidebar ──
  function matches(e, q) {
    if (!q) return true;
    const hay = [e.title, e.category, e.summary, ...(e.tags || [])].join(" ").toLowerCase();
    return q.toLowerCase().split(/\s+/).every(w => hay.includes(w));
  }
  // Open/closed state of sidebar sections, remembered per browser.
  const navOpen = new Set((() => { try { return JSON.parse(store.get("mehds-nav") || "[]"); } catch { return []; } })());
  const saveNav = () => store.set("mehds-nav", JSON.stringify([...navOpen]));
  const chevron = `<svg class="chev" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>`;
  function openPathTo(id) {
    const e = byId[id];
    if (!e) return;
    const g = GROUPS.find(g => g.categories.includes(e.category));
    if (g) navOpen.add("g:" + g.name);
    navOpen.add("c:" + e.category);
    saveNav();
  }

  function renderNav() {
    const q = search.value.trim();
    const current = location.hash.replace(/^#\/?/, "");
    let html = q ? "" : `
      <a class="nav-link nav-feature" href="course/index.html">Beginner course →</a>
      <a class="nav-link nav-feature${current === "chooser" ? " active" : ""}" href="#chooser">Method chooser →</a>
      <a class="nav-link nav-feature${current === "gallery" ? " active" : ""}" href="#gallery">Figure gallery →</a>
      <a class="nav-link nav-feature${current === "playground" ? " active" : ""}" href="#playground">Python playground →</a>
      ${navOpen.size ? `<button class="nav-collapse">Collapse all</button>` : ""}`;
    for (const g of GROUPS) {
      let inner = "", total = 0, hasCurrent = false;
      for (const cat of g.categories) {
        const items = ENTRIES.filter(e => e.category === cat && matches(e, q));
        if (!items.length) continue;
        total += items.length;
        const catHasCurrent = items.some(e => e.id === current);
        hasCurrent ||= catHasCurrent;
        const open = q || navOpen.has("c:" + cat);
        inner += `<div class="nav-cat${open ? " open" : ""}">
          <button class="nav-toggle cat" data-key="c:${esc(cat)}" aria-expanded="${!!open}">${chevron}<span>${esc(cat)}</span><em>${items.length}</em></button>
          ${open ? `<div class="nav-items">${items.map(e => `<a class="nav-link${e.id === current ? " active" : ""}" href="#${e.id}">${esc(e.title)}</a>`).join("")}</div>` : ""}
        </div>`;
      }
      if (!inner) continue;
      const open = q || navOpen.has("g:" + g.name);
      html += `<div class="nav-group${open ? " open" : ""}${hasCurrent ? " has-current" : ""}">
        <button class="nav-toggle group" data-key="g:${esc(g.name)}" aria-expanded="${!!open}">${chevron}<span>${esc(g.name)}</span><em>${total}</em></button>
        ${open ? `<div class="nav-cats">${inner}</div>` : ""}
      </div>`;
    }
    nav.innerHTML = html || `<div class="nav-empty">No matches for “${esc(q)}”.</div>`;
    nav.querySelectorAll(".nav-toggle").forEach(b => b.onclick = () => {
      if (search.value.trim()) return;               // while searching, everything matching stays open
      const k = b.dataset.key;
      navOpen.has(k) ? navOpen.delete(k) : navOpen.add(k);
      saveNav(); renderNav();
    });
    const collapse = nav.querySelector(".nav-collapse");
    if (collapse) collapse.onclick = () => { navOpen.clear(); saveNav(); renderNav(); };
  }
  search.addEventListener("input", renderNav);
  search.addEventListener("keydown", ev => {
    if (ev.key === "Enter") { const first = nav.querySelector(".nav-link:not(.nav-feature)"); if (first) location.hash = first.getAttribute("href"); }
    if (ev.key === "Escape") { search.value = ""; renderNav(); search.blur(); }
  });
  document.addEventListener("keydown", ev => {
    const typing = /INPUT|TEXTAREA/.test(document.activeElement?.tagName || "");
    if (ev.key === "/" && !typing) { ev.preventDefault(); search.focus(); search.select(); }
  });

  // ── Entry page ──
  const list = items => `<ul class="clean">${items.map(i => `<li>${esc(i)}</li>`).join("")}</ul>`;
  // ── Fundamentals: text with formulas, flow diagrams, tables (fields described in content/depth.js and visuals.js) ──
  const tex = (s, displayMode) => {
    if (!window.temml) return displayMode ? `<pre class="tex">${esc(s)}</pre>` : `<code>${esc(s)}</code>`;
    return temml.renderToString(s, { displayMode, throwOnError: false });
  };
  const rich = s => s.split(/(\$[^$]+\$)/).map(p => /^\$[^$]+\$$/.test(p) ? tex(p.slice(1, -1), false) : esc(p)).join("");
  const mathHTML = blocks => blocks.map(b =>
    b.startsWith("## ") ? `<h3>${rich(b.slice(3))}</h3>` :
    /^\$\$[\s\S]*\$\$$/.test(b) ? `<div class="formula" tabindex="0">${tex(b.slice(2, -2).trim(), true)}</div>` :
    `<p>${rich(b)}</p>`).join("");
  const boxHTML = s => {
    const [name, note, shape] = s.split("|").map(x => x.trim());
    return `<div class="fl-box"><b>${esc(name)}</b>${note ? `<span>${esc(note)}</span>` : ""}${shape ? `<code>${esc(shape)}</code>` : ""}</div>`;
  };
  const flowHTML = f => `<figure class="flow"><figcaption>${esc(f.title)}</figcaption>
    <ol class="fl-steps">${f.steps.map(s => `<li>${Array.isArray(s) ? `<div class="fl-par">${s.map(boxHTML).join("")}</div>` : boxHTML(s)}</li>`).join("")}</ol>
    ${f.loop ? `<p class="fl-loop"><i aria-hidden="true">↻</i> ${esc(f.loop)}</p>` : ""}</figure>`;
  const tableHTML = t => `<div class="guide-wrap"><p class="tbl-title">${esc(t.title)}</p><div class="scroll"><table class="cmp">
    <thead><tr>${t.head.map(h => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead>
    <tbody>${t.rows.map(r => `<tr>${r.map((c, i) => i ? `<td>${esc(c)}</td>` : `<th scope="row">${esc(c)}</th>`).join("")}</tr>`).join("")}</tbody></table></div></div>`;
  const conceptHTML = e => e.concept ? `<figure class="output concept"><img src="assets/concepts/${e.id}.webp" alt="${esc(e.concept[0])}" loading="lazy"></figure><p class="cap">${esc(e.concept[1])}</p>` : "";
  const howHTML = e => (e.basics || e.flows || e.tables || e.concept) ? `<section class="sec sec-how"><h2>How it works</h2>
      ${(e.basics || []).map(p => `<p class="basic">${rich(p)}</p>`).join("")}
      ${conceptHTML(e)}${(e.flows || []).map(flowHTML).join("")}${(e.tables || []).map(tableHTML).join("")}
    </section>` : "";
  // Math is drawn when the section is first opened.
  const mathSection = e => e.math?.length ? `<details class="sec sec-math"><summary><h2>Show the math</h2><span>formulas and a worked example</span></summary><div class="math-body"></div></details>` : "";
  // Where a link runs, from its address
  const WHERE = [[/colab\.research\.google\.com/, "opens in Colab"], [/scikit-learn\.org.*auto_examples/, "run with JupyterLite or Binder"], [/docs\.pytorch\.org\/tutorials|keras\.io|huggingface\.co\/learn/, "Colab button on the page"], [/intro\.quantecon\.org/, "notebook button on the page"], [/github\.com/, "code to download"]];
  const whereRuns = u => (WHERE.find(([re]) => re.test(u)) || [0, "worked example with output"])[1];
  const outputOf = e => (window.OUTPUTS || {})[e.id];

  const groupOf = cat => (GROUPS.find(g => g.categories.includes(cat)) || {}).name || "";

  // ── Library versions (content/env.js, generated by tools/build_env.py) ──
  const ENVI = window.ENV_INFO || { desktop: {}, browser: {}, entries: {} };
  const envOf = e => ENVI.entries?.[e.id];
  const verList = obj => Object.entries(obj).map(([n, v]) => `<span class="ver"><b>${esc(n)}</b> ${v ? esc(v) : "<i>not tested</i>"}</span>`).join("");
  function versionsHTML(e) {
    const env = envOf(e);
    if (!env) return "";
    const b = env.browser;
    return `<div class="versions">
      <div class="ver-row"><span class="ver-label">${e.runNote ? "Written for" : "Tested with"}</span>
        <span class="ver"><b>Python</b> ${esc(ENVI.desktop.python || "")}</span>${verList(env.desktop)}
        ${env.pip ? `<span class="pip"><code>${esc(env.pip)}</code><button class="pip-copy" type="button" data-pip="${esc(env.pip)}">Copy</button></span>` : ""}</div>
      <div class="ver-row"><span class="ver-label">In the browser</span>
        ${b.runs ? `<span class="ver"><b>Pyodide</b> ${esc(ENVI.browser.pyodide)} (Python ${esc(ENVI.browser.python)})</span>${verList(b.versions)}`
                 : `<span class="ver-why">Not available: ${esc(b.reason)}.</span>`}</div>
      ${b.runs && b.notes?.length ? `<p class="ver-note">${b.notes.map(esc).join(" ")}</p>` : ""}
    </div>`;
  }

  function renderEntry(e) {
    const idx = ordered.indexOf(e);
    const prev = ordered[idx - 1], next = ordered[idx + 1];
    main.innerHTML = `
      <article>
        <div class="crumbs"><span>${esc(groupOf(e.category))}</span><span class="sep">/</span><a class="crumb" href="#" data-cat="${esc(e.category)}">${esc(e.category)}</a></div>
        <h1>${esc(e.title)}</h1>
        <p class="summary">${esc(e.summary)}</p>
        <div class="tags">${(e.tags || []).map(t => `<button class="tag" data-tag="${esc(t)}">${esc(t)}</button>`).join("")}</div>

        ${e.when?.length ? `<section class="sec sec-when"><h2>When to use</h2><div class="when-box">${list(e.when)}</div></section>` : ""}

        ${howHTML(e)}
        ${mathSection(e)}

        ${e.params?.length ? `<section class="sec sec-params"><h2>Key parameters &amp; concepts</h2>
          <div class="scroll"><table class="params">${e.params.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join("")}</table></div></section>` : ""}

        ${(e.pros?.length || e.cons?.length) ? `<section class="sec sec-trade"><h2>Trade-offs</h2>
          <div class="proscons">
            <div class="box pro"><h3>Strengths</h3>${list(e.pros || [])}</div>
            <div class="box con"><h3>Weaknesses</h3>${list(e.cons || [])}</div>
          </div></section>` : ""}

        ${e.gotchas?.length ? `<section class="sec sec-gotchas"><h2>Gotchas</h2><div class="callout">${list(e.gotchas)}</div></section>` : ""}

        ${e.images?.length ? `<section class="sec sec-output"><h2>Example output</h2>
          ${e.images.map(([src, alt]) => `<figure class="output"><img src="${esc(src)}" alt="${esc(alt)}" loading="lazy"></figure>`).join("")}</section>` : ""}

        <section class="sec sec-code"><h2>Code</h2>
        ${e.runNote ? `<p class="run-note"><b>Not run end to end.</b> ${esc(e.runNote)}</p>` : ""}
        <div class="code-wrap">
          <div class="code-bar"><span>python · ${esc(e.id)}.py${e.runNote ? ` <em class="badge">needs download or key</em>` : ` <em class="badge ok">tested</em>`}</span>
            <span class="code-actions">${envOf(e)?.browser.runs ? `<button class="run-open-btn" type="button">▶ Run in browser</button>`
              : `<em class="badge desk" title="${esc(envOf(e)?.browser.reason || "")}">desktop only</em>`}<button class="copy-btn">Copy</button></span></div>
          <pre><code class="language-python">${esc(e.code)}</code></pre>
          <div class="runner-host" hidden></div>
        </div>
        ${outputOf(e) ? `<div class="printed"><p>Output</p><pre tabindex="0">${esc(outputOf(e))}</pre></div>` : ""}
        ${(e.alt || []).map(([name, code], i) => `<details class="alt"><summary>The same thing in ${esc(name)}</summary><div class="code-wrap">
          <div class="code-bar"><span>${esc(name)} <em class="badge ok">tested</em></span><span class="code-actions"><button class="copy-btn" data-alt="${i}">Copy</button></span></div>
          <pre><code class="language-python" data-alt="${i}">${esc(code)}</code></pre>
          ${outputOf({ id: `${e.id}#${name}` }) ? `<div class="printed"><p>Output</p><pre tabindex="0">${esc(outputOf({ id: `${e.id}#${name}` }))}</pre></div>` : ""}</div></details>`).join("")}
        ${versionsHTML(e)}</section>

        ${e.run?.length ? `<section class="sec sec-run"><h2>Run it elsewhere</h2>
          <ul class="docs">${e.run.map(([l, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(l)} ↗</a> <em>${esc(whereRuns(u))}</em></li>`).join("")}</ul></section>` : ""}

        <div class="refs">
        ${e.docs?.length ? `<section class="sec sec-docs"><h2>Docs &amp; further reading</h2>
          <ul class="docs">${e.docs.map(([l, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(l)} ↗</a></li>`).join("")}</ul></section>` : ""}

        ${(typeof SOURCES !== "undefined" && SOURCES[e.id]?.length) ? `<section class="sec sec-sources"><h2>Sources</h2><ul class="sources">${SOURCES[e.id].map(([claim, label, u]) =>
          `<li><span class="claim">${esc(claim)}</span> <a href="${esc(u)}" target="_blank" rel="noopener">${esc(label)} ↗</a></li>`).join("")}</ul></section>` : ""}
        </div>
        <p class="rule-note">Parameter starting values and size cut-offs on this page are rules of thumb unless a source above backs them. The library versions behind the code are listed under it.</p>

        <nav class="pager">
          <span>${prev ? `<a href="#${prev.id}"><small>← Previous</small>${esc(prev.title)}</a>` : ""}</span>
          <span style="text-align:right">${next ? `<a href="#${next.id}"><small>Next →</small>${esc(next.title)}</a>` : ""}</span>
        </nav>
      </article>`;

    const runOpen = main.querySelector(".run-open-btn");
    if (runOpen) runOpen.onclick = () => {
      const host = main.querySelector(".runner-host"), pre = main.querySelector(".code-wrap pre");
      if (host.hidden) {
        pre.hidden = true; host.hidden = false; runOpen.textContent = "Show original";
        const r = mountRunner(host, { code: e.code, plan: envOf(e).browser, onReset: () => {} });
        r.run();
      } else {
        PyRunner.busy && PyRunner.stop();
        host.innerHTML = ""; host.hidden = true; pre.hidden = false; runOpen.textContent = "▶ Run in browser";
      }
    };
    main.querySelectorAll(".pip-copy").forEach(b => b.onclick = async () => {
      try { await navigator.clipboard.writeText(b.dataset.pip); b.textContent = "Copied ✓"; } catch { b.textContent = "Select the line and copy"; }
      setTimeout(() => (b.textContent = "Copy"), 1600);
    });
    const mathEl = main.querySelector(".sec-math");
    if (mathEl) mathEl.addEventListener("toggle", () => {
      const body = mathEl.querySelector(".math-body");
      if (mathEl.open && !body.innerHTML) body.innerHTML = mathHTML(e.math);
    });
    main.querySelectorAll("code[data-alt]").forEach(el => {
      const code = e.alt[el.dataset.alt][1];
      el.innerHTML = AetherCode.html(code, "python");
    });
    main.querySelectorAll(".copy-btn[data-alt]").forEach(b => b.onclick = async () => {
      try { await navigator.clipboard.writeText(e.alt[b.dataset.alt][1]); b.textContent = "Copied ✓"; } catch { b.textContent = "Select the code and copy"; }
      setTimeout(() => (b.textContent = "Copy"), 1600);
    });
    const codeEl = main.querySelector(".sec-code .code-wrap code");
    codeEl.innerHTML = AetherCode.html(e.code, "python"); // Aether Code colors; plain text if highlight.js did not load
    const btn = main.querySelector(".copy-btn");
    btn.onclick = async () => {
      try { await navigator.clipboard.writeText(e.code); btn.textContent = "Copied ✓"; }
      catch {
        const r = document.createRange(); r.selectNodeContents(codeEl);
        const s = getSelection(); s.removeAllRanges(); s.addRange(r);
        btn.textContent = "Selected: ⌘/Ctrl+C";
      }
      setTimeout(() => (btn.textContent = "Copy"), 1800);
    };
    main.querySelectorAll(".tag").forEach(t => t.onclick = () => { search.value = t.dataset.tag; renderNav(); sidebar.classList.add("open"); });
    document.title = `${e.title} · meh.DataScience`;
  }

  // ── Method chooser ──
  let path = [];            // node ids visited, starting with CH.start
  let chooserView = "steps";
  try { const saved = JSON.parse(sessionStorage.getItem("mehds-path") || "null"); if (Array.isArray(saved) && saved.every(id => CH.nodes[id])) path = saved; } catch {}
  const savePath = () => { try { sessionStorage.setItem("mehds-path", JSON.stringify(path)); } catch {} };

  const stepLink = s => byId[s]
    ? `<a class="step" href="#${s}"><b>${esc(byId[s].title)}</b><span>${esc(byId[s].category)}</span></a>`
    : `<div class="step text"><b>${esc(s)}</b></div>`;

  function recipeHTML(node) {
    const supervised = node.evaluate?.some(s => ["classification-metrics", "regression-metrics"].includes(s));
    const extra = supervised ? CH.always.filter(s => ![...node.prepare, ...node.model, ...node.evaluate].includes(s)) : [];
    const L = node.labels || ["Prepare", "Model: try in this order", "Evaluate"];
    const cols = [
      ["1", L[0], node.prepare],
      ["2", L[1], node.model],
      ["3", L[2], node.evaluate],
    ].filter(([, , steps]) => steps && steps.length);
    return `
      <div class="recipe">
        <p class="eyebrow">Recommended approach</p>
        <h2 class="recipe-title">${esc(node.title)}</h2>
        <p class="summary">${esc(node.why)}</p>
        <div class="pipeline">
          ${cols.map(([n, label, steps]) => `
            <div class="stage"><div class="stage-head"><i>${n}</i>${esc(label)}</div>
              ${steps.map(stepLink).join("")}
            </div>`).join("")}
        </div>
        ${extra.length ? `<p class="also">Every supervised project also needs: ${extra.map(s => `<a href="#${s}">${esc(byId[s].title)}</a>`).join(" · ")}</p>` : ""}
        ${node.watch?.length ? `<div class="callout"><b>Watch out for</b>${list(node.watch)}</div>` : ""}
      </div>`;
  }

  function stepsHTML() {
    if (!path.length || path[0] !== CH.start) path = [CH.start];
    const crumbs = path.slice(0, -1).map((id, i) => {
      const nextId = path[i + 1];
      const opt = CH.nodes[id].options.find(o => o[2] === nextId);
      return `<button class="crumb-step" data-depth="${i}">${esc(opt ? opt[0] : id)}</button>`;
    });
    const node = CH.nodes[path[path.length - 1]];
    return `
      <div class="trail">
        <button class="crumb-step start" data-depth="-1">Start</button>
        ${crumbs.map(c => `<span class="sep">›</span>${c}`).join("")}
      </div>
      ${node.q ? `
        <h2 class="question">${esc(node.q)}</h2>
        <div class="options">
          ${node.options.map(([label, desc, next]) => `
            <button class="option" data-next="${esc(next)}">
              <b>${esc(label)}</b>${desc ? `<span>${esc(desc)}</span>` : ""}
            </button>`).join("")}
        </div>` : recipeHTML(node)}
      ${path.length > 1 ? `<button class="btn ghost back-btn">← Back</button>` : ""}`;
  }

  function mapHTML(id = CH.start, label = null) {
    const node = CH.nodes[id];
    if (!node.q) {
      return `<li><span class="map-opt">${esc(label)}</span><button class="map-leaf" data-leaf="${esc(id)}">${esc(node.title)}</button></li>`;
    }
    const kids = node.options.map(([l, , next]) => mapHTML(next, l)).join("");
    const head = `<span class="map-q">${esc(node.q)}</span>`;
    return label === null
      ? `<ul class="tree"><li>${head}<ul>${kids}</ul></li></ul>`
      : `<li><span class="map-opt">${esc(label)}</span>${head}<ul>${kids}</ul></li>`;
  }
  function pathTo(target, id = CH.start, acc = []) {
    acc = [...acc, id];
    if (id === target) return acc;
    for (const [, , next] of CH.nodes[id].options || []) { const p = pathTo(target, next, acc); if (p) return p; }
    return null;
  }

  function renderChooser() {
    main.innerHTML = `
      <div class="chooser">
        <p class="eyebrow">Method chooser</p>
        <h1>What should I use?</h1>
        <p class="summary">Answer a few questions to get a recipe: how to prepare the data, which models to try in order, how to evaluate, and what to watch out for. Every step links to its page.</p>
        <div class="seg" role="tablist">
          <button role="tab" data-view="steps" aria-selected="${chooserView === "steps"}">Step by step</button>
          <button role="tab" data-view="map" aria-selected="${chooserView === "map"}">Full map</button>
        </div>
        <div id="chooser-body">${chooserView === "steps" ? stepsHTML() : `<p class="map-hint">Click any recipe to open it.</p><div class="scroll map">${mapHTML()}</div>`}</div>
      </div>`;
    main.querySelectorAll(".seg button").forEach(b => b.onclick = () => { chooserView = b.dataset.view; renderChooser(); });
    main.querySelectorAll(".option").forEach(b => b.onclick = () => { path.push(b.dataset.next); savePath(); renderChooser(); main.scrollTop = 0; });
    main.querySelectorAll(".crumb-step").forEach(b => b.onclick = () => { path = path.slice(0, Number(b.dataset.depth) + 1); if (!path.length) path = [CH.start]; savePath(); renderChooser(); });
    const back = main.querySelector(".back-btn");
    if (back) back.onclick = () => { path.pop(); savePath(); renderChooser(); };
    main.querySelectorAll(".map-leaf").forEach(b => b.onclick = () => { path = pathTo(b.dataset.leaf); chooserView = "steps"; savePath(); renderChooser(); main.scrollTop = 0; });
    document.title = "Method chooser · meh.DataScience";
  }

  // ── Figure gallery ──
  function renderGallery() {
    const withImages = ENTRIES.filter(e => e.images?.length);
    const cats = CATEGORIES.filter(c => withImages.some(e => e.category === c));
    main.innerHTML = `<div class="gallery">
      <p class="eyebrow">Figure gallery</p>
      <h1>Figures and tables that communicate</h1>
      <p class="summary">Every image below was rendered from the code on its page. Open one for the code, why it works, and the mistakes to avoid.</p>
      ${cats.map(c => `
        <h2>${esc(c)}</h2>
        <div class="thumbs">
          ${withImages.filter(e => e.category === c).map(e => `
            <a class="thumb" href="#${e.id}">
              <img src="${esc(e.images[0][0])}" alt="${esc(e.images[0][1])}" loading="lazy">
              <b>${esc(e.title)}</b>
            </a>`).join("")}
        </div>`).join("")}
    </div>`;
    document.title = "Figure gallery · meh.DataScience";
  }

  // ── Playground ──
  const DATASETS = [
    ["Iris", "Classification · 150 flowers, 4 measurements, 3 species", `from sklearn.datasets import load_iris\ndf = load_iris(as_frame=True).frame\nprint(df.shape)\ndf.head()`],
    ["Breast cancer", "Classification · 569 tumors, 30 features, benign or malignant", `from sklearn.datasets import load_breast_cancer\ndf = load_breast_cancer(as_frame=True).frame\nprint(df.shape)\ndf.describe().T.head(10)`],
    ["Wine", "Classification · 178 wines, 13 chemical measurements, 3 cultivars", `from sklearn.datasets import load_wine\ndf = load_wine(as_frame=True).frame\ndf.groupby("target").mean().T.head(8)`],
    ["Diabetes", "Regression · 442 patients, 10 baseline variables, disease progression", `from sklearn.datasets import load_diabetes\ndf = load_diabetes(as_frame=True).frame\ndf.corr()["target"].sort_values()`],
    ["Digits", "Images · 1,797 handwritten digits, 8×8 pixels", `from sklearn.datasets import load_digits\nimport matplotlib.pyplot as plt\nd = load_digits()\nfig, axes = plt.subplots(1, 8, figsize=(8, 1.4))\nfor ax, img, y in zip(axes, d.images, d.target):\n    ax.imshow(img, cmap="gray_r"); ax.set_title(y); ax.axis("off")\nplt.show()`],
    ["CO₂ (Mauna Loa)", "Time series · weekly CO₂ readings, 1958–2001", `import statsmodels.api as sm\nimport matplotlib.pyplot as plt\nco2 = sm.datasets.co2.load_pandas().data["co2"].resample("MS").mean().interpolate()\nco2.plot(title="Atmospheric CO₂ (ppm), monthly")\nplt.show()\nco2.tail()`],
    ["Sunspots", "Time series · yearly sunspot counts, 1700–2008", `import statsmodels.api as sm\nsun = sm.datasets.sunspots.load_pandas().data\nsun.set_index("YEAR")["SUNACTIVITY"].describe()`],
    ["US macroeconomic data", "Panel of quarterly GDP, inflation, unemployment, 1959–2009", `import statsmodels.api as sm\nmacro = sm.datasets.macrodata.load_pandas().data\nmacro[["year", "quarter", "realgdp", "infl", "unemp"]].tail()`],
    ["Synthetic classification", "Make your own: choose rows, features and class balance", `from sklearn.datasets import make_classification\nimport pandas as pd\nX, y = make_classification(n_samples=1000, n_features=6, n_informative=3, weights=[0.9], random_state=0)\ndf = pd.DataFrame(X, columns=[f"x{i}" for i in range(6)]).assign(y=y)\ndf["y"].value_counts()`],
  ];
  const STARTER = `# Python ${ENVI.browser.python || ""} in your browser (Pyodide ${ENVI.browser.pyodide || ""}).
# Libraries load on demand: pandas, scikit-learn, statsmodels,
# matplotlib, scipy, polars, duckdb and more.
# Pick a dataset or upload a CSV. Ctrl/⌘+Enter runs.
import pandas as pd
from sklearn.datasets import load_iris
from sklearn.model_selection import cross_val_score
from sklearn.ensemble import RandomForestClassifier

df = load_iris(as_frame=True).frame
X, y = df.drop(columns="target"), df["target"]
scores = cross_val_score(RandomForestClassifier(random_state=0), X, y, cv=5)
print(f"5-fold accuracy: {scores.mean():.3f} ± {scores.std():.3f}")
df.head()`;
  let playgroundCode = null;
  function renderPlayground() {
    main.innerHTML = `<div class="playground">
      <p class="eyebrow">Python playground</p>
      <h1>Try it in your browser</h1>
      <p class="summary">Real Python running on your computer, in this tab: nothing is sent to a server. The first run downloads Python and the libraries (tens of megabytes); after that your browser caches them.</p>
      <div class="pg-grid">
        <div class="pg-main"><div class="pg-runner"></div></div>
        <aside class="pg-side">
          <h2>Sample datasets</h2>
          <p class="pg-hint">These ship inside scikit-learn and statsmodels, so they load without a download. Click one to put its loading code in the editor.</p>
          <div class="pg-datasets">${DATASETS.map(([n, d], i) => `<button type="button" class="pg-ds" data-i="${i}"><b>${esc(n)}</b><span>${esc(d)}</span></button>`).join("")}</div>
          <h2>Your own data</h2>
          <label class="pg-upload">Upload a CSV<input type="file" accept=".csv,.tsv,.txt,.json,.parquet"></label>
          <p class="pg-hint">The file stays in this tab. Then read it with <code>pd.read_csv("name.csv")</code>.</p>
          <h2>Limits</h2>
          <ul class="clean pg-limits">
            <li>Library versions are Pyodide's (e.g. scikit-learn ${esc(ENVI.entries?.["random-forest"]?.browser.versions?.["scikit-learn"] || "")}), which can be older than the desktop ones.</li>
            <li>No PyTorch, Transformers or SHAP, no internet access from Python, and one CPU thread.</li>
            <li>Pure-Python packages can be added with <code>import micropip; await micropip.install("name")</code>.</li>
          </ul>
        </aside>
      </div>
    </div>`;
    const r = mountRunner(main.querySelector(".pg-runner"), { code: playgroundCode ?? STARTER, keep: true, onReset: () => { playgroundCode = null; } });
    r.setCode(playgroundCode ?? STARTER);
    r.textarea.addEventListener("input", () => (playgroundCode = r.textarea.value));
    main.querySelectorAll(".pg-ds").forEach(b => b.onclick = () => { r.setCode(DATASETS[b.dataset.i][2]); playgroundCode = r.textarea.value; r.textarea.focus(); });
    main.querySelector(".pg-upload input").onchange = async ev => {
      const f = ev.target.files[0]; if (!f) return;
      const safe = f.name.replace(/[^\w.\-]/g, "_");
      PyRunner.sendFile(safe, await f.arrayBuffer());
      r.setCode(`import pandas as pd\ndf = pd.read_csv("${safe}")\nprint(df.shape)\ndf.head()`); playgroundCode = r.textarea.value;
    };
    document.title = "Python playground · meh.DataScience";
  }

  // ── Home ──
  const WORKFLOW = [
    ["Get & clean", "pandas-essentials"], ["Explore", "eda"], ["Engineer features", "feature-engineering"],
    ["Model", "gradient-boosting"], ["Evaluate", "classification-metrics"], ["Ship & monitor", "serve-fastapi"],
  ];
  function renderHome() {
    main.innerHTML = `<div class="home">
      <section class="hero">
        <p class="eyebrow">meh.DataScience · field guide</p>
        <h1>Data science, from raw data to production<i>.</i></h1>
        <p>Wrangling, statistics, machine learning, deep learning, LLMs and MLOps. Each page explains how the method works with diagrams and plots, shows the math when you want it, and has a Python example with its output, common mistakes, and links to places that run it. Press <kbd>/</kbd> to search.</p>
        <div class="stats">
          <div><b>${ENTRIES.length}</b><span>methods</span></div>
          <div><b>${CATEGORIES.length}</b><span>categories</span></div>
          <div><b>${Object.values(CH.nodes).filter(n => !n.q).length}</b><span>chooser recipes</span></div>
        </div>
        <div class="hero-actions">
          <a class="btn primary" href="#chooser">Find the right method</a>
          <a class="btn ghost" href="course/index.html">New here? Take the course</a>
          <a class="btn ghost" href="#playground">Try Python in the browser</a>
          <a class="btn ghost" href="#gallery">Figure gallery</a>
          <a class="btn ghost" href="#browse">Browse everything</a>
        </div>
      </section>

      <h2>The workflow</h2>
      <ol class="workflow">
        ${WORKFLOW.map(([label, id], i) => `<li><a href="#${id}"><i>${i + 1}</i><b>${esc(label)}</b><span>${esc(byId[id].title)}</span></a></li>`).join("")}
      </ol>

      <h2>Start from your goal</h2>
      <div class="goal-grid">
        ${CH.nodes[CH.start].options.map(([label, desc, next]) => `<button class="goal" data-next="${esc(next)}"><b>${esc(label)}</b><span>${esc(desc)}</span></button>`).join("")}
      </div>

      <h2 id="browse">All methods</h2>
      ${GROUPS.map(g => `
        <h3 class="group-title">${esc(g.name)}</h3>
        <div class="cat-grid">
          ${g.categories.map(c => {
            const items = ENTRIES.filter(e => e.category === c);
            return items.length ? `<div class="cat-card"><h3>${esc(c)}<span>${items.length}</span></h3>${items.map(e => `<a href="#${e.id}">${esc(e.title)}</a>`).join("")}</div>` : "";
          }).join("")}
        </div>`).join("")}

      <p class="footnote">Every example lists the library versions it was tested with (Python ${esc(ENVI.desktop.python || "")}, e.g. scikit-learn ${esc(ENVI.entries?.["random-forest"]?.desktop["scikit-learn"] || "")}) and a <code>pip install</code> line to match them.
      ${Object.values(ENVI.entries || {}).filter(x => x.browser.runs).length} of the ${ENTRIES.length} examples also run in your browser on Pyodide ${esc(ENVI.browser.pyodide || "")}, whose library versions can be older; each example shows both.</p>
    </div>`;
    main.querySelectorAll(".goal").forEach(b => b.onclick = () => { path = [CH.start, b.dataset.next]; chooserView = "steps"; savePath(); location.hash = "chooser"; });
    document.title = "meh.DataScience";
  }

  // ── Routing ──
  function route() {
    const id = location.hash.replace(/^#\/?/, "");
    if (id === "browse") {
      if (!main.querySelector("#browse")) { renderHome(); renderNav(); }
      main.querySelector("#browse").scrollIntoView();
      return;
    }
    if (id === "chooser") renderChooser();
    else if (id === "gallery") renderGallery();
    else if (id === "playground") renderPlayground();
    else if (id && byId[id]) { openPathTo(id); renderEntry(byId[id]); }
    else renderHome();
    renderNav();
    main.scrollTop = 0;
    main.focus({ preventScroll: true });
    sidebar.classList.remove("open");
    const active = nav.querySelector(".nav-link.active");
    if (active) active.scrollIntoView({ block: "nearest" });
  }
  window.addEventListener("hashchange", route);
  route();
})();
