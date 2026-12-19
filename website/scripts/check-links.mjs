// Fails the website build on a broken internal link: every href and src in the built pages that
// points into the site must name a page or file in dist (base path included) the way GitHub Pages
// serves it, and a #fragment must name an id on that page. Pages in another language (dist/vi/...)
// must link to pages in their own language, so a reader is not sent back to English; links to
// files, the demo apps, the language switch and the hreflang alternates are the exceptions.
//
// GitHub Pages, as this check models it: /x is served from x (a file) or x.html; /x/ only from
// x/index.html (a 404 otherwise); /x with only x/index.html is a 301 to /x/, which a link, the
// canonical or an alternate must not need. Every page must load at both /x and /x/ (the build copies
// x.html to x/index.html), the section landings and the homes included.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";

const dist = new URL("../dist/", import.meta.url);
// The canonical and hreflang URLs are absolute, on the site's origin (as in astro.config.mjs).
const origin = new URL(process.env.SITE_URL || "https://vie-stack.github.io").origin;
const base = ((process.env.BASE_PATH ?? "/tv-ui") || "/").replace(/\/$/, "");
// The languages besides English (default, unprefixed); keep in step with src/i18n/index.ts.
const LOCALES = ["vi"];
// The pages a reader may type with or without the slash, in every language.
const LANDINGS = ["", "/docs", "/base", "/components"];
// The org's homepage and apps gallery on the same origin, outside the base path: they are built in
// the vie-stack/vie-stack.github.io repository, so this build cannot check them (the footer and the
// apps gallery link them).
const ORG_PAGES = new Set(["/", ...LOCALES.map((l) => `/${l}/`), "/apps", ...LOCALES.map((l) => `/${l}/apps`)]);
const pages = readdirSync(dist, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".html"));

const isFile = (p) => p !== "" && existsSync(new URL(p, dist)) && statSync(new URL(p, dist)).isFile();

/** How GitHub Pages answers a site path (base path removed): the file it serves, or why not. */
const serve = (sitePath) => {
  const p = sitePath.replace(/^\//, "");
  if (sitePath === "/" || sitePath.endsWith("/")) {
    return isFile(`${p}index.html`) ? { file: `${p}index.html` } : { error: "404 with the trailing slash" };
  }
  const file = [p, `${p}.html`].find(isFile);
  if (file) return { file };
  if (isFile(`${p}/index.html`)) return { file: `${p}/index.html`, error: `a redirect to ${base}${sitePath}/` };
  return { error: "404" };
};

const ids = new Map();
const idsOf = (file) => {
  if (!ids.has(file)) {
    const html = readFileSync(new URL(file.replace(/^\//, ""), dist), "utf8");
    ids.set(file, new Set([...html.matchAll(/\sid="([^"]*)"/g)].map((m) => m[1])));
  }
  return ids.get(file);
};

const localeOf = (sitePath) => LOCALES.find((l) => sitePath === `/${l}` || sitePath.startsWith(`/${l}/`));

const broken = [];
for (const page of pages) {
  const html = readFileSync(new URL(page, dist), "utf8");
  const pageLocale = localeOf(`/${page}`);
  // A tag's attributes, to tell the alternates and the language links from ordinary links.
  for (const [tag, attr, href] of html.matchAll(/<[^>]*\s(href|src)="([^"]*)"[^>]*>/g).map((m) => [m[0], m[1], m[2]])) {
    const url = href.startsWith(`${origin}/`) ? href.slice(origin.length) : href;
    if (url.startsWith("//") || /^[a-z]+:/i.test(url)) continue;
    if (url.startsWith("#")) {
      const id = decodeURIComponent(url.slice(1));
      if (id && !idsOf(`/${page}`).has(id)) broken.push(`${page}: ${href} (no such id on the page)`);
      continue;
    }
    if (!url.startsWith("/")) continue;
    const [pathPart, fragment] = url.split("#");
    const path = decodeURI(pathPart.split("?")[0]);
    if (base && ORG_PAGES.has(path)) continue;
    if (!path.startsWith(`${base}/`) && path !== base) {
      broken.push(`${page}: ${href} (outside the base path ${base})`);
      continue;
    }
    const sitePath = path.slice(base.length) || "/";
    // The base path without its slash is a directory: GitHub Pages redirects it to base/.
    const { file, error } = base && path === base ? { error: `a redirect to ${base}/` } : serve(sitePath);
    if (error) {
      broken.push(`${page}: ${href} (${error})`);
      continue;
    }
    if (fragment && !idsOf(`/${file}`).has(decodeURIComponent(fragment))) {
      broken.push(`${page}: ${href} (no id "${fragment}" on ${file})`);
    }
    const isPage = file.endsWith(".html") && attr === "href" && !/\shreflang=/.test(tag) && !/rel="(canonical|icon)"/.test(tag);
    // A demo app (/apps/<name>/preview/) is one page for every language.
    const isApp = /^\/apps\/[^/]+\/preview\//.test(sitePath);
    if (pageLocale && isPage && !isApp && localeOf(sitePath) !== pageLocale && !page.endsWith("404.html")) {
      broken.push(`${page}: ${href} (leaves the /${pageLocale}/ pages)`);
    }
  }
}

// Both URLs of every page, and of the homes and section landings in every language, must load.
const required = [
  ...pages.filter((f) => !/(^|\/)(index|404)\.html$/.test(f)).map((f) => `/${f.replace(/\.html$/, "")}`),
  ...["", ...LOCALES.map((l) => `/${l}`)].flatMap((l) => LANDINGS.map((s) => `${l}${s}`)),
];
for (const path of new Set(required)) {
  for (const sitePath of path ? [path, `${path}/`] : ["/"]) {
    const { file } = serve(sitePath);
    if (!file) broken.push(`${base}${sitePath} does not load (${serve(sitePath).error})`);
  }
}

if (broken.length > 0) {
  console.error(`Broken internal links:\n  ${[...new Set(broken)].join("\n  ")}`);
  process.exit(1);
}
console.log(
  `Internal links: ${pages.length} pages checked, ${LOCALES.map((l) => `/${l}/`).join(", ")} included; every page loads with and without a trailing slash.`,
);
