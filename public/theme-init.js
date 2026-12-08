/* Pre-paint theme. Loaded as a same-origin script (no inline script, so the CSP needs no hash for it).
   The default theme comes from the server-rendered data-theme attribute on <html>. */
(function () {
  var root = document.documentElement;
  var t = root.dataset.theme === "dark" ? "dark" : "light";
  try {
    var s = localStorage.getItem("eo-theme");
    if (s === "light" || s === "dark") t = s;
  } catch {}
  root.dataset.theme = t;
})();
