/* ==========================================================================
   Sarkari Update — app
   Reads posts.json and renders home, category, post and search pages.
   No build step, no framework.
   ========================================================================== */
(function () {
  "use strict";

  var CFG = window.SITE_CONFIG || {};
  var CATS = [
    { key: "jobs",      hi: "लेटेस्ट जॉब्स",  en: "Latest Jobs",  cls: "jobs" },
    { key: "result",    hi: "रिजल्ट",         en: "Results",      cls: "result" },
    { key: "admit",     hi: "एडमिट कार्ड",    en: "Admit Card",   cls: "admit" },
    { key: "admission", hi: "एडमिशन",         en: "Admission",    cls: "admission" },
    { key: "answerkey", hi: "आंसर की",        en: "Answer Key",   cls: "answerkey" },
    { key: "syllabus",  hi: "सिलेबस",         en: "Syllabus",     cls: "syllabus" }
  ];

  var T = {
    hi: {
      home: "होम", latest: "ताज़ा अपडेट", latestUpdates: "ताज़ा अपडेट",
      allUpdates: "सभी अपडेट", viewAll: "सभी देखें", readMore: "पूरी जानकारी",
      search: "खोजें", searchPlaceholder: "पोस्ट या विभाग खोजें…",
      searchTitle: "खोज", searchEmpty: "कुछ नहीं मिला। दूसरे शब्द से खोजें।",
      posts: "अपडेट", updated: "अपडेट किया", lastUpdated: "आखिरी अपडेट",
      importantDates: "महत्वपूर्ण तारीखें", fee: "आवेदन शुल्क", age: "आयु सीमा",
      vacancy: "वैकेंसी की जानकारी", links: "महत्वपूर्ण लिंक", official: "आधिकारिक",
      officialSite: "आधिकारिक वेबसाइट", notification: "आधिकारिक सूचना", apply: "ऑनलाइन आवेदन",
      noticeDate: "सूचना तिथि", postedOn: "पोस्ट तिथि", lastDate: "आवेदन की आखिरी तारीख",
      noteTitle: "ध्यान दें",
      note: "यहाँ दी गई जानकारी आधिकारिक सूचना से छोटे शब्दों में तैयार की गई है। आवेदन करने या फीस भरने से पहले आधिकारिक वेबसाइट पर सूचना ज़रूर पढ़ें।",
      related: "इसी श्रेणी के अपडेट", backHome: "होम पर लौटें", emptyCat: "इस श्रेणी में अभी कोई अपडेट नहीं है।",
      newBadge: "नया", total: "कुल अपडेट", categories: "श्रेणियाँ", org: "विभाग",
      catAll: "सभी", disclaimer: "यह एक निजी अपडेट वेबसाइट है, किसी सरकारी विभाग से संबद्ध नहीं है। हर पोस्ट में आधिकारिक स्रोत का लिंक दिया गया है।",
      quickLinks: "ज़रूरी लिंक", about: "वेबसाइट के बारे में"
    },
    en: {
      home: "Home", latest: "Latest updates", latestUpdates: "Latest updates",
      allUpdates: "All updates", viewAll: "View all", readMore: "Read details",
      search: "Search", searchPlaceholder: "Search a post or department…",
      searchTitle: "Search", searchEmpty: "Nothing found. Try another word.",
      posts: "updates", updated: "Updated", lastUpdated: "Last updated",
      importantDates: "Important dates", fee: "Application fee", age: "Age limit",
      vacancy: "Vacancy details", links: "Important links", official: "Official",
      officialSite: "Official website", notification: "Official notice", apply: "Apply online",
      noticeDate: "Notice date", postedOn: "Posted on", lastDate: "Last date to apply",
      noteTitle: "Note",
      note: "Every post here is a short summary of an official notice. Read the official notice on the department's website before you apply or pay any fee.",
      related: "More in this category", backHome: "Back to home", emptyCat: "No updates in this category yet.",
      newBadge: "New", total: "Updates", categories: "Categories", org: "Department",
      catAll: "All", disclaimer: "This is an independent updates website, not connected to any government department. Each post links to its official source.",
      quickLinks: "Quick links", about: "About this site"
    }
  };

  var MONTHS = {
    hi: ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"],
    en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
  };

  var state = { lang: CFG.defaultLang === "en" ? "en" : "hi", posts: [], loaded: false };
  var $main, $header, $footer;

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function pick(obj) { return obj ? (obj[state.lang] || obj.hi || obj.en || "") : ""; }
  function catOf(key) { for (var i = 0; i < CATS.length; i++) if (CATS[i].key === key) return CATS[i]; return null; }
  function catLabel(key) { var c = catOf(key); return c ? c[state.lang] : key; }
  function fmtDate(iso) {
    if (!iso) return "";
    var p = String(iso).slice(0, 10).split("-");
    if (p.length !== 3) return iso;
    return Number(p[2]) + " " + MONTHS[state.lang][Number(p[1]) - 1] + " " + p[0];
  }
  function daysAgo(iso) {
    if (!iso) return 99;
    var d = new Date(iso + "T00:00:00");
    return Math.round((Date.now() - d.getTime()) / 86400000);
  }
  function isNew(p) { return daysAgo(p.posted) <= 3; }
  function byDate(a, b) { return String(b.posted).localeCompare(String(a.posted)); }
  function siteName() { return state.lang === "hi" ? (CFG.nameHi || "Sarkari Update") : (CFG.nameEn || "Sarkari Update"); }
  function siteTag() { return state.lang === "hi" ? (CFG.taglineHi || "") : (CFG.taglineEn || ""); }
  function link(url, extra) {
    return '<a href="' + esc(url) + '"' + (extra || "") + ' rel="noopener">';
  }
  function route() {
    var h = location.hash.replace(/^#/, "");
    if (!h || h === "/") return { page: "home" };
    var m;
    if ((m = h.match(/^\/cat\/([\w-]+)/))) return { page: "cat", cat: m[1] };
    if ((m = h.match(/^\/post\/([\w-]+)/))) return { page: "post", slug: m[1] };
    if ((m = h.match(/^\/search\?q=(.*)$/))) return { page: "search", q: decodeURIComponent(m[1]) };
    if (h === "/about") return { page: "about" };
    return { page: "home" };
  }
  function go(hash) { location.hash = hash; }

  /* ---------- chrome ---------- */
  function renderHeader() {
    var r = route();
    var nav = CATS.map(function (c) {
      var active = r.page === "cat" && r.cat === c.key ? ' aria-current="page"' : "";
      return '<li><a href="#/cat/' + c.key + '"' + active + '>' + esc(c[state.lang]) + "</a></li>";
    }).join("");
    $header.innerHTML =
      '<div class="head-bar">' +
        '<a class="brand" href="#/">' +
          '<span class="brand-mark" aria-hidden="true">SU</span>' +
          '<span class="brand-text"><span class="brand-name">' + esc(siteName()) + '</span>' +
          '<span class="brand-sub">' + esc(siteTag()) + "</span></span>" +
        "</a>" +
        '<div class="head-tools">' +
          '<form class="search-form" role="search" data-search>' +
            '<label class="skip" for="qTop">' + esc(T[state.lang].search) + "</label>" +
            '<input id="qTop" type="search" name="q" placeholder="' + esc(T[state.lang].searchPlaceholder) + '">' +
          "</form>" +
          '<div class="lang-toggle" role="group" aria-label="Language">' +
            '<button type="button" data-lang="hi" aria-pressed="' + (state.lang === "hi") + '">हिंदी</button>' +
            '<button type="button" data-lang="en" aria-pressed="' + (state.lang === "en") + '">English</button>' +
          "</div>" +
        "</div>" +
      "</div>" +
      '<nav class="cat-nav" aria-label="' + esc(T[state.lang].categories) + '"><ul>' +
        '<li><a href="#/"' + (r.page === "home" ? ' aria-current="page"' : "") + ">" + esc(T[state.lang].home) + "</a></li>" +
        nav +
      "</ul></nav>";
  }

  function renderFooter() {
    var quick = CATS.slice(0, 4).map(function (c) {
      return '<li><a href="#/cat/' + c.key + '">' + esc(c[state.lang]) + "</a></li>";
    }).join("");
    var more = CATS.slice(4).map(function (c) {
      return '<li><a href="#/cat/' + c.key + '">' + esc(c[state.lang]) + "</a></li>";
    }).join("");
    var who = CFG.ownerName
      ? '<span class="who">' + (CFG.ownerUrl
          ? '<a href="' + esc(CFG.ownerUrl) + '" rel="noopener">' + esc(CFG.ownerName) + "</a>"
          : esc(CFG.ownerName)) + "</span>"
      : "";
    $footer.innerHTML =
      '<div class="foot-in">' +
        "<div><h2>" + esc(siteName()) + "</h2>" +
          '<p class="disclaimer">' + esc(T[state.lang].disclaimer) + "</p></div>" +
        '<div><h2>' + esc(T[state.lang].quickLinks) + "</h2><ul>" + quick + "</ul></div>" +
        '<div><h2>' + esc(T[state.lang].categories) + "</h2><ul>" + more + "</ul></div>" +
      "</div>" +
      '<div class="foot-bottom"><span>&copy; ' + new Date().getFullYear() + " " + esc(siteName()) + "</span>" + who + "</div>";
  }

  /* ---------- pieces ---------- */
  function pill(cat, p) {
    var c = catOf(cat);
    var cls = c ? c.cls : "jobs";
    return '<span class="pill ' + cls + '">' + esc(c ? c[state.lang] : cat) + "</span>" +
      (p && isNew(p) ? '<span class="pill new">' + esc(T[state.lang].newBadge) + "</span>" : "");
  }
  function card(p) {
    return '<a class="card" href="#/post/' + esc(p.slug) + '">' +
      '<div class="card-top">' + pill(p.category, p) + "</div>" +
      "<h3>" + esc(pick(p.title)) + "</h3>" +
      "<p>" + esc(pick(p.summary)) + "</p>" +
      '<div class="card-meta"><span>' + esc(p.org) + "</span><span>" + esc(fmtDate(p.posted)) + "</span></div>" +
      "</a>";
  }
  function panel(cat, list) {
    var items = list.map(function (p) {
      return '<li><a href="#/post/' + esc(p.slug) + '">' + esc(pick(p.title)) +
        '<span class="date">' + esc(fmtDate(p.posted)) + "</span></a></li>";
    }).join("");
    return '<section class="panel">' +
      '<div class="panel-head"><span class="pill ' + cat.cls + '">' + esc(cat[state.lang]) + "</span>" +
        '<a class="more" href="#/cat/' + cat.key + '">' + esc(T[state.lang].viewAll) + " &rarr;</a></div>" +
      (items ? "<ul>" + items + "</ul>" : '<p class="empty-note">' + esc(T[state.lang].emptyCat) + "</p>") +
      "</section>";
  }
  function kvTable(rows) {
    if (!rows || !rows.length) return "";
    var body = rows.map(function (r) {
      var label = r["label_" + state.lang] || r.label_hi || r.label_en || "";
      return "<tr><th scope=\"row\">" + esc(label) + "</th><td>" + esc(r.value) + "</td></tr>";
    }).join("");
    return '<table class="kv">' + body + "</table>";
  }
  function block(title, html) {
    if (!html) return "";
    return '<section class="block"><h2>' + esc(title) + "</h2>" + html + "</section>";
  }

  /* ---------- pages ---------- */
  function pageHome() {
    var posts = state.posts.slice().sort(byDate);
    var latest = posts.slice(0, 8);
    var strip = latest.map(function (p) {
      return '<li><a href="#/post/' + esc(p.slug) + '">' + esc(pick(p.title)) +
        "<time>" + esc(fmtDate(p.posted)) + "</time></a></li>";
    }).join("");
    var panels = CATS.map(function (c) {
      return panel(c, posts.filter(function (p) { return p.category === c.key; }).slice(0, 5));
    }).join("");
    var newest = posts[0] ? fmtDate(posts[0].posted) : "";
    $main.innerHTML =
      '<section class="hero"><div class="hero-copy">' +
        "<h1>" + esc(siteName()) + "</h1><p>" + esc(siteTag()) + "</p></div>" +
        '<div class="hero-stats">' +
          "<div><strong>" + posts.length + "</strong>" + esc(T[state.lang].total) + "</div>" +
          "<div><strong>" + CATS.length + "</strong>" + esc(T[state.lang].categories) + "</div>" +
          "<div><strong>" + esc(newest) + "</strong>" + esc(T[state.lang].lastUpdated) + "</div>" +
        "</div></section>" +
      '<section class="strip"><h2>' + esc(T[state.lang].latestUpdates) + "</h2><ul>" + strip + "</ul></section>" +
      '<div class="cols three">' + panels + "</div>" +
      '<div class="sec-head"><h2>' + esc(T[state.lang].allUpdates) + "</h2></div>" +
      '<div class="card-grid">' + posts.slice(0, 6).map(card).join("") + "</div>";
    document.title = siteName() + " — " + siteTag();
  }

  function pageCat(key) {
    var c = catOf(key);
    if (!c) return pageHome();
    var posts = state.posts.filter(function (p) { return p.category === key; }).sort(byDate);
    $main.innerHTML =
      '<nav class="crumbs"><a href="#/">' + esc(T[state.lang].home) + "</a> / " + esc(c[state.lang]) + "</nav>" +
      '<div class="sec-head"><h2>' + esc(c[state.lang]) + "</h2></div>" +
      (posts.length
        ? '<div class="card-grid">' + posts.map(card).join("") + "</div>"
        : '<p class="empty-note">' + esc(T[state.lang].emptyCat) + "</p>");
    document.title = c[state.lang] + " — " + siteName();
  }

  function pagePost(slug) {
    var p = null;
    for (var i = 0; i < state.posts.length; i++) if (state.posts[i].slug === slug) p = state.posts[i];
    if (!p) return pageNotFound();
    var L = T[state.lang];
    var meta = [];
    if (p.notice_date) meta.push("<span>" + esc(L.noticeDate) + ": <strong>" + esc(fmtDate(p.notice_date)) + "</strong></span>");
    if (p.posted) meta.push("<span>" + esc(L.postedOn) + ": " + esc(fmtDate(p.posted)) + "</span>");
    if (p.last_date) meta.push("<span>" + esc(L.lastDate) + ": <strong>" + esc(fmtDate(p.last_date)) + "</strong></span>");
    var links = (p.links || []).map(function (l) {
      return '<a class="link-btn' + (l.official ? " official" : "") + '" href="' + esc(l.url) + '" target="_blank" rel="noopener">' +
        "<span>" + esc(pick(l.label)) + "</span>" +
        '<span class="tag">' + esc(l.official ? L.official : "") + "</span></a>";
    }).join("");
    var related = state.posts.filter(function (x) { return x.category === p.category && x.slug !== p.slug; })
      .sort(byDate).slice(0, 3);
    $main.innerHTML =
      '<nav class="crumbs"><a href="#/">' + esc(L.home) + '</a> / <a href="#/cat/' + esc(p.category) + '">' +
        esc(catLabel(p.category)) + "</a></nav>" +
      '<article class="post">' +
        '<div class="card-top">' + pill(p.category, p) + "</div>" +
        "<h1>" + esc(pick(p.title)) + "</h1>" +
        '<div class="post-meta">' + meta.join("") + "</div>" +
        '<p class="lede">' + esc(pick(p.summary)) + "</p>" +
        block(L.importantDates, kvTable(p.dates)) +
        block(L.fee, kvTable(p.fee)) +
        block(L.age, kvTable(p.age)) +
        block(L.vacancy, kvTable(p.vacancy)) +
        block(L.links, links ? '<div class="links">' + links + "</div>" : "") +
        '<p class="note"><strong>' + esc(L.noteTitle) + ":</strong> " + esc(L.note) + "</p>" +
      "</article>" +
      (related.length
        ? '<div class="related"><div class="sec-head"><h2>' + esc(L.related) + "</h2></div>" +
          '<div class="card-grid">' + related.map(card).join("") + "</div></div>"
        : "");
    document.title = pick(p.title) + " — " + siteName();
  }

  function pageSearch(q) {
    var L = T[state.lang];
    var needle = (q || "").trim().toLowerCase();
    var hits = !needle ? [] : state.posts.filter(function (p) {
      var hay = [pick(p.title), p.title.hi, p.title.en, p.summary.hi, p.summary.en, p.org, (p.tags || []).join(" ")]
        .join(" ").toLowerCase();
      return hay.indexOf(needle) !== -1;
    }).sort(byDate);
    $main.innerHTML =
      '<div class="search-page"><div class="sec-head"><h2>' + esc(L.searchTitle) + "</h2></div>" +
      '<form role="search" data-search><input type="search" name="q" value="' + esc(q || "") +
        '" placeholder="' + esc(L.searchPlaceholder) + '" aria-label="' + esc(L.search) + '">' +
        "<button type=\"submit\">" + esc(L.search) + "</button></form>" +
      (needle
        ? (hits.length
            ? '<p class="row-sub">' + hits.length + " " + esc(L.posts) + '</p><div class="card-grid">' + hits.map(card).join("") + "</div>"
            : '<p class="empty-note">' + esc(L.searchEmpty) + "</p>")
        : "") +
      "</div>";
    document.title = L.searchTitle + " — " + siteName();
  }

  function pageNotFound() {
    $main.innerHTML = '<div class="empty"><h2>' + esc(state.lang === "hi" ? "पेज नहीं मिला" : "Page not found") + "</h2>" +
      '<p><a href="#/">' + esc(T[state.lang].backHome) + "</a></p></div>";
  }

  /* ---------- router ---------- */
  function render() {
    var r = route();
    document.documentElement.lang = state.lang;
    renderHeader();
    renderFooter();
    if (!state.loaded) { $main.innerHTML = '<p class="empty-note">Loading…</p>'; return; }
    if (r.page === "home") pageHome();
    else if (r.page === "cat") pageCat(r.cat);
    else if (r.page === "post") pagePost(r.slug);
    else if (r.page === "search") pageSearch(r.q);
    else pageHome();
    window.scrollTo({ top: 0, behavior: "instant" in document.documentElement.style ? "auto" : "auto" });
  }

  function setLang(lang) {
    if (lang !== "hi" && lang !== "en") return;
    state.lang = lang;
    try { localStorage.setItem("su_lang", lang); } catch (e) {}
    render();
  }

  /* ---------- events ---------- */
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-lang]");
    if (b) { e.preventDefault(); setLang(b.getAttribute("data-lang")); }
  });
  document.addEventListener("submit", function (e) {
    var f = e.target.closest("[data-search]");
    if (!f) return;
    e.preventDefault();
    var q = (f.querySelector('input[name="q"]').value || "").trim();
    if (!q) return;
    if (route().page === "search") { render(); go("#/search?q=" + encodeURIComponent(q)); }
    else go("#/search?q=" + encodeURIComponent(q));
  });

  /* ---------- boot ---------- */
  function boot() {
    $main = document.getElementById("main");
    $header = document.getElementById("siteHeader");
    $footer = document.getElementById("siteFooter");
    try {
      var saved = localStorage.getItem("su_lang");
      if (saved === "hi" || saved === "en") state.lang = saved;
    } catch (e) {}
    // ?lang=en / ?lang=hi lets a link open in a chosen language (also useful to share).
    try {
      var q = new URLSearchParams(location.search).get("lang");
      if (q === "hi" || q === "en") state.lang = q;
    } catch (e) {}
    render();
    window.addEventListener("hashchange", render);
    fetch("posts.json", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("posts.json " + r.status); return r.json(); })
      .then(function (data) {
        state.posts = (data.posts || []).slice().sort(byDate);
        state.loaded = true;
        render();
      })
      .catch(function (err) {
        $main.innerHTML = '<div class="empty"><h2>Data load error</h2><p>' + esc(err.message) + "</p></div>";
      });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
