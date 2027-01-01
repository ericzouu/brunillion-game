// Builds the site, and checks that the finished pages have everything they need.

import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

import "../build.js"; // this builds it

const pagesIn = (folder) => readdirSync(folder).filter((name) => name.endsWith(".html"));
const pages = pagesIn("dist").map((name) => readFileSync(`dist/${name}`, "utf8"));
const { rewrites } = JSON.parse(readFileSync("vercel.json", "utf8"));

test("every page is built", () => {
  assert.ok(pages.length > 0);
  assert.deepEqual(pagesIn("dist"), pagesIn("."));
});

test("a finished page only asks for files that are on the site", () => {
  for (const page of pages) {
    const addresses = [...page.matchAll(/(?: src=| href=|url\()"?([^")\s>]+)/g)];
    for (const [, address] of addresses) {
      // vercel.json sends some of them to another page, or to another server
      const rewrite = rewrites.find(({ source }) => source === address);
      const target = rewrite?.destination ?? address;
      const isElsewhere = /^(https:|data:|#)/.test(target);
      assert.ok(isElsewhere || existsSync(`dist/${target}`), `${address} is missing`);
    }
  }
});

test("labels and descriptions only point at elements that are on the page", () => {
  for (const page of pages) {
    const ids = new Set([...page.matchAll(/\sid="([^"]+)"/g)].map(([, id]) => id));
    const links = page.matchAll(/\s(for|aria-labelledby|aria-describedby)="([^"]+)"/g);
    for (const [, attribute, list] of links) {
      for (const id of list.split(" ")) assert.ok(ids.has(id), `${attribute} looks for #${id}`);
    }
  }
});

test("comments stay out of a finished page", () => {
  for (const page of pages) assert.ok(!page.includes("<!--"));
});
