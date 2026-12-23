// Shared by the hub and every guide: page header, Appearance menu, small helpers.
// The page sets <body data-root=".." data-guide="python">; root is the path back to the repo's top folder.
// A topic site such as meh.DataScience reuses these files for its own course and sets GUIDE.site (name, logo, links).
window.MT = (function () {
  const root = document.body.dataset.root || ".", guide = document.body.dataset.guide || "";
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch {} },
  };
  // Lesson checkmarks were removed; clear any left over in this browser.
  try { Object.keys(localStorage).filter(k => k.startsWith("mehtut-done-")).forEach(k => localStorage.removeItem(k)); } catch {}
  const LANG = {
    python: { name: "Python", hl: "python", ext: "py" }, c: { name: "C", hl: "c", ext: "c" },
    cpp: { name: "C++", hl: "cpp", ext: "cpp" }, java: { name: "Java", hl: "java", ext: "java" },
    bash: { name: "Bash", hl: "bash", ext: "sh" }, text: { name: "Text", hl: "plaintext", ext: "txt" },
  };
  const GUIDES = window.GUIDES || [];
  // The lookup sites (meh.Reference, meh.DataScience) are neighbors, both on GitHub Pages and in the projects folder.
  const SITE = name => `${root}/../${name}/`, REF = SITE("mehReference");
  const OWN = window.GUIDE?.site || {
    name: "meh.Tutorials", logo: "brand/meh-tutorials-lockup-dark.svg", width: 196,
    links: [["Courses", `${root}/index.html`], ["Everyday tasks", `${root}/index.html#compare`], ["meh.Reference ↗", `${REF}index.html`]],
  };

  document.body.insertAdjacentHTML("afterbegin", `
  <header class="topbar">
    <button id="menu-btn" class="icon-btn" aria-label="Toggle menu"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button>
    <a class="brand-lockup" href="${root}/index.html" aria-label="${OWN.name} home"><img src="${root}/${OWN.logo}" alt="${OWN.name}" width="${OWN.width}" height="38"></a>
    <div class="topbar-right">
      ${GUIDES.map(g => `<a class="top-link${g.id === guide ? " here" : ""}" href="${root}/${g.id}/index.html"${g.id === guide ? ' aria-current="page"' : ""}>${esc(g.name)}</a>`).join("")}
      ${OWN.links.map(([label, url]) => `<a class="top-link" href="${url}">${esc(label)}</a>`).join("")}
      <a class="top-link wide" href="https://mehtastable.github.io/">mehtastable ↗</a>
      <div class="appearance">
        <button class="theme-btn" id="appearanceBtn" type="button" aria-expanded="false" aria-controls="appearancePanel" title="Theme and background">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor"/></svg><span>Appearance</span></button>
        <div class="appearance-panel" id="appearancePanel" hidden>
          <label>Theme<select id="themeSelect"></select></label><label>Background<select id="bgSelect"></select></label>
          <label>Intensity<select id="intensitySelect"></select></label><button type="button" class="reset" id="appearanceReset">Reset to default</button>
        </div>
      </div>
    </div>
  </header>`);

  // ── Appearance: same logic and "appearance" storage key as mehtastable.github.io and meh.DataScience ──
  (function () {
    const CAT = window.AETHER_CATALOG || {}, SITE = window.SITE_CONFIG || {};
    const THEMES = CAT.themes || [{ id: "midnight", label: "Midnight", bg: "deep-space" }];
    const BACKGROUNDS = (CAT.backgrounds || [{ id: "recommended", label: "Match theme" }]).slice();
    BACKGROUNDS.splice(1, 0, { id: "random", label: "Random each visit" });
    const INTENSITIES = CAT.intensities || [{ id: "balanced", label: "Balanced" }];
    const DEFAULTS = Object.assign({ theme: "midnight", background: "recommended", intensity: "balanced" }, CAT.defaults || {},
      SITE.defaultBackground ? { background: SITE.defaultBackground } : {}, SITE.defaultIntensity ? { intensity: SITE.defaultIntensity } : {});
    const d = document.documentElement.dataset;
    let saved = {};
    try { saved = JSON.parse(store.get("appearance") || "{}") || {}; } catch {}
    let state = { ...DEFAULTS, ...saved };
    if (!saved.theme && d.aetherTheme && THEMES.some(t => t.id === d.aetherTheme)) state.theme = d.aetherTheme;
    if (!THEMES.some(t => t.id === state.theme)) state.theme = DEFAULTS.theme;
    if (!BACKGROUNDS.some(b => b.id === state.background)) state.background = DEFAULTS.background;
    if (!INTENSITIES.some(i => i.id === state.intensity)) state.intensity = DEFAULTS.intensity;
    function apply(save, reshuffle, override) {
      const theme = THEMES.find(t => t.id === (override || state.theme)) || THEMES[0];
      d.aetherTheme = d.atmosphereTheme = theme.id;
      d.atmosphereBackground = window.aetherResolveBackground ? window.aetherResolveBackground(state.background, theme, reshuffle)
        : (/recommended|random/.test(state.background) ? theme.bg : state.background);
      d.atmosphereIntensity = state.intensity;
      d.scheme = theme.scheme || (/light/.test(theme.label || "") ? "light" : "dark");
      if (save) store.set("appearance", JSON.stringify(state));
    }
    function fill(select, items, value) {
      let parent = select;
      for (const it of items) {
        if (it.group) { parent = document.createElement("optgroup"); parent.label = it.group; select.appendChild(parent); continue; }
        parent.appendChild(new Option(it.label, it.id, false, it.id === value));
      }
      select.value = value;
    }
    const T = $("#themeSelect"), B = $("#bgSelect"), I = $("#intensitySelect");
    fill(T, THEMES, state.theme); fill(B, BACKGROUNDS, state.background); fill(I, INTENSITIES, state.intensity);
    T.onchange = () => { state.theme = T.value; apply(true); };
    B.onchange = () => { state.background = B.value; apply(true, state.background === "random"); };
    I.onchange = () => { state.intensity = I.value; apply(true); };
    $("#appearanceReset").onclick = () => {
      state = { ...DEFAULTS }; T.value = state.theme; B.value = state.background; I.value = state.intensity;
      try { localStorage.removeItem("appearance"); } catch {}
      apply(false);
    };
    const btn = $("#appearanceBtn"), panel = $("#appearancePanel");
    const setOpen = open => { panel.hidden = !open; btn.setAttribute("aria-expanded", open); };
    btn.onclick = e => { e.stopPropagation(); setOpen(panel.hidden); };
    document.addEventListener("click", e => { if (!panel.hidden && !panel.contains(e.target)) setOpen(false); });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && !panel.hidden) { setOpen(false); btn.focus(); } });
    // Paper is white: print in Daylight, then go back to the visitor's theme.
    addEventListener("beforeprint", () => apply(false, false, "daylight"));
    addEventListener("afterprint", () => apply(false));
    apply(false);
  })();

  async function copy(text, btn) {
    const old = btn.textContent;
    try { await navigator.clipboard.writeText(text); btn.textContent = "Copied ✓"; }
    catch { btn.textContent = "Select and press ⌘/Ctrl+C"; }
    setTimeout(() => (btn.textContent = old), 1600);
  }
  function highlight(scope) { scope.querySelectorAll("pre code[class^=language-]").forEach(c => (c.innerHTML = AetherCode.html(c.textContent, c.className.slice(9)))); }

  // Compiler Explorer link that carries the code in the URL (docs/API.md, /clientstate/). Same compiler versions as the tests.
  const CE = {
    c: { language: "c", id: "cg133", options: "-std=c17 -Wall -Wextra -pthread -lm" },
    cpp: { language: "c++", id: "g133", options: "-std=c++23 -Wall -Wextra -pthread" },
    java: { language: "java", id: "java2102", options: "" },
  };
  function explorerURL(lang, code) {
    const c = CE[lang];
    if (!c) return null;
    // Their file isn't called Main.java, so a public class wouldn't compile there.
    if (lang === "java") code = code.replace(/^public class Main/m, "class Main");
    const state = { sessions: [{ id: 1, language: c.language, source: code, compilers: [],
      executors: [{ arguments: "", stdin: "", compiler: { id: c.id, libs: [], options: c.options } }] }] };
    const json = JSON.stringify(state).replace(/[\u007F-\uFFFF]/g, ch => "\\u" + ch.charCodeAt(0).toString(16).padStart(4, "0"));
    return "https://godbolt.org/clientstate/" + encodeURIComponent(btoa(json));
  }
  return { CE, SITE, REF, OWN, $, esc, store, root, guide, LANG, copy, highlight, explorerURL };
})();
