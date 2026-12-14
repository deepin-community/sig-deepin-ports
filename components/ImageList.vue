<template>
  <v-card variant="outlined" color="primary">
    <v-card-text class="pb-0">
      <div class="d-flex flex-wrap align-center ga-3">
        <v-text-field
          v-model="search"
          label="筛选设备或镜像"
          placeholder="设备、版本、文件名"
          prepend-inner-icon="mdi-magnify"
          density="compact"
          variant="outlined"
          hide-details
          clearable
          class="image-search"
        />
        <v-checkbox
          v-model="show_deprecated"
          hide-details
          density="compact"
          label="显示过时镜像"
        />
        <v-checkbox
          v-model="show_customized"
          hide-details
          density="compact"
          label="显示定制镜像"
        />
      </div>

      <div class="d-flex flex-wrap align-center ga-2 mt-3 mb-2 text-caption">
        <v-chip v-if="deviceFilter" size="small" closable @click:close="clearDeviceFilter">
          设备：{{ deviceDescription(deviceFilter) }}
        </v-chip>
        <span class="text-medium-emphasis">
          共 {{ visibleItems.length }} 个镜像 · {{ groups.length }} 个设备
        </span>
        <span v-if="updatedAt" class="text-medium-emphasis">
          · 数据获取于 {{ formatDateTime(updatedAt) }}
        </span>
      </div>
    </v-card-text>

    <v-progress-linear v-if="loading" indeterminate color="primary" />

    <div class="d-none d-md-block image-table-scroll">
      <v-data-table
        :headers="headers"
        :items="visibleItems"
        :items-per-page="-1"
        :group-by="groupby"
        :sort-by="sortby"
        :loading="loading"
        hide-default-footer
      >
        <template #group-header="{ item, columns, toggleGroup, isGroupOpen }">
          <tr :id="`device-${sanitizeId(item.value)}`">
            <td :colspan="columns.length" class="group-cell">
              <div class="d-flex flex-wrap align-center ga-2">
                <button
                  type="button"
                  class="group-toggle"
                  :aria-expanded="isGroupOpen(item)"
                  @click="toggleGroup(item)"
                >
                  <v-icon
                    :icon="isGroupOpen(item) ? '$expand' : '$next'"
                    size="small"
                    variant="text"
                  />
                  <span>{{ deviceDescription(item.value) }}</span>
                  <v-chip size="small" color="primary">
                    {{ item.items.length }}
                  </v-chip>
                </button>
                <v-chip
                  v-if="devices[item.value]?.modified"
                  size="small"
                >
                  厂商定制
                </v-chip>
                <v-chip
                  v-if="devices[item.value]?.replacedby"
                  size="small"
                  color="warning"
                >
                  过时
                </v-chip>
                <span class="text-caption text-medium-emphasis">
                  最新：{{ latestType(item.items) }} ·
                  {{ formatImageDate(latestDate(item.items)) }}
                </span>
                <v-btn
                  size="x-small"
                  variant="text"
                  color="primary"
                  prepend-icon="mdi-download"
                  :href="latestLink(item.items)"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  下载最新版
                </v-btn>
                <v-chip
                  v-if="hasInstallDoc(item.value)"
                  :to="`/docs/install/${item.value}`"
                  size="small"
                  color="success"
                  prepend-icon="mdi-file-document-outline"
                >
                  安装指南
                </v-chip>
              </div>
            </td>
          </tr>
        </template>
        <template #[`item.data-table-group`]="{ item }">
          <template v-for="tag in item.tags" :key="tag">
            <v-chip
              v-if="Object.keys(imagelabels.tags).includes(tag)"
              density="compact"
              class="mr-2"
              :color="imagelabels.tags[tag].color"
              >{{ imagelabels.tags[tag].title }}</v-chip
            >
            <v-chip v-else>{{ tag }}</v-chip>
          </template>
          <v-chip
            v-if="hasTestReport(item)"
            text="已有测试"
            class="mr-2"
            density="compact"
            color="secondary"
          />
        </template>
        <template #[`item.type`]="{ item }">
          <div class="d-flex flex-column align-start">
            <v-chip
              v-if="Object.keys(imagelabels.types).includes(item.type)"
              :color="imagelabels.types[item.type].color"
              density="compact"
            >
              {{ imagelabels.types[item.type].title }}
            </v-chip>
            <v-chip v-else density="compact">{{ item.type }}</v-chip>
            <span
              class="text-caption text-medium-emphasis file-name"
              :title="fileName(item)"
            >
              {{ fileName(item) }}
            </span>
          </div>
        </template>
        <template #[`item.size`]="{ item }">
          {{ formatFileSize(item.size) }}
        </template>
        <template #[`item.date`]="{ item }">
          {{ formatImageDate(item.date) }}
        </template>
        <template #[`item.link`]="{ item }">
          <v-btn
            color="primary"
            variant="text"
            :href="item.link"
            target="_blank"
            rel="noopener noreferrer"
            prepend-icon="mdi-download"
            text="下载"
          />
          <v-btn
            icon
            size="small"
            variant="text"
            aria-label="复制下载链接"
            title="复制下载链接"
            @click="copyLink(item.link)"
          >
            <v-icon size="small">mdi-content-copy</v-icon>
          </v-btn>
          <v-btn
            v-if="hasTestReport(item)"
            :to="testReportLink(item)"
            color="secondary"
            variant="text"
            class="ml-2"
            prepend-icon="mdi-chart-box-outline"
          >
            测试报告
          </v-btn>
        </template>
      </v-data-table>
    </div>

    <div class="d-md-none pa-3">
      <v-expansion-panels v-if="groups.length" variant="accordion">
        <v-expansion-panel v-for="group in groups" :key="group.key">
          <v-expansion-panel-title>
            <div class="d-flex flex-column align-start">
              <span>{{ group.description }}</span>
              <span class="text-caption text-medium-emphasis">
                {{ group.items.length }} 个镜像 · 最新
                {{ formatImageDate(group.latest.date) }}
              </span>
            </div>
          </v-expansion-panel-title>
          <v-expansion-panel-text>
            <div
              v-for="item in group.items"
              :key="item.link"
              class="mobile-image-row"
            >
              <div class="d-flex flex-wrap align-center justify-space-between ga-1">
                <v-chip
                  v-if="Object.keys(imagelabels.types).includes(item.type)"
                  :color="imagelabels.types[item.type].color"
                  size="x-small"
                >
                  {{ imagelabels.types[item.type].title }}
                </v-chip>
                <v-chip v-else size="x-small">{{ item.type }}</v-chip>
                <span class="text-caption">{{ formatFileSize(item.size) }}</span>
              </div>
              <div class="text-caption text-medium-emphasis file-name mt-1">
                {{ fileName(item) }}
              </div>
              <div class="d-flex flex-wrap align-center justify-space-between ga-1 mt-1">
                <span class="text-caption text-medium-emphasis">
                  {{ formatImageDate(item.date) }}
                </span>
                <div class="d-flex ga-1">
                  <v-btn
                    size="x-small"
                    color="primary"
                    variant="tonal"
                    prepend-icon="mdi-download"
                    :href="item.link"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    下载
                  </v-btn>
                  <v-btn
                    v-if="hasTestReport(item)"
                    size="x-small"
                    color="secondary"
                    variant="text"
                    :to="testReportLink(item)"
                  >
                    测试报告
                  </v-btn>
                </div>
              </div>
            </div>
          </v-expansion-panel-text>
        </v-expansion-panel>
      </v-expansion-panels>
      <v-empty-state
        v-else-if="!loading"
        title="没有匹配的镜像"
        text="请调整筛选条件或检查设备名。"
        icon="mdi-database-off-outline"
      />
    </div>

    <v-snackbar v-model="copySnackbar" timeout="1600" location="bottom">
      下载链接已复制
    </v-snackbar>
  </v-card>
