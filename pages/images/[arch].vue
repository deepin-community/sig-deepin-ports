<template>
  <v-container class="my-6">
    <div class="d-flex flex-wrap align-center ga-3 mb-4">
      <ArchSwitcher
        :archs="archs"
        :current="arch"
        base-path="/images"
      />
      <v-spacer />
      <span v-if="items.length" class="text-caption text-medium-emphasis">
        {{ items.length }} 个镜像 · {{ deviceCount }} 个设备
      </span>
      <v-btn
        variant="text"
        size="small"
        prepend-icon="mdi-folder-open-outline"
        href="https://ci.deepin.com/repo/deepin/deepin-ports/cdimage/"
        target="_blank"
        rel="noopener noreferrer"
      >
        浏览镜像目录
      </v-btn>
    </div>

    <v-alert
      v-if="arch === 'riscv64'"
      title="RISC-V 架构目前仍在预览（Preview）阶段"
      text="请注意，RISC-V 架构的镜像仍在预览阶段，可能存在不稳定性和不完整性。"
      type="warning"
      variant="tonal"
      class="mb-4"
      rounded="lg"
    />
    <v-alert
      title="社区支持声明"
      type="info"
      variant="tonal"
      class="mb-4"
      rounded="lg"
    >
      deepin 镜像仅提供社区级别的基本技术支持，如需定制开发，请：
      <ul>
        <li>
          1. <a href="mailto:support@deepin.org">联系我们</a> 咨询 deepin
          的商务合作。
        </li>
        <li>
          2. 咨询我们的下游商业发行版「<a href="https://www.chinauos.com"
            >统信 UOS</a
          >」，客服热线 400-8588-488。
        </li>
      </ul>
    </v-alert>
    <v-alert
      title="默认密码"
      type="info"
      variant="tonal"
      class="mb-4"
      rounded="lg"
    >
      带安装器的桌面镜像(<code>liveimage-desktop</code>)默认不创建用户，请自行通过图形界面安装器创建。root
      用户的默认密码为 <code>deepin</code>。
    </v-alert>
    <v-alert
      v-if="error"
      title="镜像列表加载失败"
      :text="error"
      type="error"
      variant="tonal"
      class="mb-4"
      rounded="lg"
    >
      <template #append>
        <v-btn
          color="error"
          variant="text"
          prepend-icon="mdi-refresh"
          @click="fetchImages"
        >
          重试
        </v-btn>
      </template>
    </v-alert>
    <v-empty-state
      v-if="!loading && !error && items.length === 0"
      title="镜像不存在"
      text="该架构下暂时不存在可下载的镜像。"
      icon="mdi-database-off-outline"
    />
    <ImageList
      v-else-if="!error"
      :loading="loading"
      :items="items"
      :arch="arch"
      :updated-at="updatedAt"
    />
  </v-container>
</template>

<script setup lang="ts">
import { ref } from "vue";
import type { ImageInfo } from "~/types/image";
import { fetchimglist } from "~/utils/fetch";
import {
  ARCH_LABELS,
  SUPPORTED_ARCHS,
  isSupportedArch,
} from "~/utils/arch";

const { params } = useRoute();

const rawArch = Array.isArray(params.arch) ? params.arch[0] : params.arch;

if (!isSupportedArch(rawArch)) {
  throw createError({
    statusCode: 404,
    statusMessage: "镜像架构不存在",
    fatal: true,
  });
}

const arch = rawArch;
const archLabel = ARCH_LABELS[arch];
const archs = [...SUPPORTED_ARCHS];

const items: Ref<ImageInfo[]> = ref([]);
const loading = ref(true);
const error = ref("");
const updatedAt = ref<Date | null>(null);

const deviceCount = computed(
  () => new Set(items.value.map((item) => item.device)).size,
);

const fetchImages = async () => {
  loading.value = true;
  error.value = "";
  items.value = [];

  try {
    items.value = await fetchimglist(arch);
    updatedAt.value = new Date();
  } catch (e) {
    error.value =
      e instanceof Error ? e.message : "镜像列表加载失败，请稍后重试。";
  } finally {
    loading.value = false;
  }
};

onMounted(fetchImages);

useSeoMeta({
  title: `${archLabel} 镜像列表`,
  description: `deepin-ports ${archLabel} 架构镜像列表，提供可下载的镜像。`,
});
definePageMeta({ title: "镜像列表" });
</script>
