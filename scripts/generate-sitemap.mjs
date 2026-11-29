import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const ORIGIN = "https://scoracle.com";


// Keep in sync with slugifyName in src/lib/utils/profile-url.ts.
function slugifyName(name) {
  if (!name) return "";
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

const STATIC_PAGES = [
  { path: "/", changefreq: "daily", priority: "1.0" },
  { path: "/leaderboard", changefreq: "daily", priority: "0.9" },
  { path: "/about", changefreq: "monthly", priority: "0.5" },
];

// Use libpq's PG* settings, or pipe the same query output from the database host.
const rows = process.argv.includes("--stdin") ? readFileSync(0, "utf8") : execFileSync("psql",
  ["-XAt", "-v", "ON_ERROR_STOP=1", "-f", join(root, "scripts/sitemap-profiles.sql")],
  { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
const entities = rows.trim().split("\n").map(line => JSON.parse(line));

const urls = STATIC_PAGES.map(
  (p) => ({ loc: `${ORIGIN}${p.path}`, changefreq: p.changefreq, priority: p.priority }),
);

let skipped = 0;
for (const entity of entities) {
  const sport = String(entity.sport ?? "").toLowerCase();
  const type = entity.type === "team" ? "team" : entity.type === "player" ? "player" : null;
  const id = String(entity.entity_id ?? entity.id ?? "");
  if (!sport || !type || !/^\d+$/.test(id)) {
    skipped += 1;
    continue;
  }
  const slug = slugifyName(entity.name);
  const idSegment = slug ? `${id}-${slug}` : id;
  urls.push({
    loc: `${ORIGIN}/profile/${sport}/${type}/${idSegment}`,
    changefreq: "weekly",
    priority: "0.6",
  });
}

const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...urls.map((u) =>
    [
      "  <url>",
      `    <loc>${u.loc}</loc>`,
      `    <changefreq>${u.changefreq}</changefreq>`,
      `    <priority>${u.priority}</priority>`,
      "  </url>",
    ].join("\n"),
  ),
  "</urlset>",
  "",
].join("\n");

writeFileSync(join(root, "public/sitemap.xml"), xml);
console.log(
  `sitemap.xml: ${urls.length} URLs (${STATIC_PAGES.length} static, ${urls.length - STATIC_PAGES.length} profiles, ${skipped} entities skipped)`,
);
