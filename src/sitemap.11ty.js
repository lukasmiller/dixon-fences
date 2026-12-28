module.exports = class {
  data() {
    return {
      eleventyExcludeFromCollections: true,
      eleventyComputed: {
        permalink: data => data.site.url ? "/sitemap.xml" : false
      }
    };
  }
  render({ site, navigation, view, services }) {
    if (!site.url) return "";
    const paths = new Set([
      ...navigation.map(item => item.url),
      "/service-areas/",
      ...view.projects.map(item => "/projects/" + item.slug + "/"),
      ...services.map(item => "/services/" + item.slug + "/")
    ]);
    const escape = value => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    return '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      [...paths].map(path => "  <url><loc>" + escape(new URL(path, site.url).href) + "</loc></url>").join("\n") +
      "\n</urlset>\n";
  }
};
