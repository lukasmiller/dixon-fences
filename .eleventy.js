const { prepare, reset } = require("./lib/content.cjs");
const fs = require("node:fs");
const path = require("node:path");
module.exports = function (eleventyConfig) {
  eleventyConfig.setNunjucksEnvironmentOptions({autoescape:true});
  // Project originals are CMS assets, not public web assets. Publish resized copies only.
  eleventyConfig.addPassthroughCopy({"src/assets/css":"assets/css","src/assets/js":"assets/js"});
  for (const file of fs.readdirSync("src/assets/img",{withFileTypes:true})) {
    if(file.isFile()) eleventyConfig.addPassthroughCopy({["src/assets/img/"+file.name]:"assets/img/"+file.name});
  }
  eleventyConfig.addPassthroughCopy({"src/admin":"admin",".cache/media":"assets/img/optimized",".cache/cms":"admin/cms","src/_redirects":"_redirects","src/_headers":"_headers"});
  for (const font of ["dm-sans", "manrope"]) {
    const dir="node_modules/@fontsource-variable/"+font;
    eleventyConfig.addPassthroughCopy({[dir+"/files/"+font+"-latin-wght-normal.woff2"]:"assets/fonts/"+font+"-latin-wght-normal.woff2"});
    eleventyConfig.addPassthroughCopy({[dir+"/LICENSE"]:"assets/fonts/"+font+"-LICENSE.txt"});
  }
  // Copy the pinned CMS release (including its lazy-loaded chunks) from npm.
  eleventyConfig.on("eleventy.before", async () => {
    reset();
    fs.mkdirSync(".cache/cms",{recursive:true});
    const dist=path.join("node_modules","@sveltia","cms","dist");
    fs.cpSync(dist,".cache/cms",{recursive:true,filter:p=>!p.endsWith(".map")});
    fs.copyFileSync("node_modules/@sveltia/cms/LICENSE.txt",".cache/cms/LICENSE.txt");
    await prepare();
  });
  eleventyConfig.addGlobalData("view", async () => prepare());
  eleventyConfig.addWatchTarget("./src/content/projects/");
  eleventyConfig.addWatchTarget("./src/assets/img/projects/");
  eleventyConfig.watchIgnores.add(".cache/**");
  eleventyConfig.ignores.add("src/admin/**");
  eleventyConfig.addFilter("year", () => new Date().getFullYear());
  eleventyConfig.addFilter("absoluteUrl", (p, origin) => new URL(p, origin).href);
  eleventyConfig.addFilter("pageJsonLd", (site, page, title, service, project, hero) => {
    const url = p => new URL(p, site.url).href;
    const businessId=url("/#business");
    const area=[site.location,site.serviceArea];
    const graph=[];
    if (page.url === "/") {
      graph.push({
        "@type":"HomeAndConstructionBusiness","@id":businessId,name:site.name,
        description:site.description,areaServed:area,url:url("/"),
        logo:url("/assets/img/dixon-full-logo.webp"),image:url(hero.src),
        ...(site.email?{email:site.email}:{}),...(site.phone?{telephone:site.phone}:{}),
        ...(site.facebook?{sameAs:[site.facebook]}:{}),
        ...(site.hours==="Monday–Friday, 7 AM–4 PM"?{openingHoursSpecification:[{
          "@type":"OpeningHoursSpecification",dayOfWeek:["Monday","Tuesday","Wednesday","Thursday","Friday"],
          opens:"07:00",closes:"16:00"
        }]}:{})
      });
      graph.push({"@type":"WebSite","@id":url("/#website"),url:url("/"),name:site.shortName,publisher:{"@id":businessId}});
    } else {
      const crumbs=[{name:"Home",item:url("/")}];
      if(service) crumbs.push({name:"Services",item:url("/services/")});
      if(project) crumbs.push({name:"Projects",item:url("/projects/")});
      crumbs.push({name:service?.title||project?.title||title,item:url(page.url)});
      graph.push({"@type":"BreadcrumbList",itemListElement:crumbs.map((c,i)=>({"@type":"ListItem",position:i+1,...c}))});
      if(service) graph.push({"@type":"Service","@id":url(page.url)+"#service",name:service.title,
        description:service.summary,serviceType:service.title,areaServed:area,url:url(page.url),provider:{"@id":businessId}});
    }
    return JSON.stringify({"@context":"https://schema.org","@graph":graph}).replace(/</g,"\\u003c");
  });
  return {
    dir:{input:"src",includes:"_includes",output:"_site"},
    templateFormats:["njk","md","html","11ty.js"],
    htmlTemplateEngine:"njk",markdownTemplateEngine:"njk"
  };
};
