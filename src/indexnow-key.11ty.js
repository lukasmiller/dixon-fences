module.exports = class {
  data() {
    return {
      eleventyExcludeFromCollections: true,
      eleventyComputed: {
        permalink: ({indexnow, site}) => site.url ? "/" + indexnow.key + ".txt" : false
      }
    };
  }
  render({indexnow}) {
    if (!/^[a-f0-9]{32}$/.test(indexnow.key)) throw Error("Invalid IndexNow key");
    return indexnow.key + "\n";
  }
};
