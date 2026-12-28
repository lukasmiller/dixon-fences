// Compare actual generated HTML pages, then notify IndexNow only after the
// production deployment serves the exact expected Git commit and public key.
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { setTimeout: delay } = require("node:timers/promises");
const site = require("../src/_data/site.json");
const { key } = require("../src/_data/indexnow.json");
const hash = data => crypto.createHash("sha256").update(data).digest("hex");
function sitemapPages(dir, origin) {
  const xml = fs.readFileSync(path.join(dir,"sitemap.xml"),"utf8");
  const pages = new Map();
  for (const [,raw] of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const url = new URL(raw.replace(/&amp;/g,"&"));
    if (url.origin !== origin || url.search || url.hash || !url.pathname.endsWith("/")) throw Error("Unexpected sitemap URL: "+url);
    const filename = path.join(dir, url.pathname, "index.html");
    pages.set(url.href, hash(fs.readFileSync(filename)));
  }
  if(!pages.size) throw Error("Empty sitemap");
  return pages;
}
function changedUrls(current, previous) {
  return [...new Set([...current.keys(),...previous.keys()])].filter(url => current.get(url)!==previous.get(url));
}
async function getText(url) {
  const res = await fetch(url,{redirect:"error",cache:"no-store",signal:AbortSignal.timeout(15000)});
  if (!res.ok) throw Error("HTTP "+res.status+" from "+url);
  return (await res.text()).trim();
}
async function main() {
  const origin=new URL(site.url).origin;
  if(origin!=="https://dixonsqualityfences.com") throw Error("Refusing to submit a non-production host");
  const [currentDir,previousDir,revision]=process.argv.slice(2);
  const current=sitemapPages(currentDir,origin);
  const previous=previousDir==="-"?new Map():sitemapPages(previousDir,origin);
  const urls=changedUrls(current,previous);
  console.log("Changed IndexNow URLs:",urls);
  if(process.env.INDEXNOW_DRY_RUN==="1" || !urls.length) return;
  if(!/^[a-f0-9]{40}$/.test(revision||"")) throw Error("Expected production commit SHA");
  const marker=new URL("/deployment-revision.txt",origin);
  marker.searchParams.set("revision",revision);
  let ready=false;
  for(let attempt=0;attempt<30;attempt++) {
    try {
      if(await getText(marker)===revision) {ready=true;break;}
    } catch(e) {console.log("Waiting for production:",e.message);}
    await delay(20000);
  }
  if(!ready) throw Error("Production commit was not confirmed; no URLs were submitted.");
  const keyLocation=origin+"/"+key+".txt";
  if(await getText(keyLocation)!==key) throw Error("Production verification key mismatch");
  const actualSitemap=await getText(origin+"/sitemap.xml");
  const actualUrls=new Set([...actualSitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1].replace(/&amp;/g,"&")));
  if(actualUrls.size!==current.size||[...current.keys()].some(url=>!actualUrls.has(url))) throw Error("Production sitemap differs from build");
  for(let i=0;i<urls.length;i+=10000) {
    const res=await fetch("https://api.indexnow.org/indexnow",{
      method:"POST",headers:{"Content-Type":"application/json; charset=utf-8"},
      body:JSON.stringify({host:new URL(origin).hostname,key,keyLocation,urlList:urls.slice(i,i+10000)}),
      redirect:"error",signal:AbortSignal.timeout(30000)
    });
    if(![200,202].includes(res.status)) throw Error("IndexNow HTTP "+res.status);
    console.log("IndexNow accepted submission:",res.status);
  }
}
if(require.main===module) main().catch(e=>{console.error(e);process.exitCode=1;});
module.exports={sitemapPages,changedUrls};
