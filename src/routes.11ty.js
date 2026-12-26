module.exports = class {
  data() { return { permalink: "/_routes.json", eleventyExcludeFromCollections: true }; }
  render() { return JSON.stringify({ version: 1, include: ["/api/contact"], exclude: [] }, null, 2); }
};
