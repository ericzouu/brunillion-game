// Checks how the files depend on each other, so the parts stay easy to change on their own.

import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const src = join(root, "src");
const page = readFileSync(join(root, "index.html"), "utf8");

/** What each folder may import from, apart from itself. Everything may use lib, config and environment. */
const ALLOWED = {
  lib: [],
  core: [],
  art: [],
  sound: [],
  scene: ["core", "art"],
  ui: ["core", "art"],
  services: ["core"],
  app: ["core", "scene", "services", "sound", "ui"],
};
const SHARED = ["lib", "config.js", "environment.js"];

const files = readdirSync(src, { recursive: true }).filter((path) => path.endsWith(".js"));
const read = (path) => readFileSync(join(src, path), "utf8");
const importsOf = (path) =>
  [...read(path).matchAll(/^(?:import|export)\s[^;]*?from "(\..+?)";/gm)].map(([, target]) =>
    relative(src, join(src, dirname(path), target)),
  );
const partOf = (path) => path.split("/")[0];

test("folders only depend on the ones they're allowed to", () => {
  for (const path of files) {
    const part = partOf(path);
    if (!ALLOWED[part]) continue; // main.js and the settings
    for (const target of importsOf(path)) {
      const isFine = [part, ...SHARED, ...ALLOWED[part]].includes(partOf(target));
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

test("every file the page loads is there", () => {
  const paths = [...page.matchAll(/(?:src|href)="((?:src|styles|images)\/[^"]+)"/g)];
  assert.ok(paths.length > 0);
  for (const [, path] of paths) assert.ok(existsSync(join(root, path)), `${path} is missing`);
});

test("every element a script looks up is on the page", () => {
  const ids = new Set([...page.matchAll(/\sid="([^"]+)"/g)].map(([, id]) => id));
  for (const path of files) {
    for (const [, id] of read(path).matchAll(/\$\("([^"]+)"\)/g)) {
      assert.ok(ids.has(id), `${path} looks for #${id}`);
    }
  }
});

test("the answer box is called by its prompt, so that screen readers say it", () => {
  assert.match(page, /id="answer-input"\s+aria-labelledby="prompt-text"/);
});

test("the results page can have the focus, so that the keys scroll it", () => {
  assert.match(page, /id="results-page"\s+tabindex="-1"/);
});
