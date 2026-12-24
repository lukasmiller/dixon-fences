module.exports = class {
  data() {
    return { permalink: "/robots.txt", eleventyExcludeFromCollections: true };
  }
  render({ site }) {
    return "User-agent: *\nAllow: /\n" +
      (site.url ? "Sitemap: " + new URL("/sitemap.xml", site.url).href + "\n" : "");
  }
};
