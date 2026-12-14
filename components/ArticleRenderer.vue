<template>
  <div>
    <ClientOnly>
      <TableOfContentsMobile :toc="toc" />
    </ClientOnly>
    <v-row class="justify-center" no-gutters>
      <v-col class="hidden-md-and-down" cols="2">
        <TableOfContents class="my-12 mr-6" :toc="toc" />
      </v-col>
      <v-col cols="12" lg="10" class="main-content">
        <v-card class="mb-6" variant="flat" color="transparent">
          <div class="d-flex flex-column">
            <div class="mb-6 mx-4">
              <v-breadcrumbs :items="breadcrumbs" class="px-0 py-2">
                <template #divider>
                  <v-icon icon="mdi-chevron-right" />
                </template>
              </v-breadcrumbs>
              <h1 class="text-h4 font-weight-bold mb-4 text-primary">
                {{ article.title }}
              </h1>
              <v-img
                v-if="article.image"
                :src="article.image"
                :alt="article.title"
                class="mb-4 rounded-lg"
                max-height="360"
                cover
              />
              <div
                class="d-flex flex-wrap gap-2 align-center text-medium-emphasis"
              >
                <v-avatar size="24" color="primary" variant="tonal" class="mr-2">
                  <v-icon size="16">mdi-account</v-icon>
                </v-avatar>
                <span class="mr-4">{{
                  article.author || "deepin-ports SIG"
                }}</span>

                <v-icon size="16" class="mr-1">mdi-calendar</v-icon>
                <span class="mr-4">{{ formatDate(article.date) }}</span>

                <v-icon size="16" class="mr-1">mdi-clock-outline</v-icon>
                <span class="mr-4">约 {{ readingMinutes }} 分钟</span>

                <v-chip
                  v-for="tag in tags"
                  :key="tag"
                  size="x-small"
                  color="secondary"
                  variant="outlined"
                  class="ml-1"
                >
                  {{ tag }}
                </v-chip>

                <v-spacer />
                <v-btn
                  v-if="editUrl"
                  :href="editUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  size="small"
                  variant="text"
                  class="text-none"
                  prepend-icon="mdi-pencil-outline"
                >
                  在 GitHub 编辑
                </v-btn>
              </div>
            </div>
            <v-divider />
            <v-card-text class="mt-2">
              <div ref="contentRef" @click="onContentClick">
                <ContentRenderer
                  v-if="article.body"
                  class="mdshow markdown-body"
                  :value="article"
                />
              </div>

              <template v-if="prev || next">
                <v-divider class="my-8" />
                <v-row dense>
                  <v-col cols="12" sm="6">
                    <v-card
                      v-if="prev"
                      :to="prev.path"
                      variant="outlined"
                      color="primary"
                      class="h-100 article-nav-card"
                    >
                      <v-card-text>
                        <div class="text-caption text-medium-emphasis mb-1">
                          <v-icon size="14" class="mr-1">
                            mdi-arrow-left
                          </v-icon>
                          上一篇
                        </div>
                        <div class="article-nav-card__title">
                          {{ prev.title }}
                        </div>
                      </v-card-text>
                    </v-card>
                  </v-col>
                  <v-col cols="12" sm="6">
                    <v-card
                      v-if="next"
                      :to="next.path"
                      variant="outlined"
                      color="primary"
                      class="h-100 article-nav-card text-sm-right"
                    >
                      <v-card-text>
                        <div class="text-caption text-medium-emphasis mb-1">
                          下一篇
                          <v-icon size="14" class="ml-1">
                            mdi-arrow-right
                          </v-icon>
                        </div>
                        <div class="article-nav-card__title">
                          {{ next.title }}
                        </div>
                      </v-card-text>
                    </v-card>
                  </v-col>
                </v-row>
              </template>
            </v-card-text>
          </div>
        </v-card>
      </v-col>
    </v-row>

    <v-dialog v-model="lightbox" max-width="1200">
      <v-card rounded="lg">
        <v-img
          v-if="lightboxSrc"
          :src="lightboxSrc"
          :alt="lightboxAlt"
          max-height="82vh"
          contain
        />
        <v-card-text v-if="lightboxAlt" class="text-center text-body-2">
          {{ lightboxAlt }}
        </v-card-text>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup lang="ts">
import { estimateReadingMinutes, formatDate } from "~/utils/format";

type ArticleNavItem = {
  title?: string;
  path?: string;
  description?: string;
} | null;

type TocLink = {
  id: string;
  text: string;
  children?: TocLink[];
};

type Article = {
  title?: string;
  author?: string;
  date?: string | Date;
  description?: string;
  path?: string;
  stem?: string;
  tags?: string[] | null;
  image?: string | null;
  body?: {
    toc?: { title?: string; links?: TocLink[] };
    [key: string]: unknown;
  };
  bodyHtml?: string;
};

const props = defineProps<{
  article: Article;
  prev?: ArticleNavItem;
  next?: ArticleNavItem;
}>();

const route = useRoute();

const toc = computed(
  () => props.article?.body?.toc || { title: "", links: [] },
);

const tags = computed(() => props.article?.tags || []);

const readingMinutes = computed(() =>
  estimateReadingMinutes(props.article?.bodyHtml || props.article?.description),
);

