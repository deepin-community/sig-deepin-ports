// import this after install `@mdi/font` package
import "@mdi/font/css/materialdesignicons.css";

import { md3 } from "vuetify/blueprints";
import { createVuetify } from "vuetify";
import { en, zhHans } from "vuetify/locale";

const deepinTheme = {
  dark: false,
  colors: {
    primary: "#0091c9",
  },
};

export default defineNuxtPlugin((app) => {
  const vuetify = createVuetify({
    ssr: true,
    blueprint: md3,
    locale: {
      locale: "zhHans",
      fallback: "en",
      messages: { zhHans, en },
    },
    theme: {
      defaultTheme: "deepinTheme",
      themes: {
        deepinTheme,
      },
    },
  });
  app.vueApp.use(vuetify);
});
