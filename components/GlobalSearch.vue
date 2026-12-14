<template>
  <v-dialog v-model="dialog" max-width="720" scrollable>
    <template #activator="{ props }">
      <v-btn
        v-bind="props"
        icon
        variant="text"
        color="on-surface"
        aria-label="搜索"
        title="搜索（Ctrl+K）"
      >
        <v-icon>mdi-magnify</v-icon>
      </v-btn>
    </template>
    <v-card rounded="lg">
      <v-card-title class="pa-0">
        <v-text-field
          v-model="searchQuery"
          placeholder="搜索文档、博客、设备..."
          prepend-inner-icon="mdi-magnify"
          append-inner-icon="mdi-keyboard-outline"
          hide-details
          variant="solo"
          flat
          autofocus
          clearable
          aria-label="搜索文档、博客和设备"
          @keydown.down.prevent="moveActive(1)"
          @keydown.up.prevent="moveActive(-1)"
          @keydown.enter.prevent="openActive"
          @update:model-value="scheduleSearch"
        />
      </v-card-title>
      <v-divider />
      <v-card-text class="pa-0 search-results">
        <template v-if="isLoading">
          <div class="d-flex flex-column align-center justify-center h-100 ga-3">
            <v-progress-circular indeterminate color="primary" />
            <span class="text-caption text-medium-emphasis">
              {{ preparingIndex ? "正在准备搜索索引..." : "搜索中..." }}
            </span>
          </div>
        </template>

        <template v-else-if="searchError">
          <div class="d-flex flex-column align-center justify-center h-100 ga-2 px-6 text-center">
            <v-icon icon="mdi-alert-circle-outline" color="error" size="32" />
            <span class="text-body-2">{{ searchError }}</span>
          </div>
        </template>

        <v-list v-else-if="results.length > 0" lines="three">
          <v-list-item
            v-for="(item, index) in results"
            :id="`search-result-${index}`"
            :key="`${item.id}-${index}`"
            :to="item.id"
            rounded="lg"
            class="ma-2"
            :class="{ 'search-result-active': index === activeIndex }"
            @click="dialog = false"
          >
            <template #prepend>
              <v-icon :icon="getIcon(item.collection)" color="primary" />
            </template>
            <v-list-item-title>{{ item.title }}</v-list-item-title>
            <v-list-item-subtitle v-if="item.description">
              {{ item.description }}
            </v-list-item-subtitle>
            <v-list-item-subtitle
              v-if="item.snippet"
              class="search-snippet"
            >
              <template
                v-for="(part, partIndex) in snippetParts(item.snippet)"
                :key="partIndex"
              >
                <mark v-if="part.mark">{{ part.text }}</mark>
                <span v-else>{{ part.text }}</span>
              </template>
            </v-list-item-subtitle>
            <template #append>
              <v-chip class="ml-1" size="x-small" label>{{
                getLabel(item.collection)
              }}</v-chip>
            </template>
          </v-list-item>
        </v-list>

        <div
          v-else-if="searchQuery.trim().length >= 2"
          class="d-flex justify-center align-center h-100 text-grey"
        >
          未找到相关内容
        </div>
        <div v-else class="d-flex justify-center align-center h-100 text-grey">
          输入至少 2 个字符开始搜索
        </div>
      </v-card-text>
      <v-divider />
      <v-card-actions class="justify-space-between text-caption text-medium-emphasis px-4">
        <span>↑↓ 选择 · Enter 打开 · Esc 关闭</span>
        <span>Ctrl/Cmd + K 打开搜索</span>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import matrixJson from "~/assets/matrix.json";
import type { Matrix } from "~/types/matrix";
import { ARCH_LABELS } from "~/utils/arch";
import { matrixDeviceHref } from "~/utils/device-links";

type ContentSearchResult = {
  id: string;
  title: string;
  titles?: string[];
  content?: string;
  collection: string;
  snippets?: { title?: string; content?: string };
};

type SearchItem = {
  id: string;
  title: string;
  description?: string;
  snippet?: string;
  collection: string;
};

const collections = ["blogs", "installdocs", "testdocs"] as const;
const matrix = matrixJson as Matrix;

const {
  search: searchContent,
  init: initSearchIndex,
  status,
} = useSearchCollection([...collections], {
  immediate: false,
  minHeading: "h2",
  maxHeading: "h4",
});

const dialog = ref(false);
const searchQuery = ref("");
const contentResults = ref<SearchItem[]>([]);
const searching = ref(false);
const searchError = ref("");
const activeIndex = ref(-1);

const router = useRouter();

let debounceTimer: ReturnType<typeof setTimeout> | undefined;
let searchNonce = 0;

const preparingIndex = computed(() => status.value === "loading");
const isLoading = computed(
  () => (preparingIndex.value || searching.value) && results.value.length === 0,
);

