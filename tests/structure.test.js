// Checks how the files depend on each other, so the parts stay easy to change on their own.

import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const src = join(root, "src");

/**
 * What each folder may import from, apart from itself. Everything may use lib, config and environment.
 * Nothing may import from rumble, so the daily game never depends on it.
 */
const ALLOWED = {
  lib: [],
  core: [],
  art: [],
  sound: [],
  scene: ["core", "art"],
  ui: ["core", "art"],
  services: ["core"],
  app: ["core", "scene", "services", "sound", "ui"],
  rumble: ["sound", "services/player.js", "ui/keyboard-fit.js"],
};
const SHARED = ["lib", "config.js", "environment.js"];

const files = readdirSync(src, { recursive: true }).filter((path) => path.endsWith(".js"));
const read = (path) => readFileSync(join(src, path), "utf8");
const importsOf = (path) =>
  [...read(path).matchAll(/^(?:import|export)\s[^;]*?from "(\..+?)";/gm)].map(([, target]) =>
    relative(src, join(src, dirname(path), target)),
  );
const partOf = (path) => path.split("/")[0];

/** A script and everything it needs. */
function withImports(path, found = new Set()) {
  if (found.has(path)) return found;
  found.add(path);
  for (const target of importsOf(path)) withImports(target, found);
  return found;
}

const PAGES = ["index.html", "rumble.html"].map((name) => {
  const html = readFileSync(join(root, name), "utf8");
  const [, entry] = html.match(/<script type="module" src="src\/(.+?)">/);
  return { name, html, scripts: withImports(entry) };
});
const [daily] = PAGES;

test("folders only depend on the ones they're allowed to", () => {
  for (const path of files) {
    const part = partOf(path);
    if (!ALLOWED[part]) continue; // main.js and the settings
    const allowed = [part, ...SHARED, ...ALLOWED[part]];
    for (const target of importsOf(path)) {
      const isFine = allowed.includes(partOf(target)) || allowed.includes(target);
      assert.ok(isFine, `${path} shouldn't import ${target}`);
    }
  }
});

test("no file ends up importing itself", () => {
  const finished = new Set();
  const visit = (path, trail) => {
    assert.ok(!trail.includes(path), [...trail, path].join(" imports "));
    if (finished.has(path)) return;
    for (const target of importsOf(path)) visit(target, [...trail, path]);
    finished.add(path);
  };
  for (const path of files) visit(path, []);
});

test("the daily game doesn't need ratty rumble", () => {
  for (const path of daily.scripts) assert.notEqual(partOf(path), "rumble", path);
});

test("every file a page loads is there", () => {
  for (const { name, html } of PAGES) {
    const paths = [...html.matchAll(/(?:src|href)="((?:src|styles|images)\/[^"]+)"/g)];
    assert.ok(paths.length > 0);
    for (const [, path] of paths) assert.ok(existsSync(join(root, path)), `${name} needs ${path}`);
  }
});

test("every element a script looks up is on its page", () => {
  for (const { name, html, scripts } of PAGES) {
    const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(([, id]) => id));
    for (const path of scripts) {
      for (const [, id] of read(path).matchAll(/\$\("([^"]+)"\)/g)) {
        assert.ok(ids.has(id), `${path} looks for #${id}, which isn't in ${name}`);
      }
    }
  }
});

test("the answer box is called by its prompt, so that screen readers say it", () => {
  assert.match(daily.html, /id="answer-input"\s+aria-labelledby="prompt-text"/);
});

test("the results page can have the focus, so that the keys scroll it", () => {
  assert.match(daily.html, /id="results-page"\s+tabindex="-1"/);
});
