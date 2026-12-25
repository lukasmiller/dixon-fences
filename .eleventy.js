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
  eleventyConfig.addFilter("businessJsonLd", site => {
    const data = {
      "@context":"https://schema.org","@type":"HomeAndConstructionBusiness",name:site.name,
      description:site.description,areaServed:[site.location,site.serviceArea],
      ...(site.email?{email:site.email}:{}),...(site.phone?{telephone:site.phone}:{}),
      ...(site.facebook?{sameAs:[site.facebook]}:{}),
      ...(site.url?{url:site.url,logo:new URL("/assets/img/dixon-full-logo.webp",site.url).href}:{})
    };
    return JSON.stringify(data).replace(/</g,"\\u003c");
  });
  return {
    dir:{input:"src",includes:"_includes",output:"_site"},
    templateFormats:["njk","md","html","11ty.js"],
    htmlTemplateEngine:"njk",markdownTemplateEngine:"njk"
  };
};
