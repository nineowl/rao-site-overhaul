const fs = require("node:fs");
const path = require("node:path");

module.exports = async function(eleventyConfig) {
  const { dateKey, groupShows, visibleGallery, bandcampPlayer, youtubeId, featuredVideo } = await import("./src/content-tools.mjs");
  eleventyConfig.addPassthroughCopy({ "src/images": "images" });
  eleventyConfig.addPassthroughCopy({ "src/style.css": "style.css" });
  eleventyConfig.addPassthroughCopy({ "src/gallery.js": "gallery.js" });
  eleventyConfig.addPassthroughCopy({ "src/content-tools.mjs": "content-tools.js" });
  eleventyConfig.addPassthroughCopy("src/show-list.js");
  eleventyConfig.addPassthroughCopy({ "src/favicon.ico": "favicon.ico" });

  eleventyConfig.addGlobalData("galleryImages", () => {
    const galleryDir = path.join(__dirname, "src", "images", "gallery");
    if (!fs.existsSync(galleryDir)) return [];
    return fs.readdirSync(galleryDir)
      .filter((file) => /\.(jpe?g|png|webp|gif)$/i.test(file))
      .sort();
  });

  eleventyConfig.addFilter("readableDate", (value) => {
    const key = dateKey(value);
    if (!key) return value || "";
    return new Date(key + "T00:00:00Z").toLocaleDateString("en-US", {
      timeZone: "UTC", month: "short", day: "numeric", year: "numeric"
    });
  });
  eleventyConfig.addFilter("dateKey", dateKey);
  eleventyConfig.addFilter("groupShows", (shows) => groupShows(shows || []));
  eleventyConfig.addFilter("visibleGallery", visibleGallery);
  eleventyConfig.addFilter("youtubeId", youtubeId);
  eleventyConfig.addFilter("featuredVideo", featuredVideo);
  eleventyConfig.addFilter("bandcampPlayer", bandcampPlayer);

  return {
    dir: {
      input: "src",
      includes: "_includes",
      data: "_data",
      output: "_site"
    }
  };
};
