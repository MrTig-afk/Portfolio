// Theme before first paint: a saved choice wins, else the device setting (CSS) decides.
// A file, not an inline script, so the hash-based CSP allows it through 'self'.
try { var t = localStorage.getItem("theme"); if (t === "light" || t === "dark") document.documentElement.dataset.theme = t; } catch (e) {}
window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };

// Phone loading glow (CSS draws it): on until the page has loaded, and again from a tap until the next page replaces this one.
(function () {
  var root = document.documentElement, off = function () { delete root.dataset.loading; }, timer;
  function on() {
    root.dataset.loading = "";
    clearTimeout(timer);
    timer = setTimeout(off, 8000); // a stopped or stalled load must not glow for ever
  }
  on();
  addEventListener("load", off);
  addEventListener("pageshow", function (e) { if (e.persisted) off(); });
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    if (a.target || a.hasAttribute("download") || a.origin !== location.origin || (a.pathname === location.pathname && a.hash)) return;
    on();
  });
})();

// Text morph: for a navigation between a project card and its case study, both titles share one name,
// so the browser moves one into the other. pagereveal fires before the first paint, so this lives here.
(function () {
  var named;
  function slug(url) { var m = /^\/work\/([\w-]+)\/?$/.exec(new URL(url, location.href).pathname); return m && m[1]; }
  function name(e, other) {
    if (named) { named.style.viewTransitionName = ""; named = null; }
    if (!e.viewTransition || !other || !other.url) return;
    var here = slug(location.href), there = slug(other.url);
    if (!here === !there) return;
    named = here ? document.querySelector(".ph1 h1") : document.querySelector('.pcard[href="/work/' + there + '"] h3');
    if (named) named.style.viewTransitionName = "title";
  }
  addEventListener("pageswap", function (e) { name(e, e.activation && e.activation.entry); });
  addEventListener("pagereveal", function (e) { name(e, window.navigation && navigation.activation && navigation.activation.from); });
})();
