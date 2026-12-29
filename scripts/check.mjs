import { readFile, access } from "node:fs/promises";
import { constants } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");

const requiredFiles = [
  "index.html",
  "styles.css",
  "app.js",
  "favicon.svg",
  "404.html",
  "_headers",
  "site.webmanifest",
];

const games = [
  { id: "whereami", url: "https://learningisfun.net/whereami" },
  { id: "dog", url: "https://learningisfun.net/dog" },
  { id: "cat", url: "https://learningisfun.net/cat" },
  { id: "bird", url: "https://learningisfun.net/bird" },
  { id: "3dspelling", url: "https://learningisfun.net/3dspelling" },
];

const failures = [];

for (const file of requiredFiles) {
  try {
    await access(path.join(dist, file), constants.R_OK);
  } catch {
    failures.push(`Missing built file: ${file}`);
  }
}

try {
  await access(path.join(root, "src/index.js"), constants.R_OK);
} catch {
  failures.push("Missing Worker router: src/index.js");
}

const html = await readFile(path.join(dist, "index.html"), "utf8");
const notFound = await readFile(path.join(dist, "404.html"), "utf8");
const manifest = await readFile(path.join(dist, "site.webmanifest"), "utf8");
const router = await readFile(path.join(root, "src/index.js"), "utf8");

if (!html.includes('lang="zh-HK"')) {
  failures.push('Homepage is missing lang="zh-HK"');
}

if (!html.includes("學習好好玩") && !html.includes("Learning is Fun")) {
  failures.push("Homepage is missing the portal title");
}

if (!html.includes('href="https://learningisfun.net/"')) {
  failures.push("Homepage is missing the public portal URL");
}

if (!manifest.includes("https://learningisfun.net/")) {
  failures.push("Web manifest is missing the public portal URL");
}

if (!notFound.includes('href="https://learningisfun.net/"')) {
  failures.push("404 page is missing the public portal URL");
}

for (const game of games) {
  if (!html.includes(`href="${game.url}"`)) {
    failures.push(`Missing public game URL for ${game.id}: ${game.url}`);
  }
  if (!html.includes(game.id)) {
    failures.push(`Missing English game name: ${game.id}`);
  }
  if (!router.includes(`"${game.id}"`) && !router.includes(`${game.id}:`)) {
    failures.push(`Worker router is missing reserved prefix ${game.id}`);
  }
  if (!router.includes(`https://learningisfun.net/${game.id}`) && !router.includes("https://learningisfun.net/${game.slug}")) {
    failures.push(`Worker placeholder is missing public URL for ${game.id}`);
  }
}

const publicFiles = [html, notFound, manifest];
for (const content of publicFiles) {
  if (content.includes("workers.dev")) {
    failures.push("A public portal file still contains a workers.dev URL");
  }
}

const gameHrefs = [...html.matchAll(/class="game-card[^"]*"\s+href="([^"]+)"/g)].map(
  (match) => match[1],
);
if (gameHrefs.length !== games.length) {
  failures.push(
    `Expected ${games.length} game card links, found ${gameHrefs.length}: ${gameHrefs.join(", ")}`,
  );
}

if (/\b(login|sign in|password)\b/i.test(html) || html.includes('type="password"')) {
  failures.push("Portal should not include a login flow");
}

if (failures.length) {
  console.error("Portal check failed:");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log("Portal check passed: public links use learningisfun.net path URLs.");
