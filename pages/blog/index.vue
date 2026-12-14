<script lang="ts" setup>
const route = useRoute();
const router = useRouter();

const { data } = await useAsyncData("blogs", () =>
  queryCollection("blogs")
    .select("title", "path", "description", "date", "author", "tags")
    .order("date", "DESC")
    .all(),
);

const siteUrl = useSiteUrl();
const elementPerPage = 8;

const pageFromQuery = (value: unknown) => {
  const parsed = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
};

const pageNumber = ref(pageFromQuery(route.query.page));

const formattedData = computed(() => data.value || []);

const totalPage = computed(() =>
  Math.max(1, Math.ceil(formattedData.value.length / elementPerPage)),
);

const paginatedData = computed(() => {
  const page = Math.min(pageNumber.value, totalPage.value);
  const start = (page - 1) * elementPerPage;
  return formattedData.value.slice(start, start + elementPerPage);
});

const updatePage = (page: number) => {
  if (page === pageNumber.value) return;

  pageNumber.value = page;
  void router.push({
    query: {
      ...route.query,
      page: page === 1 ? undefined : String(page),
    },
  });

  if (import.meta.client) {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
};

watch(
  () => route.query.page,
  (value) => {
    pageNumber.value = pageFromQuery(value);
  },
);

onMounted(() => {
  if (pageNumber.value > totalPage.value) {
    updatePage(totalPage.value);
  }
});

useSeoMeta({
  title: () =>
    pageNumber.value > 1 ? `博客（第 ${pageNumber.value} 页）` : "博客",
  description: "deepin-ports SIG 的博客和文档，均支持 RSS 订阅，欢迎使用！",
});
definePageMeta({ title: "博客" });
</script>

<template>
  <v-container class="main-content my-6">
    <title-card title="博客" subtitle="最新博客文章" icon="mdi-newspaper" />
    <v-alert
      class="mb-2"
      rounded="lg"
      closable
      icon="mdi-rss"
      density="compact"
      color="secondary"
      title="订阅我们的最新消息"
      text="deepin-ports SIG 的博客和文档均支持 RSS 订阅，欢迎使用！"
      variant="tonal"
    >
      <v-btn
        class="ml-2"
        size="small"
        text="订阅 RSS"
        variant="outlined"
        prepend-icon="mdi-rss"
        :href="`${siteUrl}/feed.blog.xml`"
      />
    </v-alert>
    <v-empty-state
      v-if="formattedData.length === 0"
      title="暂无博客文章"
      text="等您来写"
      icon="mdi-book-open-variant"
    />
    <div v-else class="d-flex flex-column align-center">
      <blog-item v-for="post in paginatedData" :key="post.title" :post="post" />
      <div class="d-flex flex-column align-center mt-4">
        <v-pagination
          :model-value="pageNumber"
          :length="totalPage"
          :total-visible="5"
          @update:model-value="updatePage"
        />
        <span class="text-caption text-medium-emphasis mt-2">
          第 {{ pageNumber }} / {{ totalPage }} 页
        </span>
      </div>
    </div>
  </v-container>
</template>
