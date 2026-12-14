<script lang="ts" setup>
import "github-markdown-css/github-markdown-light.css";
definePageMeta({ title: "文档" });

const route = useRoute();
const { params, path } = route;

const topic = Array.isArray(params.topic) ? params.topic[0] : params.topic;

if (topic !== "install" && topic !== "test") {
  throw createError({
    statusCode: 404,
    statusMessage: "文档类型不存在",
    fatal: true,
  });
}

const collection = (topic === "test" ? "testdocs" : "installdocs") as
  | "testdocs"
  | "installdocs";

const { data: article, error } = await useAsyncData(
  `docs-${topic}-${params.doc}`,
  () => queryCollection(collection).path(path).first(),
);

if (error.value || !article.value) {
  throw createError({
    statusCode: 404,
    statusMessage: "文档不存在",
    fatal: true,
  });
}

const { data: surroundings } = await useAsyncData(
  `docs-surroundings-${topic}-${params.doc}`,
  () =>
    queryCollectionItemSurroundings(collection, path, {
      before: 1,
      after: 1,
      fields: ["title", "path", "description"],
    }),
);

const prev = computed(() => surroundings.value?.[0] || null);
const next = computed(() => surroundings.value?.[1] || null);

const data = article.value;

useSeoMeta({
  title: data.title || "文档",
  description: data.description || "docs",
});

useSchemaOrg([
  {
    "@type": "BlogPosting",
    headline: data.title || "Document",
    description: data.description || "document",
    dateModified: data.date,
    datePublished: data.date,
    author: [{ name: data.author }],
  },
]);
</script>

<template>
  <ArticleRenderer :article="article" :prev="prev" :next="next" />
</template>

<style lang="scss">
.mdshow * {
  margin-block-start: 0.5em;
  margin-block-end: 0.5em;
  margin-inline-start: 0px;
  margin-inline-end: 0px;
  padding: revert;
}
</style>