const breadcrumbs = computed(() => {
  const path = String(props.article?.path || route.path);
  const items: Array<{
    title: string;
    to?: string;
    disabled?: boolean;
  }> = [{ title: "主页", to: "/" }];

  if (path.startsWith("/blog")) {
    items.push({ title: "博客", to: "/blog" });
  } else if (path.startsWith("/docs/install")) {
    items.push({ title: "文档列表", to: "/docs" }, { title: "安装指南" });
  } else if (path.startsWith("/docs/test")) {
    items.push({ title: "文档列表", to: "/docs" }, { title: "测试报告" });
  } else if (path.startsWith("/docs")) {
    items.push({ title: "文档列表", to: "/docs" });
  }

  items.push({
    title: String(props.article?.title || "文章"),
    disabled: true,
  });

  return items;
});

const editUrl = computed(() => {
  const stem = props.article?.stem;
  if (!stem) return "";

  return `https://github.com/deepin-community/sig-deepin-ports/edit/master/content/${stem}.md`;
});

const lightbox = ref(false);
const lightboxSrc = ref("");
const lightboxAlt = ref("");
const contentRef = ref<HTMLElement | null>(null);

const onContentClick = (event: MouseEvent) => {
  const target = event.target as HTMLElement | null;
  const image = target?.closest("img");

  if (
    !(image instanceof HTMLImageElement) ||
    !image.closest(".markdown-body")
  ) {
    return;
  }

  lightboxSrc.value = image.currentSrc || image.src;
  lightboxAlt.value = image.alt;
  lightbox.value = true;
};

const copyText = async (value: string) => {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }

  const textarea = document.createElement("textarea");
  textarea.value = value;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand("copy");
  textarea.remove();
};

const enhanceContent = () => {
  const root = contentRef.value;
  if (!root) return;

  root.querySelectorAll<HTMLPreElement>(".markdown-body pre").forEach((pre) => {
    if (pre.closest(".code-block")) return;

    const wrapper = document.createElement("div");
    wrapper.className = "code-block";
    pre.parentNode?.insertBefore(wrapper, pre);
    wrapper.appendChild(pre);

    const button = document.createElement("button");
    button.type = "button";
    button.className = "code-copy-btn";
    button.setAttribute("aria-label", "复制代码");
    button.innerHTML =
      '<i class="mdi mdi-content-copy" aria-hidden="true"></i><span>复制</span>';

    button.addEventListener("click", async () => {
      const code = pre.querySelector("code")?.innerText || pre.innerText;
      const label = button.querySelector("span");

      try {
        await copyText(code);
        if (label) label.textContent = "已复制";
      } catch {
        if (label) label.textContent = "复制失败";
      }

      window.setTimeout(() => {
        if (label) label.textContent = "复制";
      }, 1600);
    });

    wrapper.appendChild(button);
  });

  root
    .querySelectorAll<HTMLElement>(".markdown-body h2[id], h3[id], h4[id]")
    .forEach((heading) => {
      if (heading.querySelector(".heading-anchor")) return;

      const anchor = document.createElement("a");
      anchor.className = "heading-anchor";
      anchor.href = `#${heading.id}`;
      anchor.setAttribute("aria-label", "复制此章节链接");
      anchor.textContent = "#";

      anchor.addEventListener("click", () => {
        const url = `${window.location.origin}${window.location.pathname}#${heading.id}`;
        void copyText(url);
      });

      heading.appendChild(anchor);
    });
};

onMounted(() => {
  void nextTick(enhanceContent);
});

watch(
  () => props.article?.path,
  async () => {
    await nextTick();
    enhanceContent();
  },
);
</script>

<style scoped>
.sticky-toc {
  position: sticky;
  top: 80px;
}

:deep(.markdown-body) {
  line-height: 1.8;
}

:deep(.markdown-body h2) {
  color: rgb(var(--v-theme-primary));
}

:deep(.markdown-body :is(h1, h2, h3, h4, h5, h6)[id]) {
  scroll-margin-top: calc(var(--v-layout-top, 64px) + 16px);
}

:deep(.markdown-body :is(h1, h2, h3, h4, h5, h6) > a:not(.heading-anchor)) {
  color: inherit;
  text-decoration: none;
}

:deep(
  .markdown-body
    :is(h1, h2, h3, h4, h5, h6)
    > a:not(.heading-anchor)::before
) {
  content: none !important;
}

:deep(.markdown-body img) {
  cursor: zoom-in;
}

:deep(.markdown-body .code-block) {
  position: relative;
  margin-block: 1em;
}

:deep(.markdown-body .code-block pre) {
  margin: 0;
}

:deep(.markdown-body .code-copy-btn) {
  position: absolute;
  top: 8px;
  right: 8px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-radius: 6px;
  background: rgb(var(--v-theme-surface));
  color: rgb(var(--v-theme-on-surface));
  font-size: 12px;
  line-height: 1.4;
  opacity: 0.72;
  transition: opacity 0.15s ease;
}

:deep(.markdown-body .code-copy-btn:hover),
:deep(.markdown-body .code-copy-btn:focus-visible) {
  opacity: 1;
}

:deep(.markdown-body .heading-anchor) {
  margin-left: 8px;
  color: rgb(var(--v-theme-primary));
  font-weight: 400;
  opacity: 0;
  text-decoration: none;
  transition: opacity 0.15s ease;
}

:deep(.markdown-body .heading-anchor::before) {
  content: none !important;
}

:deep(.markdown-body :is(h2, h3, h4):hover .heading-anchor),
:deep(.markdown-body .heading-anchor:focus-visible) {
  opacity: 0.8;
}

.article-nav-card {
  transition:
    border-color 0.15s ease,
    transform 0.15s ease;
}

.article-nav-card:hover {
  border-color: rgb(var(--v-theme-primary));
  transform: translateY(-1px);
}

.article-nav-card__title {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}
</style>
