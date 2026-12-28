/* Verify static build outputs without any additional dependencies. */
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const root = path.resolve(process.argv[2] || "_site");
const site = require("../src/_data/site.json");
const projects = fs.readdirSync(path.join(__dirname,"../src/content/projects")).filter(file => file.endsWith(".json")).map(file => ({slug:file.slice(0,-5),...JSON.parse(fs.readFileSync(path.join(__dirname,"../src/content/projects",file),"utf8"))})).filter(project => project.published !== false);
const services = require("../src/_data/services.json");
const navigation = require("../src/_data/navigation.json");
const paths = [
  ...navigation.map(item => item.url),
  "/service-areas/",
  ...projects.map(item => "/projects/" + item.slug + "/"),
  ...services.map(item => "/services/" + item.slug + "/"),
  "/404.html"
];
const failures = [];
const check = (condition, msg) => { if (!condition) failures.push(msg); };
function localFile(url) {
  const pathname = decodeURI(url.split(/[?#]/)[0]);
  const requested = path.join(root, pathname);
  return pathname.endsWith("/") ? path.join(requested, "index.html") : requested;
}
function verifyLocal(url, context) {
  if (url.startsWith("/") && !url.startsWith("//")) {
    check(fs.existsSync(localFile(url)), context + ": missing target " + url);
  }
}
function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry =>
    entry.isDirectory() ? walk(path.join(dir, entry.name)) : [path.join(dir, entry.name)]);
}
check(fs.existsSync(root), "Build directory not found. Run npm run build first.");
if (!fs.existsSync(root)) { console.error(failures.join("\n")); process.exit(1); }
const htmlFiles = walk(root).filter(file => file.endsWith(".html") && !file.startsWith(path.join(root,"admin")+path.sep));
check(htmlFiles.length === paths.length, "Unexpected HTML page count; clean and rebuild.");
for (const url of paths) {
  const file = localFile(url);
  check(fs.existsSync(file), "Missing page " + url);
  if (!fs.existsSync(file)) continue;
  const html = fs.readFileSync(file, "utf8");
  check((html.match(/<h1(?:\s|>)/g) || []).length === 1, url + ": expected one H1");
  check(/<title>[^<]+<\/title>/.test(html), url + ": missing title");
  check(/<meta name="description" content="[^"]+"/.test(html), url + ": missing description");
  for (const match of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) verifyLocal(match[1], url);
  for (const match of html.matchAll(/\bsrcset="([^"]+)"/g)) {
    for (const candidate of match[1].split(",")) verifyLocal(candidate.trim().split(/\s+/)[0], url);
  }
  check(!/\{\{|\{%/.test(html), url + ": unexpected unrendered template");
  if (site.url && url !== "/404.html") {
    check(html.includes('rel="canonical" href="'+new URL(url,site.url).href+'"'), url + ": incorrect canonical");
    check(!/&amp;amp;/.test(html),url+": double-escaped HTML");
    const schema=html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    check(!!schema,url+": missing JSON-LD");
    if(schema) { try {
      const graph=JSON.parse(schema[1])["@graph"];
      check(Array.isArray(graph)&&graph.length>0,url+": empty schema graph");
    } catch {check(false,url+": invalid JSON-LD");} }
  }
}
for (const project of projects) {
  check(project.photos.length > 0, project.slug + ": missing gallery photos");
  const html = fs.readFileSync(localFile("/projects/"+project.slug+"/"),"utf8");
  check(html.includes("/assets/img/optimized/"),project.slug+": optimized photos missing");
}
for (const file of ["admin/index.html","admin/config.yml","admin/cms/sveltia-cms.js"]) check(fs.existsSync(path.join(root,file)), "Missing " + file);
for (const file of ["robots.txt", "_redirects", "_headers"]) check(fs.existsSync(path.join(root,file)), "Missing " + file);
const robots = fs.readFileSync(path.join(root, "robots.txt"), "utf8");
if (site.url) {
  check(fs.existsSync(path.join(root, "sitemap.xml")), "Missing sitemap");
  check(robots.includes(new URL("/sitemap.xml", site.url).href), "Sitemap missing from robots.txt");
  const sitemap=fs.readFileSync(path.join(root,"sitemap.xml"),"utf8");
  const locations=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
  check(locations.length===paths.length-1 && new Set(locations).size===locations.length,"Sitemap page count or duplicate mismatch");
  for(const url of paths.filter(p=>p!=="/404.html")) check(locations.includes(new URL(url,site.url).href),"Sitemap missing "+url);
} else {
  check(!fs.existsSync(path.join(root, "sitemap.xml")), "Unexpected sitemap without canonical URL; clean and rebuild.");
}
if (failures.length) { failures.forEach(item => console.error(item)); process.exitCode = 1; }
else console.log(`Verified ${paths.length} HTML pages, internal asset/link paths, project photo data, and crawler/deployment files.`);
