import { copyFile, mkdir, readdir, readFile, writeFile, stat, rename, unlink, utimes } from "node:fs/promises";
import { createReadStream, createWriteStream } from "node:fs";
import { resolve, join, extname } from "node:path";
import { pipeline } from "node:stream/promises";
import { createGzip } from "node:zlib";

const version = "0.29.3";
const files = ["pyodide.js", "pyodide.asm.js", "pyodide.asm.wasm", "pyodide-lock.json", "python_stdlib.zip"];
const args = process.argv.slice(2);
if (args.some(x => x !== "--gzip" && !x.startsWith("--client-dir="))) throw new Error("Usage: node scripts/prepare-static.mjs [--gzip] [--client-dir=PATH]");
const client = resolve(args.find(x => x.startsWith("--client-dir="))?.slice("--client-dir=".length) || "build/client");
const source = resolve("node_modules/pyodide");
if (JSON.parse(await readFile(join(source, "package.json"), "utf8")).version !== version) {
  throw new Error(`Expected the pinned Pyodide ${version}; run npm ci before preparing static files`);
}
if (!(await stat(client)).isDirectory()) throw new Error("Build client directory must exist; run npm run build first");
const destination = join(client, "runtime", "pyodide", version);
await mkdir(destination, { recursive: true });
for (const name of files) {
  const src = join(source, name);
  const dst = join(destination, name);
  const info = await stat(src);
  if (!info.isFile() || !info.size) throw new Error(`Missing Pyodide file: ${name}`);
  await copyFile(src, dst);
  if ((await stat(dst)).size !== info.size) throw new Error(`Incomplete copy: ${name}`);
}
console.log(`Prepared ${files.length} pinned Pyodide files in ${destination}`);

// The public sitemap is generated from actual prerendered files, never from
// guessed URLs. Private review builds can use their own noindex policy.
const seoOrigin = new URL(process.env.SADSOL_PUBLIC_ORIGIN ?? "https://ml.sadsol.ru");
if (seoOrigin.protocol !== "https:" || seoOrigin.pathname !== "/" || seoOrigin.username || seoOrigin.password || seoOrigin.search || seoOrigin.hash) throw new Error("Expected a public HTTPS origin");
const publicPaths = new Set();
async function publicPages(directory, path) {
  for (const entry of await readdir(directory, {withFileTypes:true})) {
    if (entry.isDirectory()) await publicPages(join(directory,entry.name),path+"/"+entry.name);
    else if (entry.name==="index.html") publicPaths.add(path);
  }
}
for (const lang of ["ru","en"]) {
  for (const section of ["home","courses","projects"]) {
    const directory=join(client,lang,section);
    if ((await stat(directory).catch(()=>null))?.isDirectory()) await publicPages(directory,`/${lang}/${section}`);
  }
}
if (publicPaths.size===0) throw Error("No public prerendered pages in sitemap");
const escapeXml = value => value.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll('"',"&quot;");
const locations = [...publicPaths].sort().map(path => {
  const links=["ru","en"].map(lang=>`/${lang}${path.slice(3)}`).filter(alt=>publicPaths.has(alt));
  return `  <url><loc>${escapeXml(seoOrigin.origin+path)}</loc>${links.map(alt=>`<xhtml:link rel="alternate" hreflang="${alt.slice(1,3)}" href="${escapeXml(seoOrigin.origin+alt)}"/>`).join("")}</url>`;
});
await writeFile(join(client,"sitemap.xml"),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${locations.join("\n")}\n</urlset>\n`);
await writeFile(join(client,"robots.txt"),["User-agent: *","Allow: /","Disallow: /api/",...["ru","en"].flatMap(lang=>["account","profile","settings","onboarding"].map(route=>`Disallow: /${lang}/${route}`)),`Sitemap: ${seoOrigin.origin}/sitemap.xml`,""].join("\n"));
console.log(`Prepared robots.txt and sitemap.xml for ${publicPaths.size} public pages.`);

if (args.includes("--gzip")) {
  const types = new Set([".html", ".data", ".css", ".js", ".mjs", ".json", ".svg", ".csv", ".webmanifest", ".txt", ".xml", ".wasm"]);
  let count = 0, savings = 0;
  async function visit(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) await visit(path);
      else if (entry.isFile() && types.has(extname(entry.name))) {
        const info = await stat(path);
        if (info.size < 1024) {
          await unlink(path + ".gz").catch(error => { if (error.code !== "ENOENT") throw error; });
          continue;
        }
        const temp = path + `.gz.tmp-${process.pid}`;
        try {
          await pipeline(createReadStream(path), createGzip({ level: 6 }), createWriteStream(temp, { flags: "wx" }));
          const compressed = (await stat(temp)).size;
          if (compressed < info.size) {
            await rename(temp, path + ".gz");
            await utimes(path + ".gz", info.atime, info.mtime);
            count++; savings += info.size - compressed;
          } else {
            await unlink(path + ".gz").catch(error => { if (error.code !== "ENOENT") throw error; });
          }
        } finally {
          await unlink(temp).catch(error => { if (error.code !== "ENOENT") throw error; });
        }
      }
    }
  }
  await visit(client);
  console.log(`Precompressed ${count} files; saved ${(savings / 1024 / 1024).toFixed(1)} MiB over uncompressed transfers`);
}
