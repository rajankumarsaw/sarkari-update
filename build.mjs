#!/usr/bin/env node
/**
 * Builds the static site into dist/.
 *   node build.mjs
 * Reads posts.json + config.js and writes one HTML file per page (Hindi at /,
 * English under /en/), plus sitemap.xml and robots.txt.
 * Every page has real content in its HTML, so search engines and link previews
 * see the post without running JavaScript.
 */
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const DIST = join(root, "dist");

/* ---------- config ---------- */
const cfgSrc = readFileSync(join(root, "config.js"), "utf8");
const CFG = new Function("window", cfgSrc + "; return window.SITE_CONFIG;")({});
const BASE = (CFG.baseUrl || "https://rajankumarsaw.github.io/sarkari-update").replace(/\/$/, "");
const NAME = { hi: CFG.nameHi, en: CFG.nameEn };
const TAG = { hi: CFG.taglineHi, en: CFG.taglineEn };

const data = JSON.parse(readFileSync(join(root, "posts.json"), "utf8"));
const posts = (data.posts || []).slice().sort((a, b) => String(b.posted).localeCompare(String(a.posted)));

const CATS = [
  { key: "jobs", hi: "लेटेस्ट जॉब्स", en: "Latest Jobs", cls: "jobs" },
  { key: "result", hi: "रिजल्ट", en: "Results", cls: "result" },
  { key: "admit", hi: "एडमिट कार्ड", en: "Admit Card", cls: "admit" },
  { key: "admission", hi: "एडमिशन", en: "Admission", cls: "admission" },
  { key: "answerkey", hi: "आंसर की", en: "Answer Key", cls: "answerkey" },
  { key: "syllabus", hi: "सिलेबस", en: "Syllabus", cls: "syllabus" }
];

const T = {
  hi: {
    home: "होम", latest: "ताज़ा अपडेट", all: "सभी अपडेट", viewAll: "सभी देखें",
    search: "खोजें", searchPlaceholder: "पोस्ट या विभाग खोजें…",
    dates: "महत्वपूर्ण तारीखें", fee: "आवेदन शुल्क", age: "आयु सीमा", vacancy: "वैकेंसी की जानकारी",
    links: "महत्वपूर्ण लिंक", official: "आधिकारिक", noticeDate: "सूचना तिथि", postedOn: "पोस्ट तिथि",
    lastDate: "आवेदन की आखिरी तारीख", noteTitle: "ध्यान दें",
    note: "यहाँ दी गई जानकारी आधिकारिक सूचना से छोटे शब्दों में तैयार की गई है। आवेदन करने या फीस भरने से पहले आधिकारिक वेबसाइट पर सूचना ज़रूर पढ़ें।",
    related: "इसी श्रेणी के अपडेट", newBadge: "नया", total: "कुल अपडेट", categories: "श्रेणियाँ",
    lastUpdated: "आखिरी अपडेट", disclaimer: "यह एक निजी अपडेट वेबसाइट है, किसी सरकारी विभाग से संबद्ध नहीं है। हर पोस्ट में आधिकारिक स्रोत का लिंक दिया गया है।",
    quick: "ज़रूरी लिंक", otherLang: "English", searchTitle: "खोज", empty: "कुछ नहीं मिला। दूसरे शब्द से खोजें।", homeCrumb: "होम"
  },
  en: {
    home: "Home", latest: "Latest updates", all: "All updates", viewAll: "View all",
    search: "Search", searchPlaceholder: "Search a post or department…",
    dates: "Important dates", fee: "Application fee", age: "Age limit", vacancy: "Vacancy details",
    links: "Important links", official: "Official", noticeDate: "Notice date", postedOn: "Posted on",
    lastDate: "Last date to apply", noteTitle: "Note",
    note: "Every post here is a short summary of an official notice. Read the official notice on the department's website before you apply or pay any fee.",
    related: "More in this category", newBadge: "New", total: "Updates", categories: "Categories",
    lastUpdated: "Last updated", disclaimer: "This is an independent updates website, not connected to any government department. Each post links to its official source.",
    quick: "Quick links", otherLang: "हिंदी", searchTitle: "Search", empty: "Nothing found. Try another word.", homeCrumb: "Home"
  }
};
const MONTHS = {
  hi: ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"],
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
};