const deviceResults = computed<SearchItem[]>(() => {
  const query = searchQuery.value.trim().toLowerCase();
  if (query.length < 2) return [];

  const matches: SearchItem[] = [];

  for (const [arch, cores] of Object.entries(matrix)) {
    for (const core of cores) {
      for (const soc of core.socs) {
        const haystack = [
          core.core,
          soc.soc,
          soc.gpu,
          soc.extra,
          ...(soc.kernels || []),
          ...soc.devices.map((device) => device.device),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        if (!haystack.includes(query)) continue;

        for (const device of soc.devices) {
          if (
            !device.device.toLowerCase().includes(query) &&
            !soc.soc.toLowerCase().includes(query) &&
            !core.core.toLowerCase().includes(query)
          ) {
            continue;
          }

          matches.push({
            id: matrixDeviceHref(arch, soc.soc, device.device),
            title: device.device,
            description: `${ARCH_LABELS[arch as keyof typeof ARCH_LABELS] || arch} · ${soc.soc} · ${core.core} 系列`,
            collection: "matrix",
          });
        }
      }
    }
  }

  return matches.slice(0, 8);
});

const results = computed(() => [
  ...deviceResults.value,
  ...contentResults.value,
]);

const fallbackSnippet = (content?: string) => {
  if (!content) return "";
  const text = content.replace(/\s+/g, " ").trim();
  return text.length > 140 ? `${text.slice(0, 140)}…` : text;
};

const decodeEntities = (value: string) =>
  value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");

const snippetParts = (snippet?: string) => {
  if (!snippet) return [];

  const parts: Array<{ text: string; mark: boolean }> = [];
  let marked = false;

  for (const token of snippet.split(/(<mark>|<\/mark>)/)) {
    if (token === "<mark>") {
      marked = true;
      continue;
    }
    if (token === "</mark>") {
      marked = false;
      continue;
    }
    if (token) {
      parts.push({ text: decodeEntities(token), mark: marked });
    }
  }

  return parts;
};

const runSearch = async () => {
  const query = searchQuery.value.trim();
  activeIndex.value = -1;

  if (query.length < 2) {
    contentResults.value = [];
    searching.value = false;
    searchError.value = "";
    return;
  }

  const nonce = ++searchNonce;
  searching.value = true;
  searchError.value = "";

  try {
    const found = await searchContent(query, {
      limit: 24,
      fields: ["title", "content"],
      snippet: { columns: ["title", "content"], around: 24 },
    });

    if (nonce !== searchNonce) return;

    contentResults.value = found.map((item: ContentSearchResult) => ({
      id: item.id,
      title: item.title || item.titles?.[0] || "未命名章节",
      description: item.titles?.filter(Boolean).slice(-2).join(" / ") || "",
      snippet: item.snippets?.content || fallbackSnippet(item.content),
      collection: item.collection,
    }));
  } catch (error) {
    if (nonce !== searchNonce) return;

    contentResults.value = [];
    searchError.value =
      error instanceof Error ? error.message : "搜索失败，请稍后重试。";
  } finally {
    if (nonce === searchNonce) searching.value = false;
  }
};

const scheduleSearch = () => {
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(runSearch, 220);
};

const moveActive = (delta: number) => {
  if (!results.value.length) return;

  activeIndex.value =
    (activeIndex.value + delta + results.value.length) %
    results.value.length;

  void nextTick(() => {
    document
      .getElementById(`search-result-${activeIndex.value}`)
      ?.scrollIntoView({ block: "nearest" });
  });
};

const openActive = () => {
  const item = results.value[activeIndex.value];
  if (!item) return;

  dialog.value = false;
  void router.push(item.id);
};

const openSearch = () => {
  searchQuery.value = "";
  contentResults.value = [];
  activeIndex.value = -1;
  searchError.value = "";
};

watch(dialog, (open) => {
  if (!open) return;

  openSearch();
  void initSearchIndex().catch((error) => {
    searchError.value =
      error instanceof Error ? error.message : "搜索索引加载失败。";
  });
});

const onGlobalKeydown = (event: KeyboardEvent) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    dialog.value = true;
  }
};

onMounted(() => {
  window.addEventListener("keydown", onGlobalKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onGlobalKeydown);
  if (debounceTimer) clearTimeout(debounceTimer);
});

const getIcon = (collection: string) => {
  if (collection === "blogs") return "mdi-newspaper";
  if (collection === "matrix") return "mdi-memory";
  if (collection.includes("test")) return "mdi-chart-box-outline";
  return "mdi-file-document-outline";
};

const getLabel = (collection: string) => {
  const map: Record<string, string> = {
    blogs: "博客",
    installdocs: "安装文档",
    testdocs: "测试报告",
    matrix: "设备",
  };
  return map[collection] || collection;
};
</script>

<style scoped>
.search-results {
  height: 440px;
}

.search-snippet {
  margin-top: 4px;
  white-space: normal;
}

.search-snippet :deep(mark),
:deep(.search-snippet mark) {
  padding: 0 2px;
  border-radius: 2px;
  background: rgba(var(--v-theme-primary), 0.18);
  color: inherit;
}

.search-result-active {
  background: rgba(var(--v-theme-primary), 0.08);
}
</style>
