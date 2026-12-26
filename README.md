# Sarkari Update

A small, fast website for government job, result, admit card, admission, answer key and syllabus updates. Every post is a short summary written in our own words, with a link to the official notice.

- Hindi and English, with a toggle in the header (Hindi is the default).
- Home page: the newest updates on top, then one block per category.
- Search and category filter.
- Mobile-first. No framework, no build step, no tracking.

## Run it locally

```bash
cd sarkari-update
python3 -m http.server 8080
# open http://localhost:8080
```

Any static file server works. The site only needs `index.html`, `app.js`, `config.js`, `styles.css` and `posts.json`.

## Files

```
index.html       page shell
config.js        site name, tagline, owner line — the only place to rename the site
app.js           router, rendering, Hindi/English strings
styles.css       design
posts.json       all posts
UPDATE-GUIDE.md  how a new post is added each day
validate.mjs     JSON check before committing
add-post.mjs     prints a new post template
```

## Add a post

1. Read the official notice.
2. Add one object to the top of `posts` in `posts.json` (or run `node add-post.mjs` for a template).
3. `node validate.mjs`
4. Commit. Vercel deploys `main` automatically.

The full checklist, including which official sites to watch, is in `UPDATE-GUIDE.md`.

## Rename the site

Edit `nameHi`, `nameEn` and the two taglines in `assets/config.js`. Nothing else uses the name.

## Notes

- The site is independent and says so in the footer. Posts always link the official source.
- Links are `https://` official pages only (`gov.in`, `nic.in` and the boards' own domains).