const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const pick = (o, lang) => (o ? o[lang] || o.hi || o.en || "" : "");
const fmt = (iso, lang) => {
  if (!iso) return "";
  const [y, m, d] = String(iso).slice(0, 10).split("-");
  return `${Number(d)} ${MONTHS[lang][Number(m) - 1]} ${y}`;
};
const catOf = (k) => CATS.find((c) => c.key === k);
let DEPTH = 0;                       // how many folders deep the current page is
const prePath = () => "../".repeat(DEPTH);
const url = (lang, path) => `${BASE}/${lang === "en" ? "en/" : ""}${path}`;
const isNew = (p) => (Date.now() - Date.parse(p.posted + "T00:00:00")) / 86400000 <= 3;

/* ---------- shared chrome ---------- */
function head(lang, { title, desc, canonical, image, type = "website" }) {
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="${esc(NAME[lang])}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(image || BASE + "/og.png")}">
<meta property="og:locale" content="${lang === "hi" ? "hi_IN" : "en_IN"}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${esc(image || BASE + "/og.png")}">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%231d3f8f'/%3E%3Cpath d='M18 44V20h8l6 10 6-10h8v24h-7V32l-5 8h-4l-5-8v12z' fill='%23fff'/%3E%3C/svg%3E">
<link rel="stylesheet" href="${prePath()}styles.css">
</head>`;
}

function header(lang, active) {
  const pre = prePath();
  const nav = CATS.map((c) => {
    const href = `${pre}cat/${c.key}.html`;
    const cur = active === c.key ? ' aria-current="page"' : "";
    return `<li><a href="${href}"${cur}>${esc(c[lang])}</a></li>`;
  }).join("");
  return `<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
  <div class="head-bar">
    <a class="brand" href="${pre}index.html">
      <span class="brand-mark" aria-hidden="true">SU</span>
      <span class="brand-text"><span class="brand-name">${esc(NAME[lang])}</span><span class="brand-sub">${esc(TAG[lang])}</span></span>
    </a>
    <div class="head-tools">
      <form class="search-form" role="search" action="${pre}search.html" method="get">
        <label class="skip" for="qTop">${esc(T[lang].search)}</label>
        <input id="qTop" type="search" name="q" placeholder="${esc(T[lang].searchPlaceholder)}">
      </form>
      <a class="lang-link" href="${lang === "en" ? pre + "index.html" : pre + "en/index.html"}">${esc(T[lang].otherLang)}</a>
    </div>
  </div>
  <nav class="cat-nav" aria-label="${esc(T[lang].categories)}"><ul>
    <li><a href="${pre}index.html"${active === "home" ? ' aria-current="page"' : ""}>${esc(T[lang].home)}</a></li>
    ${nav}
  </ul></nav>
</header>
<main id="main" class="wrap">`;
}

function footer(lang) {
  const pre = prePath();
  const links = CATS.map((c) => `<li><a href="${pre}cat/${c.key}.html">${esc(c[lang])}</a></li>`).join("");
  const who = CFG.ownerName
    ? `<span class="who">${CFG.ownerUrl ? `<a href="${esc(CFG.ownerUrl)}" rel="noopener">${esc(CFG.ownerName)}</a>` : esc(CFG.ownerName)}</span>`
    : "";
  return `</main>
<footer class="site-footer">
  <div class="foot-in">
    <div><h2>${esc(NAME[lang])}</h2><p class="disclaimer">${esc(T[lang].disclaimer)}</p></div>
    <div><h2>${esc(T[lang].quick)}</h2><ul>${links}</ul></div>
    <div><h2>${esc(T[lang].categories)}</h2><ul><li><a href="${pre}index.html">${esc(T[lang].home)}</a></li><li><a href="${pre}search.html">${esc(T[lang].searchTitle)}</a></li></ul></div>
  </div>
  <div class="foot-bottom"><span>&copy; ${new Date().getFullYear()} ${esc(NAME[lang])}</span>${who}</div>
</footer>
</body>
</html>`;
}

const pill = (p, lang) => {
  const c = catOf(p.category);
  return `<span class="pill ${c ? c.cls : "jobs"}">${esc(c ? c[lang] : p.category)}</span>${isNew(p) ? `<span class="pill new">${esc(T[lang].newBadge)}</span>` : ""}`;
};
const postHref = (p, lang, pre = "") => `${pre}post/${p.slug}.html`;
const card = (p, lang, pre = "") => `<a class="card" href="${postHref(p, lang, pre)}">
      <div class="card-top">${pill(p, lang)}</div>
      <h3>${esc(pick(p.title, lang))}</h3>
      <p>${esc(pick(p.summary, lang))}</p>
      <div class="card-meta"><span>${esc(p.org)}</span><span>${fmt(p.posted, lang)}</span></div>
    </a>`;

function kv(rows, lang) {
  if (!rows || !rows.length) return "";
  return `<table class="kv">${rows
    .map((r) => `<tr><th scope="row">${esc(r["label_" + lang] || r.label_hi)}</th><td>${esc(r.value)}</td></tr>`)
    .join("")}</table>`;
}
const block = (title, html) => (html ? `<section class="block"><h2>${esc(title)}</h2>${html}</section>` : "");

/* ---------- pages ---------- */
function homePage(lang) {
  const pre = prePath();
  const strip = posts.slice(0, 8).map((p) =>
    `<li><a href="${postHref(p, lang, pre)}">${esc(pick(p.title, lang))}<time>${fmt(p.posted, lang)}</time></a></li>`).join("");
  const panels = CATS.map((c) => {
    const list = posts.filter((p) => p.category === c.key).slice(0, 5);
    const items = list.map((p) => `<li><a href="${postHref(p, lang, pre)}">${esc(pick(p.title, lang))}<span class="date">${fmt(p.posted, lang)}</span></a></li>`).join("");
    return `<section class="panel"><div class="panel-head"><span class="pill ${c.cls}">${esc(c[lang])}</span>
      <a class="more" href="${pre}cat/${c.key}.html">${esc(T[lang].viewAll)} &rarr;</a></div>
      ${items ? `<ul>${items}</ul>` : ""}</section>`;
  }).join("");
  const title = `${NAME[lang]} — ${TAG[lang]}`;
  return head(lang, { title, desc: TAG[lang], canonical: url(lang, "") }) + header(lang, "home") +
    `<section class="hero"><div class="hero-copy"><h1>${esc(NAME[lang])}</h1><p>${esc(TAG[lang])}</p></div>
      <div class="hero-stats">
        <div><strong>${posts.length}</strong>${esc(T[lang].total)}</div>
        <div><strong>${CATS.length}</strong>${esc(T[lang].categories)}</div>
        <div><strong>${fmt(posts[0].posted, lang)}</strong>${esc(T[lang].lastUpdated)}</div>
      </div></section>
    <section class="strip"><h2>${esc(T[lang].latest)}</h2><ul>${strip}</ul></section>
    <div class="cols three">${panels}</div>
    <div class="sec-head"><h2>${esc(T[lang].all)}</h2></div>
    <div class="card-grid">${posts.slice(0, 6).map((p) => card(p, lang, pre)).join("")}</div>` +
    footer(lang);
}

function catPage(lang, c) {
  const pre = prePath();
  const list = posts.filter((p) => p.category === c.key);
  const title = `${c[lang]} — ${NAME[lang]}`;
  const desc = `${c[lang]}: ${list.length} ${T[lang].total} — ${NAME[lang]}`;
  return head(lang, { title, desc, canonical: url(lang, `cat/${c.key}.html`) }) + header(lang, c.key) +
    `<nav class="crumbs"><a href="${pre}index.html">${esc(T[lang].homeCrumb)}</a> / ${esc(c[lang])}</nav>
     <div class="sec-head"><h2>${esc(c[lang])}</h2></div>
     <div class="card-grid">${list.map((p) => card(p, lang, pre)).join("")}</div>` + footer(lang);
}

function postPage(lang, p) {
  const pre = prePath();
  const c = catOf(p.category);
  const meta = [];
  if (p.notice_date) meta.push(`<span>${esc(T[lang].noticeDate)}: <strong>${fmt(p.notice_date, lang)}</strong></span>`);
  meta.push(`<span>${esc(T[lang].postedOn)}: ${fmt(p.posted, lang)}</span>`);
  if (p.last_date) meta.push(`<span>${esc(T[lang].lastDate)}: <strong>${fmt(p.last_date, lang)}</strong></span>`);
  const links = (p.links || []).map((l) => `<a class="link-btn${l.official ? " official" : ""}" href="${esc(l.url)}" target="_blank" rel="noopener">
      <span>${esc(pick(l.label, lang))}</span><span class="tag">${esc(l.official ? T[lang].official : "")}</span></a>`).join("");
  const related = posts.filter((x) => x.category === p.category && x.slug !== p.slug).slice(0, 3);
  const title = `${pick(p.title, lang)} — ${NAME[lang]}`;
  const canonical = url(lang, `post/${p.slug}.html`);
  return head(lang, { title, desc: pick(p.summary, lang).slice(0, 200), canonical, type: "article" }) + header(lang, p.category) +
    `<nav class="crumbs"><a href="${pre}index.html">${esc(T[lang].homeCrumb)}</a> / <a href="${pre}cat/${p.category}.html">${esc(c ? c[lang] : p.category)}</a></nav>
     <article class="post">
       <div class="card-top">${pill(p, lang)}</div>
       <h1>${esc(pick(p.title, lang))}</h1>
       <div class="post-meta">${meta.join("")}</div>
       <p class="lede">${esc(pick(p.summary, lang))}</p>
       ${block(T[lang].dates, kv(p.dates, lang))}
       ${block(T[lang].fee, kv(p.fee, lang))}
       ${block(T[lang].age, kv(p.age, lang))}
       ${block(T[lang].vacancy, kv(p.vacancy, lang))}
       ${block(T[lang].links, links ? `<div class="links">${links}</div>` : "")}
       <p class="note"><strong>${esc(T[lang].noteTitle)}:</strong> ${esc(T[lang].note)}</p>
     </article>
     ${related.length ? `<div class="related"><div class="sec-head"><h2>${esc(T[lang].related)}</h2></div><div class="card-grid">${related.map((x) => card(x, lang, pre)).join("")}</div></div>` : ""}` +
    footer(lang);
}

function searchData(lang) {
  const items = posts.map((p) => ({
    slug: p.slug,
    cat: p.category,
    org: p.org,
    posted: p.posted,
    title: pick(p.title, lang),
    summary: pick(p.summary, lang),
    all: [pick(p.title, "hi"), pick(p.title, "en"), pick(p.summary, "hi"), pick(p.summary, "en"), p.org, (p.tags || []).join(" ")]
      .join(" ")
      .toLowerCase()
  }));
  const cats = {};
  for (const c of CATS) cats[c.key] = c[lang];
  return JSON.stringify({ lang, posts: items, cats }).replace(/</g, "\\u003c");
}

function searchPage(lang) {
  const pre = prePath();
  const data = searchData(lang);
  const title = T[lang].searchTitle + " — " + NAME[lang];
  return head(lang, { title, desc: T[lang].searchPlaceholder, canonical: url(lang, "search.html") }) +
    header(lang, "search") +
    `<div class="search-page"><div class="sec-head"><h2>${esc(T[lang].searchTitle)}</h2></div>
      <form role="search"><input type="search" name="q" placeholder="${esc(T[lang].searchPlaceholder)}" aria-label="${esc(T[lang].search)}">
      <button type="submit">${esc(T[lang].search)}</button></form>
      <p class="row-sub" id="count"></p><div class="card-grid" id="results"></div>
      <p class="empty-note" id="none" hidden>${esc(T[lang].empty)}</p>
    </div>
    <script>window.SU_SEARCH=${data};</script>
    <script src="${pre}search.js"></script>` +
    footer(lang);
}

/* ---------- write ---------- */
rmSync(DIST, { recursive: true, force: true });
mkdirSync(join(DIST, "post"), { recursive: true });
mkdirSync(join(DIST, "cat"), { recursive: true });
mkdirSync(join(DIST, "en", "post"), { recursive: true });
mkdirSync(join(DIST, "en", "cat"), { recursive: true });

const w = (p, s) => writeFileSync(join(DIST, p), s);
DEPTH = 0; w("index.html", homePage("hi"));
DEPTH = 1; w("en/index.html", homePage("en"));
for (const c of CATS) {
  DEPTH = 1; w(`cat/${c.key}.html`, catPage("hi", c));
  DEPTH = 2; w(`en/cat/${c.key}.html`, catPage("en", c));
}
for (const p of posts) {
  DEPTH = 1; w(`post/${p.slug}.html`, postPage("hi", p));
  DEPTH = 2; w(`en/post/${p.slug}.html`, postPage("en", p));
}
DEPTH = 0; w("search.html", searchPage("hi"));
DEPTH = 1; w("en/search.html", searchPage("en"));
cpSync(join(root, "styles.css"), join(DIST, "styles.css"));
cpSync(join(root, "search.js"), join(DIST, "search.js"));
cpSync(join(root, "posts.json"), join(DIST, "posts.json"));
if (existsSync(join(root, "og.png"))) cpSync(join(root, "og.png"), join(DIST, "og.png"));

const urls = [url("hi", ""), url("en", ""), url("hi", "search.html")]
  .concat(CATS.map((c) => url("hi", `cat/${c.key}.html`)))
  .concat(CATS.map((c) => url("en", `cat/${c.key}.html`)))
  .concat(posts.map((p) => url("hi", `post/${p.slug}.html`)))
  .concat(posts.map((p) => url("en", `post/${p.slug}.html`)));
w("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${esc(u)}</loc></url>`).join("\n")}
</urlset>
`);
w("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${BASE}/sitemap.xml\n`);
w(".nojekyll", "");

console.log(`✓ built ${urls.length} pages + sitemap.xml + robots.txt into dist/`);
