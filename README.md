# Sarkari Update

A small, fast website for government job, result, admit card, admission, answer key and syllabus updates. Every post is a short summary written in our own words, with a link to the official notice.

- Hindi and English, with a toggle in the header (Hindi is the default).
- Home page: the newest updates on top, then one block per category.
- Search and category filter.
- Mobile-first. No framework, no build step, no tracking.

## Run it locally

```bash
node validate.mjs      # check posts.json
node build.mjs         # write dist/
python3 -m http.server 8080 -d dist
# open http://localhost:8080
```

`build.mjs` writes plain HTML for every page: Hindi at `/`, English under `/en/`, one file per post (`/post/<slug>.html`), one per category, plus `sitemap.xml` and `robots.txt`. Nothing renders only in JavaScript, so search engines and WhatsApp/link previews see the post.

## Files

```
config.js        site name, tagline, owner line — the only place to rename the site
app.js           router, rendering, Hindi/English strings
styles.css       design
posts.json       all posts
build.mjs        turns posts.json into static pages in dist/
search.js        search page filter (the only JavaScript the site needs)
og.png           image used by link previews
.github/workflows/deploy.yml   builds and publishes dist/ to GitHub Pages
UPDATE-GUIDE.md  how a new post is added each day
validate.mjs     JSON check before committing
add-post.mjs     prints a new post template
```

## Add a post

1. Read the official notice.
2. Add one object to the top of `posts` in `posts.json` (or run `node add-post.mjs` for a template).
3. `node validate.mjs`
4. Commit. The GitHub Action builds and publishes the site automatically.

The full checklist, including which official sites to watch, is in `UPDATE-GUIDE.md`.

## Rename the site

Edit `nameHi`, `nameEn` and the two taglines in `assets/config.js`. Nothing else uses the name.

## Notes

- The site is independent and says so in the footer. Posts always link the official source.
- Links are `https://` official pages only (`gov.in`, `nic.in` and the boards' own domains).
