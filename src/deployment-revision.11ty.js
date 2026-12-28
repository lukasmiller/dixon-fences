module.exports = class {
  data() {
    return {
      eleventyExcludeFromCollections: true,
      permalink: "/deployment-revision.txt"
    };
  }
  render() {
    const revision = process.env.CF_PAGES_COMMIT_SHA || "";
    return /^[a-f0-9]{40}$/.test(revision) ? revision + "\n" : "local\n";
  }
};
