import mdx from "@astrojs/mdx";
export default {
  site: process.env.SITE_URL || "https://johnbuhay.github.io",
  base: process.env.BASE_PATH || "/",
  trailingSlash: "always",
  integrations: [mdx()],
};
