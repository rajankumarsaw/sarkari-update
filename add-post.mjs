#!/usr/bin/env node
/**
 * Prints a ready-to-fill post object for posts.json.
 *   node add-post.mjs --slug ssc-cgl-2026-notice --category jobs --org SSC
 * Paste the output at the top of the "posts" array, fill the words, then run validate.mjs.
 */
const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, cur, i, arr) => {
    if (cur.startsWith("--")) acc.push([cur.slice(2), arr[i + 1] && !arr[i + 1].startsWith("--") ? arr[i + 1] : true]);
    return acc;
  }, [])
);

const slug = args.slug;
const category = args.category || "jobs";
const org = args.org || "SSC";
if (!slug) {
  console.error("Usage: node add-post.mjs --slug <slug> [--category jobs|result|admit|admission|answerkey|syllabus] [--org SSC]");
  process.exit(1);
}
const today = new Date().toISOString().slice(0, 10);

const post = {
  id: slug,
  slug,
  category,
  org,
  title: { hi: "यहाँ हिंदी में शीर्षक लिखें", en: "Write the headline in English here" },
  summary: {
    hi: "दो-तीन छोटे वाक्य: क्या सूचना आई और अभ्यर्थी को क्या करना है।",
    en: "Two or three short sentences: what the notice says and what a candidate should do."
  },
  posted: today,
  notice_date: "",
  last_date: "",
  dates: [{ label_hi: "सूचना तिथि", label_en: "Notice date", value: "" }],
  fee: [],
  age: [],
  vacancy: [],
  links: [{ label: { hi: "आधिकारिक सूचना", en: "Official notice" }, url: "https://", official: true }],
  tags: [org.toLowerCase()]
};
console.log(JSON.stringify(post, null, 2) + ",");
console.log("\n// Paste above the first existing post, fill every empty value, delete fields you have no official answer for, then: node validate.mjs");
