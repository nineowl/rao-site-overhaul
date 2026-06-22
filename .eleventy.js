const fs = require("node:fs");
const path = require("node:path");

module.exports = function(eleventyConfig) {
  eleventyConfig.addPassthroughCopy({ "src/images": "images" });
  eleventyConfig.addPassthroughCopy({ "src/style.css": "style.css" });
  eleventyConfig.addPassthroughCopy({ "src/gallery.js": "gallery.js" });
  eleventyConfig.addPassthroughCopy({ "src/favicon.ico": "favicon.ico" });

  eleventyConfig.addGlobalData("galleryImages", () => {
    const galleryDir = path.join(__dirname, "src", "images", "gallery");
    if (!fs.existsSync(galleryDir)) return [];
    return fs.readdirSync(galleryDir)
      .filter((file) => /\.(jpe?g|png|webp|gif)$/i.test(file))
      .sort();
  });

  eleventyConfig.addFilter("readableDate", (value) => {
    const date = new Date(`${value}T00:00:00`);
    if (Number.isNaN(date.getTime())) return value || "";
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  });

  return {
    dir: {
      input: "src",
      includes: "_includes",
      data: "_data",
      output: "_site"
    }
  };
};
