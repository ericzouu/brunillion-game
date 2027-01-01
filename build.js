// Turns every page in this folder into one finished file in dist/, with its styles, scripts and small pictures inside.
// Opening the game then takes a handful of requests instead of a hundred. Vercel runs this before each update.

import { build } from "esbuild";
import { cpSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

/** Files that go on the site as they are. Apart from the pages, nothing else in this folder does. */
const COPIED = [
  "apple-touch-icon.png",
  "favicon.ico",
  "fonts",
  "icon.png",
  "preview.png",
  "robots.txt",
  "sitemap.xml",
];

const COMMENT = /<!--.*?-->\s*/gs;
const STYLESHEET = /<link rel="stylesheet" href="(.+?)" \/>\s*/g;
const SCRIPT = /<script type="module" src="(.+?)"><\/script>\s*/g;
const PICTURE = /<img src="([^"]+\.png)"/g;

/** Puts what a page loads inside it. The script goes last, so the page can show before all of it has arrived. */
async function finish(source) {
  const page = source.replace(COMMENT, ""); // first, so that what's switched off with a comment stays off
  const pathsOf = (pattern) => [...page.matchAll(pattern)].map(([, path]) => path);
  const styles = pathsOf(STYLESHEET).map((path) => `@import "./${path}";`);
  const scripts = pathsOf(SCRIPT).map((path) => `import "./${path}";`);
  const css = await join(styles, "css");
  const js = await join(scripts, "js");

  // these are functions because a plain text with "$&" in it would be changed
  return page
    .replace(STYLESHEET, "")
    .replace(SCRIPT, "")
    .replace(
      PICTURE,
      (_, path) => `<img src="data:image/png;base64,${readFileSync(path, "base64")}"`,
    )
    .replace("</head>", () => `<style>${css}</style></head>`)
    .replace("</body>", () => `<script type="module">${js}</script></body>`);
}

/** Joins files into one and makes it small. It also makes a "</script>" or "</style>" inside them harmless. */
async function join(imports, loader) {
  const { outputFiles } = await build({
    stdin: { contents: imports.join("\n"), loader, resolveDir: "." },
    bundle: true,
    minify: true,
    format: "esm",
    external: ["/fonts/*"],
    write: false,
  });
  return outputFiles[0].text.trim();
}

process.chdir(import.meta.dirname);
rmSync("dist", { recursive: true, force: true });
for (const name of COPIED) cpSync(name, `dist/${name}`, { recursive: true });
for (const name of readdirSync(".").filter((file) => file.endsWith(".html"))) {
  writeFileSync(`dist/${name}`, await finish(readFileSync(name, "utf8")));
}
