// Colors code with the Aether Code roles (see aether-code.css). Two parts:
//   command lines (bash, powershell, cmd): our own small tokenizer, because highlight.js leaves commands uncolored
//   programming languages: highlight.js, whose classes aether-code.css maps to the same roles
window.AetherCode = (function () {
  const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const mark = (role, t) => (role ? `<span class="ac-${role}">${esc(t)}</span>` : esc(t));
  const words = s => new Set(s.split(" "));
  // Commands whose next word is a subcommand (git commit), so it counts as an action too.
  const MULTI = words("git docker compose systemctl journalctl apt dnf brew gh tmux npm pip uv cargo winget net netsh sc diskutil sudo ufw ip gradle");
  const KEYWORDS = {
    bash: words("if then elif else fi for while until do done case esac in function select local export return exit alias source trap shift set"),
    powershell: words("if elseif else foreach for while do switch function param return try catch finally throw break continue in"),
    cmd: words("if else for do in exist not call goto set setlocal rem exit defined errorlevel"),
  };
  const RX = {
    bash: /(?<comment>(?:^|(?<=\s))#[^\n]*)|(?<string>"(?:\\.|[^"\\])*"|'[^']*')|(?<value>\$\{[^}]*\}|\$(?:\w+|[@#?*!$\-]))|(?<operator>\$\(\(?|\)\)?|\|\|?|&&?|;;?|\d?>>?(?:&\d)?|<<?<?|[(){}[\]])|(?<option>(?<![\w-])--?[A-Za-z][\w-]*)|(?<word>[^\s|&;<>()"'$]+)/gm,
    powershell: /(?<comment>#[^\n]*)|(?<string>"(?:""|[^"])*"|'(?:''|[^'])*')|(?<value>\$\{[^}]*\}|\$(?:env:)?[\w?]+|\$_)|(?<keyword>(?<!\w)-(?:eq|ne|gt|ge|lt|le|like|notlike|match|notmatch|contains|in|and|or|not|replace|split|join|f)\b)|(?<option>(?<![\w-])-[A-Za-z]\w*)|(?<operator>\$\(|@[({]|\|\|?|&&|\*?>>?|[;(){}[\]=,])|(?<word>[^\s|;(){}"'$,=[\]]+)/gm,
    cmd: /(?<comment>^\s*(?:rem\b|::)[^\n]*)|(?<string>"[^"\n]*")|(?<value>%%?~?\w+%?|![\w]+!)|(?<operator>\|\|?|&&?|\d?>>?(?:&\d)?|[()])|(?<option>(?<=\s)\/[A-Za-z?][\w:-]*)|(?<word>[^\s|&<>()"]+)/gim,
  };
  // list: true for table rows, where "cd .., cd -" holds several commands separated by commas.
  function shell(src, lang, list) {
    let out = "", last = 0, start = true, multi = false;
    for (const m of src.matchAll(RX[lang])) {
      const between = src.slice(last, m.index), t = m[0], g = m.groups;
      if (between.includes("\n")) start = true;
      out += esc(between); last = m.index + t.length;
      if (g.comment) { out += mark("comment", t); continue; }
      if (g.string) { out += mark("string", t); start = multi = false; continue; }
      if (g.value) { out += mark("value", t); start = false; continue; }
      if (g.keyword) { out += mark("keyword", t); continue; }
      if (g.option) { out += mark("field", t); continue; }
      if (g.operator) { out += mark("operator", t); if (/^(\||&|;|\(|\{|\$\(|@)/.test(t)) start = true; multi = false; continue; }
      if (list && t === ",") { out += mark("operator", t); start = lang !== "powershell"; multi = false; continue; }
      const comma = list && lang !== "powershell" && t.length > 1 && t.endsWith(","), w = comma ? t.slice(0, -1) : t, low = w.toLowerCase();
      let role = "";
      const assign = start && lang === "bash" && /^\w+\+?=/.exec(w);
      if (assign) { out += mark("value", assign[0].slice(0, -1)) + mark("operator", "=") + esc(w.slice(assign[0].length)); if (comma) out += mark("operator", ","); continue; }
      if (/^-?\d+(\.\.?\d+)*%?$/.test(w)) role = "value";
      else if (KEYWORDS[lang].has(lang === "bash" ? w : low) && (start || /^(in|do|then|else|exist|not|defined|errorlevel)$/.test(low))) role = "keyword";
      else if (lang === "powershell" && /^[A-Z][a-z]+-[A-Z]\w+$/.test(w)) role = "action";
      else if (start || (multi && /^[a-z][\w-]*$/.test(w))) role = "action";
      else if (/^[A-Z][A-Z_]{2,}([~^]\d*)?$/.test(w)) role = "value";         // URL, COMMIT, HEAD~1: replace these
      multi = role === "action" && MULTI.has(low);
      start = role === "keyword" && !/^(in|for|case|function|set|local|export|exit|return|exist|not|defined)$/.test(low);
      out += mark(role, w) + (comma ? mark("operator", ",") : "");
      if (comma) { start = true; multi = false; }
    }
    return out + esc(src.slice(last));
  }
  // highlight.js leaves most calls and fields plain. Color name( as an action and .name as a field, but only in
  // plain code: never inside strings, comments, titles or keywords, and not on import lines.
  const COMMAND = /^(gcc|g\+\+|clang(\+\+)?|cmake|ctest|make|gdb|valgrind|java|javac|jshell|jar|mvn|gradle|\.\/[\w.]+|\.\/gradlew|python3?|pip|uv|pytest|sqlite3|psql|mysql|mysqldump|pg_dump)(\s+[\w.\/~"-]|$|;|,)/;
  const SQL_WORDS = /^(LIMIT|ILIKE|EXPLAIN|PRAGMA|VACUUM|RETURNING|ANALYZE|CONFLICT|NOTHING)$/;
  const OPEN = /^<span class="hljs-(function|params|subst|class)"/;
  function refine(out, lang) {
    if (!/^(python|cpp|c|java|sql)$/.test(lang)) return out;
    // highlight.js marks declared names in Java and C as variables; your own names stay plain.
    if (lang !== "sql") out = out.replace(/class="hljs-variable"/g, 'class="hljs-params"');
    const stack = [];
    let line = "";
    return out.split(/(<[^>]+>)/).map(t => {
      if (t.startsWith("</")) { stack.pop(); return t; }
      if (t.startsWith("<")) { stack.push(OPEN.test(t)); return t; }
      const plain = stack.every(Boolean);
      return t.replace(/(\.)?\b([A-Za-z_]\w*)(?=(\(?))|\n/g, (m, dot, name, paren) => {
        if (m === "\n") { line = ""; return m; }
        const imports = /^\s*(import|from|package|using|#)/.test(line);
        line += m;
        if (!plain || imports) return m;
        if (paren) return lang === "sql" && !/^[A-Z_]+$/.test(name) ? m : (dot || "") + `<span class="ac-action">${name}</span>`;
        if (lang === "sql" && SQL_WORDS.test(name)) return `${dot || ""}<span class="ac-keyword">${name}</span>`;
        return dot ? `.<span class="ac-field">${name}</span>` : m;
      });
    }).join("");
  }
  function html(src, lang, list = false) {
    // Rows such as "gcc main.c -o app" in a language guide are command lines.
    if (list && COMMAND.test(src) && !RX[lang] && lang !== "text") return shell(src, "bash", true);
    if (RX[lang]) return shell(src, lang, list);
    if (lang === "text" || !window.hljs?.getLanguage(lang)) return lang === "text" && list ? mark("action", src) : esc(src);
    try { return refine(hljs.highlight(src, { language: lang, ignoreIllegals: true }).value, lang); } catch { return esc(src); }
  }
  return { html };
})();