</template>

<script setup lang="ts">
import imagelabels_r from "~/assets/image-labels.json";
import devicelist_r from "~/assets/devicelist.json";
import type { DeviceList, DeviceListFull } from "~/types/devicelist";
import type { SortItem } from "vuetify/lib/components/VDataTable/composables/sort.mjs";
import type { ImageInfo, ImageLabelList } from "~/types/image";
import {
  fileTypeFromName,
  fileNameFromUrl,
  formatDateTime,
  formatFileSize,
  formatImageDate,
} from "~/utils/format";

const devicelist: DeviceListFull = devicelist_r;
const imagelabels: ImageLabelList = imagelabels_r;

const testdocs = (
  await useAsyncData("image-list-testdocs", async () =>
    queryCollection("testdocs").select("path").all(),
  )
).data;

const installdocs = (
  await useAsyncData("image-list-installdocs", async () =>
    queryCollection("installdocs").select("path").all(),
  )
).data;

const testDocSlugs = computed(
  () =>
    new Set(
      (testdocs.value || []).map((doc) =>
        doc.path.replace(/^\/docs\/test\//, ""),
      ),
    ),
);

const installDocSlugs = computed(
  () =>
    new Set(
      (installdocs.value || []).map((doc) =>
        doc.path.replace(/^\/docs\/install\//, ""),
      ),
    ),
);

const headers = [
  { title: "设备", key: "data-table-group", sortable: false },
  { title: "镜像版本", value: "type" },
  { title: "镜像大小", value: "size" },
  { title: "发布日期", value: "date" },
  { title: "链接", value: "link", sortable: false },
];

const groupby: SortItem[] = [
  {
    key: "device",
    order: "asc",
  },
];

const sortby: Ref<SortItem[]> = ref([{ key: "date", order: "desc" }]);

const show_deprecated = ref(false);
const show_customized = ref(false);
const search = ref("");
const copySnackbar = ref(false);

const props = defineProps<{
  loading: boolean;
  items: ImageInfo[];
  arch: string;
  updatedAt?: Date | null;
}>();

const devices = computed<DeviceList>(() => devicelist[props.arch] ?? {});

const route = useRoute();
const router = useRouter();

const deviceFilter = computed(() => {
  const value = route.query.device;
  return Array.isArray(value) ? value[0] : value;
});

const deviceDescription = (device: string) =>
  devices.value[device]?.desc ||
  (device === "generic" ? "通用设备 / QEMU" : device);

const fileName = (item: ImageInfo) => fileNameFromUrl(item.link);

const fileType = (item: ImageInfo) => fileTypeFromName(fileName(item));

const visibleItems = computed(() => {
  const term = search.value.trim().toLowerCase();
  const device = deviceFilter.value;

  return props.items.filter((item) => {
    const info = devices.value[item.device];

    if (info?.hidden) return false;
    if (!show_deprecated.value && info?.replacedby) return false;
    if (!show_customized.value && info?.modified) return false;
    if (device && item.device !== device) return false;

    if (!term) return true;

    return [
      item.device,
      info?.desc,
      item.type,
      fileName(item),
      fileType(item),
    ]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(term));
  });
});

const groups = computed(() => {
  const grouped = new Map<string, ImageInfo[]>();

  for (const item of visibleItems.value) {
    const items = grouped.get(item.device) || [];
    items.push(item);
    grouped.set(item.device, items);
  }

  return [...grouped.entries()]
    .map(([key, items]) => {
      const sorted = [...items].sort((a, b) => b.date.localeCompare(a.date));
      return {
        key,
        description: deviceDescription(key),
        items: sorted,
        latest: sorted[0],
      };
    })
    .sort((a, b) => a.description.localeCompare(b.description, "zh-CN"));
});

const latestItem = (entries: Array<ImageInfo | { raw?: ImageInfo }>) => {
  const images = entries
    .map((entry) => ("raw" in entry && entry.raw ? entry.raw : entry))
    .filter((entry): entry is ImageInfo => Boolean(entry?.date && entry?.link));

  return images.reduce<ImageInfo | undefined>(
    (latest, item) => (!latest || item.date > latest.date ? item : latest),
    undefined,
  );
};

const latestType = (entries: Array<ImageInfo | { raw?: ImageInfo }>) =>
  latestItem(entries)?.type || "—";
const latestDate = (entries: Array<ImageInfo | { raw?: ImageInfo }>) =>
  latestItem(entries)?.date || "";
const latestLink = (entries: Array<ImageInfo | { raw?: ImageInfo }>) =>
  latestItem(entries)?.link || "";

const hasTestReport = (item: ImageInfo) =>
  testDocSlugs.value.has(fileName(item));

const testReportLink = (item: ImageInfo) =>
  `/docs/test/${fileName(item)}`;

const hasInstallDoc = (device: string) => installDocSlugs.value.has(device);

const clearDeviceFilter = () => {
  const query = { ...route.query };
  delete query.device;
  void router.replace({ query });
};

const sanitizeId = (value: string) =>
  value.replace(/[^a-zA-Z0-9_-]/g, "-");

const copyLink = async (link: string) => {
  try {
    await navigator.clipboard.writeText(link);
    copySnackbar.value = true;
  } catch {
    copySnackbar.value = false;
  }
};
</script>

<style scoped>
.image-search {
  min-width: 220px;
  max-width: 300px;
}

.image-table-scroll {
  overflow-x: auto;
}

.image-table-scroll :deep(.v-data-table) {
  min-width: 720px;
}

.group-cell {
  padding-top: 4px !important;
  padding-bottom: 4px !important;
}

.group-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 6px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.group-toggle:hover,
.group-toggle:focus-visible {
  background: rgba(var(--v-theme-primary), 0.08);
}

.file-name {
  max-width: 320px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mobile-image-row {
  padding: 10px 0;
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.mobile-image-row:last-child {
  border-bottom: 0;
}
</style>
