/* Search page: filters the post list embedded by build.mjs. No framework. */
(function () {
  "use strict";
  var D = window.SU_SEARCH || { lang: "hi", posts: [], cats: {} };
  var lang = D.lang;
  var input = document.querySelector('.search-page input[name="q"]');
  var results = document.getElementById("results");
  var count = document.getElementById("count");
  var none = document.getElementById("none");
  var pre = lang === "en" ? "../" : "";

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function fmt(iso) {
    var M = lang === "hi"
      ? ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"]
      : ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    var p = String(iso).split("-");
    return Number(p[2]) + " " + M[Number(p[1]) - 1] + " " + p[0];
  }
  function run(q) {
    var needle = (q || "").trim().toLowerCase();
    var hits = needle ? D.posts.filter(function (p) { return p.all.indexOf(needle) !== -1; }) : [];
    results.innerHTML = hits.map(function (p) {
      return '<a class="card" href="' + pre + "post/" + esc(p.slug) + '.html">' +
        '<div class="card-top"><span class="pill">' + esc(D.cats[p.cat] || p.cat) + "</span></div>" +
        "<h3>" + esc(p.title) + "</h3><p>" + esc(p.summary) + "</p>" +
        '<div class="card-meta"><span>' + esc(p.org) + "</span><span>" + fmt(p.posted) + "</span></div></a>";
    }).join("");
    count.textContent = needle ? hits.length + (lang === "hi" ? " अपडेट" : " updates") : "";
    none.hidden = !(needle && !hits.length);
  }

  var params = new URLSearchParams(location.search);
  if (input) input.value = params.get("q") || "";
  run(input ? input.value : "");
  document.querySelector(".search-page form").addEventListener("submit", function (e) {
    e.preventDefault();
    var q = input.value.trim();
    history.replaceState(null, "", "?q=" + encodeURIComponent(q));
    run(q);
  });
})();
