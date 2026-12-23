// Runs in <head> before the page draws, so the right theme and background
// appear immediately. Needs catalog.js and site-config.js loaded first.
(function () {
  var C = window.AETHER_CATALOG || {}, S = window.SITE_CONFIG || {};
  var d = document.documentElement.dataset;

  function randomPool() {
    var all = (C.backgrounds || []).filter(function (b) { return b.id && b.kind; });
    var p = S.randomPool || "artwork";
    var ids = Array.isArray(p)
      ? p.filter(function (id) { return all.some(function (b) { return b.id === id; }); })
      : all.filter(function (b) { return p === "all" || b.kind === "image"; }).map(function (b) { return b.id; });
    return ids.length ? ids : ["deep-space"];
  }

  // Turns a menu choice into a real background id.
  // "random" is picked once per visit (per browser tab) and remembered for that visit.
  window.aetherResolveBackground = function (choice, theme, reshuffle) {
    if (choice === "recommended") return theme.bg;
    if (choice !== "random") return choice;
    var ids = randomPool(), pick = null;
    try { pick = reshuffle ? null : sessionStorage.getItem("randomBackground"); } catch (e) {}
    if (!pick || ids.indexOf(pick) < 0) {
      var last = pick;
      do { pick = ids[Math.floor(Math.random() * ids.length)]; } while (ids.length > 1 && pick === last);
      try { sessionStorage.setItem("randomBackground", pick); } catch (e) {}
    }
    return pick;
  };

  var saved = {};
  try { saved = JSON.parse(localStorage.getItem("appearance") || "{}"); } catch (e) {}
  var themes = C.themes || [{ id: "midnight", bg: "deep-space" }];
  var themeId = saved.theme || (C.defaults || {}).theme || "midnight";
  // Embedded viewers that ask for light mode get Daylight until the visitor picks a theme.
  if (!saved.theme && d.theme === "light") themeId = "daylight";
  var theme = themes.filter(function (t) { return t.id === themeId; })[0] || themes[0];

  d.aetherTheme = theme.id;
  d.atmosphereTheme = theme.id;
  d.atmosphereBackground = window.aetherResolveBackground(saved.background || S.defaultBackground || "recommended", theme);
  d.atmosphereIntensity = saved.intensity || S.defaultIntensity || (C.defaults || {}).intensity || "balanced";
})();
