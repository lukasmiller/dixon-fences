module.exports = function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addPassthroughCopy({ "src/_redirects": "_redirects", "src/_headers": "_headers" });
  eleventyConfig.addFilter("year", () => new Date().getFullYear());
  eleventyConfig.addFilter("projectBySlug", (projects, slug) => {
    const project = projects.find(item => item.slug === slug);
    if (!project) throw new Error(`Homepage project not found: ${slug}`);
    return project;
  });
  eleventyConfig.addFilter("projectPhoto", (project, filename) => {
    const photo = project.photos.find(item => item.src.endsWith("/" + filename));
    if (!photo) throw new Error(`Photo not found in ${project.slug}: ${filename}`);
    return photo;
  });
  eleventyConfig.addFilter("absoluteUrl", (path, origin) => new URL(path, origin).href);
  eleventyConfig.addFilter("businessJsonLd", site => {
    const data = {
      "@context": "https://schema.org",
      "@type": "HomeAndConstructionBusiness",
      name: site.name,
      description: site.description,
      areaServed: [site.location, site.serviceArea],
      ...(site.email ? { email: site.email } : {}),
      ...(site.phone ? { telephone: site.phone } : {}),
      ...(site.url ? { url: site.url, logo: new URL("/assets/img/dixon-full-logo.webp", site.url).href } : {})
    };
    return JSON.stringify(data).replace(/</g, "\\u003c");
  });
  return {
    dir: { input: "src", includes: "_includes", output: "_site" },
    templateFormats: ["njk", "md", "html", "11ty.js"],
    htmlTemplateEngine: "njk",
    markdownTemplateEngine: "njk"
  };
};
