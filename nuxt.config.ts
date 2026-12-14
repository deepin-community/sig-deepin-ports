import { readdirSync } from "node:fs";
import { resolve } from "node:path";
import vuetify, { transformAssetUrls } from "vite-plugin-vuetify";

const siteUrl = (
  process.env.PUBLIC_WEB_URL ||
  "https://deepin-community.github.io/sig-deepin-ports"
).replace(/\/+$/, "");

// Nuxt Content routes are dynamic. The crawler only follows links rendered in
// the initial HTML, so pages behind client-side pagination (blog) or paths
// ending in a file extension (test reports) are missed. Enumerate the content
// files explicitly so every article gets a static HTML file.
const contentRoutes = (contentDir: string, routePrefix: string) => {
  try {
    return readdirSync(resolve(process.cwd(), contentDir), {
      withFileTypes: true,
    })
      .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
      .map((entry) => `${routePrefix}/${entry.name.slice(0, -3)}`);
  } catch {
    return [];
  }
};

const contentPrerenderRoutes = [
  ...contentRoutes("content/blog", "/blog"),
  ...contentRoutes("content/docs/install", "/docs/install"),
  ...contentRoutes("content/docs/test", "/docs/test"),
];

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  devtools: { enabled: true },

  build: {
    transpile: ["vuetify"],
  },

  nitro: {
    prerender: {
      autoSubfolderIndex: false,
      routes: [
        ...contentPrerenderRoutes,
        "/images/amd64",
        "/images/arm64",
        "/images/riscv64",
        "/images/loong64",
        "/matrix/arm64",
        "/matrix/riscv64",
      ],
    },
  },

  modules: [
    (_options, nuxt) => {
      nuxt.hooks.hook("vite:extendConfig", (config) => {
        // @ts-expect-error: dismiss error
        config.plugins.push(vuetify({ autoImport: true }));
      });
    },
    "@nuxt/content",
    [
      "nuxt-content-body-html",
      {
        fields: {
          bodyHtml: {},
        },
      },
    ],
    "nuxt-module-feed",
    "@nuxtjs/google-fonts",
    "@nuxt/eslint",
    "@nuxtjs/sitemap",
    "nuxt-schema-org",
    "nuxt-seo-experiments",
  ],

  runtimeConfig: {
    public: {
      siteUrl,
    },
  },

  feed: {
    sources: [
      {
        path: "/feed.blog.xml",
        type: "atom1",
        cacheTime: 60 * 15,
      },
      {
        path: "/feed.installdocs.xml",
        type: "atom1",
        cacheTime: 60 * 15,
      },
      {
        path: "/feed.testdocs.xml",
        type: "atom1",
        cacheTime: 60 * 15,
      },
    ],
  },

  site: {
    url: process.env.PUBLIC_WEB_URL || "https://deepin-community.github.io",
    name: "deepin-ports SIG",
  },

  vite: {
    vue: {
      template: {
        transformAssetUrls,
      },
    },
  },

  pages: true,
  css: ["@mdi/font/css/materialdesignicons.min.css"],

  googleFonts: {
    families: {
      Roboto: [100, 300, 400, 500, 700, 900],
    },
  },

  app: {
    baseURL: "/sig-deepin-ports/",
    head: {
      titleTemplate: "deepin-ports SIG | %s",
      meta: [
        {
          name: "keywords",
          content: "deepin,deepin-ports,SIG,sig-deepin-ports",
        },
        {
          name: "viewport",
          content: "width=device-width, initial-scale=1, maximum-scale=1",
        },
      ],
      link: [
        {
          rel: "alternate",
          type: "application/atom+xml",
          title: "Blog",
          href: `${siteUrl}/feed.blog.xml`,
        },
        {
          rel: "alternate",
          type: "application/atom+xml",
          title: "Install Docs",
          href: `${siteUrl}/feed.installdocs.xml`,
        },
        {
          rel: "alternate",
          type: "application/atom+xml",
          title: "Test Reports",
          href: `${siteUrl}/feed.testdocs.xml`,
        },
      ],
    },
  },

  schemaOrg: {
    identity: {
      type: "Organization",
      name: "deepin",
      description:
        "deepin is a Linux distribution devoted to providing a beautiful, easy to use, safe and reliable system for global users.",
      url: "https://deepin.org",
      sameAs: [
        "https://github.com/deepin-community",
        "https://github.com/linuxdeepin",
      ],
    },
  },

  routeRules: {
    "/images": { redirect: "/sig-deepin-ports/images/riscv64" },
  },

  compatibilityDate: "2025-06-05",
});
