# Daily update guide

Every post on this site lives in one file: `posts.json`. A build step turns that file into plain HTML pages, so you never edit page files by hand.

## The daily loop

1. **Find what is new** on the official sources only:

   | Source | Page |
   | --- | --- |
   | SSC | https://ssc.gov.in/ (Notice Board) |
   | UPSC | https://upsc.gov.in/whats-new and https://upsc.gov.in/recruitment/recruitment-advertisement |
   | BPSC | https://bpsc.bihar.gov.in/ |
   | RRB | https://www.rrbcdg.gov.in/ (and the other RRB sites) |
   | CSBC (Bihar Police) | https://csbc.bih.nic.in/ |
   | Employment News (official government weekly) | https://www.employmentnews.gov.in/ (Job Highlights lists posts, counts and last dates) |
   | BEU | https://beu-bih.ac.in/notification |

   India Post's own recruitment page (`indiapost.gov.in/Recruitments`) returns 404, so India Post vacancies are picked up from Employment News instead.

2. **Read the notice itself** (the PDF). Never copy another jobs site's text, and never write a date, fee or vacancy number that is not in the official notice.

3. **Write the post in your own words**, short. Hindi and English both, because the site has a language toggle. If a detail is not in the official notice, leave that field out instead of guessing.

4. **Add the post** at the top of the `posts` array in `posts.json`. Use `add-post.mjs` if you prefer a template:

   ```bash
   node add-post.mjs --slug ssc-cgl-2026-notice --category jobs --org SSC
   ```

   It prints a ready-to-fill object. Paste it into the array.

5. **Check the JSON** before committing:

   ```bash
   node validate.mjs
   ```

   It fails on a duplicate slug, a missing Hindi or English title, an unknown category, a bad date, or a link that is not `https://`.

6. **Build the pages.** The site ships as real HTML files, so a build step turns `posts.json` into pages:

   ```bash
   node build.mjs
   ```

   It writes `dist/`: the Hindi site at `/`, English under `/en/`, one page per post (`/post/<slug>.html`), one page per category, `sitemap.xml` and `robots.txt`. Each page carries its own title, meta description and Open Graph tags.

7. **Commit and deploy.** Commit `posts.json` (and any page files you built). A GitHub Action (`.github/workflows/deploy.yml`) runs the validator and the build, then publishes `dist/` to GitHub Pages, so the commit goes live in about a minute. You can also push the built `dist/` yourself if the Action is unavailable.

8. **Verify live**: open the home page and `/post/<slug>.html`, and check the post shows in its category. Confirm the HTML itself contains the post (a plain `curl` of the URL must show the title), not only after JavaScript runs.

## Post fields

| Field | Required | Notes |
| --- | --- | --- |
| `id` | yes | Same as `slug` by convention. Unique. |
| `slug` | yes | Lowercase letters, digits and `-`. Becomes `/post/<slug>.html` (and `/en/post/<slug>.html`). |
| `category` | yes | `jobs`, `result`, `admit`, `admission`, `answerkey` or `syllabus`. |
| `org` | yes | `SSC`, `UPSC`, `BPSC`, `RRB`, `CSBC`, `India Post`, `BEU` … |
| `title.hi`, `title.en` | yes | The post headline in both languages. |
| `summary.hi`, `summary.en` | yes | 2–3 short sentences: what happened and what a candidate should do. |
| `posted` | yes | Date the post was added, `YYYY-MM-DD`. New posts show a "New" badge for 3 days. |
| `notice_date` | no | Date printed on the official notice. |
| `last_date` | no | Last date to apply, if the notice gives one. |
| `dates`, `fee`, `age`, `vacancy` | no | Arrays of `{ "label_hi", "label_en", "value" }`. Rows render as a table; an empty array hides the section. |
| `links` | yes | At least one. `{ "label": {"hi","en"}, "url", "official": true }`. |
| `tags` | no | Extra search words. |

## Rules that keep the site safe

- Official links only (`*.gov.in`, `*.nic.in`, `ssc.gov.in`, `upsc.gov.in`, `beu-bih.ac.in`, …). No shortened links, no aggregator pages as the source.
- One post per notice. Do not rewrite an old post to look new; add a new one and leave the old one as history.
- If a notice is corrected or withdrawn, add a new post that says so and link the correction.
- The footer says the site is independent. Keep that line.
