#!/usr/bin/env node
// Checks a running server: every indexable route has a 50-60 char title, a 140-158 char description,
// a canonical, exactly one h1, an OG image, and no title or description is shared between routes.
// Usage: node scripts/check-meta.mjs http://localhost:3111 [/extra/route ...]
import { readFileSync } from "node:fs";

const base = process.argv[2] ?? "http://localhost:3111";
const pages = [...readFileSync(new URL("../src/lib/pages.ts", import.meta.url), "utf8").matchAll(/path: "([^"]+)"/g)].map((m) => m[1]);
const routes = [...new Set([...pages, ...process.argv.slice(3)])];
const decode = (s) => s.replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const pick = (html, re) => decode(html.match(re)?.[1] ?? "");

const problems = [];
const seen = { title: new Map(), description: new Map() };
for (const r of routes) {
  const res = await fetch(base + r, { redirect: "manual" });
  if (res.status !== 200) { problems.push(`${r}: HTTP ${res.status}`); continue; }
  const html = await res.text();
  const title = pick(html, /<title>([^<]*)<\/title>/);
  const description = pick(html, /<meta name="description" content="([^"]*)"/);
  const canonical = pick(html, /<link rel="canonical" href="([^"]*)"/);
  const og = pick(html, /<meta property="og:image" content="([^"]*)"/);
  const h1 = (html.match(/<h1[\s>]/g) ?? []).length;
  const legal = false;
  if (!legal && (title.length < 50 || title.length > 60)) problems.push(`${r}: title ${title.length} chars "${title}"`);
  if (!legal && (description.length < 140 || description.length > 158)) problems.push(`${r}: description ${description.length} chars`);
  if (!canonical) problems.push(`${r}: no canonical`);
  if (!og) problems.push(`${r}: no og:image`);
  if (h1 !== 1) problems.push(`${r}: ${h1} h1 elements`);
  for (const [k, v] of [["title", title], ["description", description]]) {
    if (seen[k].has(v)) problems.push(`${r}: duplicate ${k} with ${seen[k].get(v)}`);
    else seen[k].set(v, r);
  }
}
console.log(`check-meta: ${routes.length} routes, ${problems.length} problems`);
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
