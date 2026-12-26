#!/usr/bin/env node
/**
 * Validates posts.json before a commit.
 *   node validate.mjs
 * Exit code 1 with a list of problems when something is wrong.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = dirname(fileURLToPath(import.meta.url));
const CATS = ["jobs", "result", "admit", "admission", "answerkey", "syllabus"];
const data = JSON.parse(readFileSync(join(root, "posts.json"), "utf8"));
const posts = data.posts || [];
const problems = [];
const slugs = new Set();

const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || "") && !Number.isNaN(Date.parse(s));

posts.forEach((p, i) => {
  const at = `posts[${i}] (${p.slug || p.id || "no slug"})`;
  if (!p.id) problems.push(`${at}: missing id`);
  if (!p.slug) problems.push(`${at}: missing slug`);
  else if (!/^[a-z0-9-]+$/.test(p.slug)) problems.push(`${at}: slug must be lowercase letters, digits and -`);
  if (p.slug && slugs.has(p.slug)) problems.push(`${at}: duplicate slug`);
  slugs.add(p.slug);
  if (!CATS.includes(p.category)) problems.push(`${at}: category must be one of ${CATS.join(", ")}`);
  if (!p.org) problems.push(`${at}: missing org`);
  for (const lang of ["hi", "en"]) {
    if (!p.title || !p.title[lang]) problems.push(`${at}: missing title.${lang}`);
    if (!p.summary || !p.summary[lang]) problems.push(`${at}: missing summary.${lang}`);
  }
  if (!isDate(p.posted)) problems.push(`${at}: posted must be YYYY-MM-DD`);
  for (const f of ["notice_date", "last_date"]) {
    if (p[f] && !isDate(p[f])) problems.push(`${at}: ${f} must be YYYY-MM-DD`);
  }
  for (const f of ["dates", "fee", "age", "vacancy"]) {
    if (p[f] && !Array.isArray(p[f])) problems.push(`${at}: ${f} must be an array`);
    (p[f] || []).forEach((row, j) => {
      if (!row.label_hi || !row.label_en || !row.value) problems.push(`${at}: ${f}[${j}] needs label_hi, label_en and value`);
    });
  }
  if (!Array.isArray(p.links) || !p.links.length) problems.push(`${at}: needs at least one link`);
  (p.links || []).forEach((l, j) => {
    if (!l.url || !/^https:\/\//.test(l.url)) problems.push(`${at}: links[${j}] must be an https URL`);
    if (!l.label || !l.label.hi || !l.label.en) problems.push(`${at}: links[${j}] needs label.hi and label.en`);
  });
});

if (problems.length) {
  console.error(`✗ ${problems.length} problem(s) in posts.json`);
  problems.forEach((m) => console.error("  - " + m));
  process.exit(1);
}
console.log(`✓ posts.json OK — ${posts.length} posts, ${new Set(posts.map((p) => p.category)).size} categories used`);
