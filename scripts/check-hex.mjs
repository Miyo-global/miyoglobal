#!/usr/bin/env node
// CI guard (redesign spec section 5): colour literals live only in src/styles/tokens.css and src/lib/brand.ts.
// Studio (src/app/studio) is the admin app with its own styles and is out of scope for the marketing design system.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const ALLOW = new Set(["src/styles/tokens.css", "src/lib/brand.ts"]);
const SKIP_DIRS = ["src/app/studio"];
const EXT = /\.(css|tsx?|mjs|jsx?)$/;
// A hex colour: # then 3, 4, 6 or 8 hex digits, not part of a longer word (skips URL fragments like #hire and ids).
const HEX = /(?<![\w&/])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b/g;

const hits = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const abs = join(dir, name);
    const rel = relative(ROOT, abs).replaceAll("\\", "/");
    if (statSync(abs).isDirectory()) {
      if (!SKIP_DIRS.includes(rel)) walk(abs);
    } else if (EXT.test(name) && !ALLOW.has(rel) && !name.endsWith(".test.ts")) {
      readFileSync(abs, "utf8").split("\n").forEach((line, i) => {
        for (const m of line.matchAll(HEX)) hits.push(`${rel}:${i + 1}: ${m[0]}`);
      });
    }
  }
})(join(ROOT, "src"));

if (hits.length) {
  console.error(`Stray hex colours (use a token from src/styles/tokens.css):\n${hits.join("\n")}`);
  process.exit(1);
}
console.log("check-hex: no stray hex colours outside tokens.css and brand.ts");
