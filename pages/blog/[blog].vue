<script lang="ts" setup>
import "github-markdown-css/github-markdown-light.css";
const route = useRoute();

definePageMeta({ title: "博客文章" });

const { params } = route;
const collection = "blogs" as const;

const { data: article, error } = await useAsyncData(
  `blog-post-${params.blog}`,
  () => queryCollection(collection).path(route.path).first(),
);

if (error.value || !article.value) {
  throw createError({
    statusCode: 404,
    statusMessage: "博客文章不存在",
    fatal: true,
  });
}

const { data: surroundings } = await useAsyncData(
  `blog-surroundings-${params.blog}`,
  () =>
    queryCollectionItemSurroundings(collection, route.path, {
      before: 1,
      after: 1,
      fields: ["title", "path", "description"],
    }),
);

const prev = computed(() => surroundings.value?.[0] || null);
const next = computed(() => surroundings.value?.[1] || null);

const data = article.value;

useSeoMeta({
  title: data.title || "博客文章",
  description: data.description || "blog post",
});

useSchemaOrg([
  {
    "@type": "BlogPosting",
    headline: data.title || "Blog Post",
    description: data.description || "blog post",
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
.mdshow *:not(.asciinema-player-wrapper):not(.asciinema-player-wrapper *) {
  margin-block-start: 0.5em;
  margin-block-end: 0.5em;
  margin-inline-start: 0px;
  margin-inline-end: 0px;
  /* padding: revert; */
}
</style>
