module.exports = function (eleventyConfig) {
    eleventyConfig.addPassthroughCopy("src/css");
    eleventyConfig.addPassthroughCopy("src/js");
    eleventyConfig.addPassthroughCopy("src/assets");
    eleventyConfig.addPassthroughCopy("src/media");

    eleventyConfig.addCollection("projects", function (collectionApi) {
        return collectionApi.getFilteredByGlob("src/projects/*.md")
            .sort((a, b) => a.data.order - b.data.order);
    });

    return {
        dir: {
            input: "src",
            output: "_site"
        }
    };
};
