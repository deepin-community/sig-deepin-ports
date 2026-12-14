<template>
  <v-container class="main-content">
    <title-card
      :title="`deepin-ports 设备支持矩阵 (${archLabel})`"
      subtitle="所有已支持的设备列表"
      text="包含所有已支持的设备的详细信息的列表，方便查找。"
      icon="mdi-table"
    />

    <div class="d-flex flex-wrap align-center ga-3 mb-4">
      <ArchSwitcher
        :archs="matrixArchs"
        :current="arch"
        base-path="/matrix"
      />
      <v-spacer />
      <v-text-field
        v-model="query"
        label="筛选 SOC 或设备"
        placeholder="例如 JH7110、LicheePi"
        prepend-inner-icon="mdi-magnify"
        density="compact"
        variant="outlined"
        hide-details
        clearable
        class="matrix-search"
      />
      <v-checkbox
        v-model="showDeprecated"
        label="显示过时"
        density="compact"
        hide-details
      />
    </div>

    <div class="d-flex flex-wrap align-center ga-2 mb-4 text-caption">
      <v-chip size="small" color="primary" variant="tonal">
        {{ visibleDevices }} / {{ totalDevices }} 款设备
      </v-chip>
      <v-chip size="small" color="secondary" variant="tonal">主线内核</v-chip>
      <v-chip size="small" color="grey" variant="tonal">已过时</v-chip>
      <v-chip size="small" variant="outlined">独立镜像</v-chip>
      <span class="text-medium-emphasis">设备名可点击查看对应镜像</span>
    </div>

    <v-empty-state
      v-if="filteredCores.length === 0"
      title="没有匹配的设备"
      :text="cores.length === 0 ? '该架构暂时不存在设备支持矩阵数据。' : '请尝试更换关键词或显示过时设备。'"
      icon="mdi-table-off"
    />

    <template v-for="core in filteredCores" :key="core.core">
      <div class="d-flex flex-wrap align-center ga-2 mt-6 mb-2">
        <h2 class="text-h6 font-weight-medium mb-0">
          {{ core.core }} 系列
        </h2>
        <v-chip size="small" color="secondary" variant="tonal">
          {{ coreDeviceCount(core) }} 款设备
        </v-chip>
      </div>
      <v-row dense>
        <template v-for="soc in core.socs" :key="soc.soc">
          <v-col cols="12" sm="6" lg="4" xl="3" class="d-flex">
            <v-card
              class="my-0 flex-grow-1"
              variant="tonal"
              :color="soc.deprecated ? 'grey' : 'primary'"
            >
              <v-card-title class="d-flex flex-wrap align-center ga-2">
                <v-icon start icon="mdi-memory" />
                {{ soc.soc }}
                <v-chip
                  v-if="soc.n_cores"
                  :text="soc.n_cores + ' 核'"
                  size="small"
                />
                <v-chip
                  v-if="soc.deprecated"
                  text="已过时"
                  size="small"
                />
                <v-chip
                  v-if="
                    soc.kernels &&
                    (soc.kernels.includes('hwe') ||
                      soc.kernels.includes('rolling'))
                  "
                  text="主线内核"
                  size="small"
                  color="secondary"
                />
              </v-card-title>
              <v-card-text>
                <v-list class="mt-2" density="compact">
                  <v-list-item
                    v-if="soc.kernels"
                    variant="flat"
                    color="secondary"
                    prepend-icon="mdi-penguin"
                  >
                    <v-list-item-title>
                      内核：
                      <v-chip
                        v-for="kernel in soc.kernels"
                        :key="kernel"
                        size="small"
                        class="ml-2"
                        :text="kernel"
                      />
                    </v-list-item-title>
                  </v-list-item>
                  <v-list-item
                    v-if="soc.boot"
                    :title="'支持启动方式: ' + soc.boot"
                    variant="flat"
                    color="secondary"
                    prepend-icon="mdi-restart"
                  />
                  <v-list-item
                    v-if="soc.gpu"
                    :title="'内置 GPU: ' + soc.gpu"
                    variant="flat"
                    color="secondary"
                    prepend-icon="mdi-expansion-card"
                  />
                  <v-list-item
                    v-if="soc.extra"
                    :title="'附加仓库: ' + soc.extra"
                    variant="flat"
                    color="secondary"
                    prepend-icon="mdi-archive-plus"
                  />
                  <v-divider class="my-1" />
                  <v-list-group :value="`devices-${soc.soc}`">
                    <template #activator="{ props }">
                      <v-list-item v-bind="props">
                        <v-list-item-title>
                          支持设备列表
                          <v-chip
                            class="ml-2"
                            size="x-small"
                            :text="soc.devices.length.toString()"
                          />
                        </v-list-item-title>
                      </v-list-item>
                    </template>
                    <v-list-item
                      v-for="device in soc.devices"
                      :key="device.device"
                      :value="device.device"
                    >
                      <v-list-item-title>
                        <NuxtLink
                          :to="deviceLink(soc, device.device)"
                          class="device-link"
                        >
                          {{ device.device }}
                        </NuxtLink>
                        <v-chip
                          v-if="device.standalone"
                          class="ml-2"
                          size="small"
                          text="独立镜像"
                        />
                      </v-list-item-title>
                      <template #append>
                        <v-btn
                          v-if="hasInstallDoc(device.device)"
                          :to="`/docs/install/${device.device}`"
                          size="x-small"
                          variant="text"
                          color="success"
                          prepend-icon="mdi-file-document-outline"
                          @click.stop
                        >
                          指南
                        </v-btn>
                        <v-icon size="small" class="ml-1">
                          mdi-chevron-right
                        </v-icon>
                      </template>
                    </v-list-item>
                  </v-list-group>
                </v-list>
              </v-card-text>
              <v-card-actions v-if="soc.devices.length">
                <v-btn
                  :to="socLink(soc)"
                  size="small"
                  variant="text"
                  color="primary"
                  prepend-icon="mdi-download"
                >
                  查看镜像
                </v-btn>
                <v-spacer />
                <span class="text-caption text-medium-emphasis">
                  {{ soc.devices.length }} 款设备
                </span>
              </v-card-actions>
            </v-card>
          </v-col>
        </template>
      </v-row>
    </template>
  </v-container>
</template>

<script setup lang="ts">
import type { Matrix, MatrixCore, MatrixSoC } from "@/types/matrix";
import {
  ARCH_LABELS,
  SUPPORTED_ARCHS,
  isSupportedArch,
} from "~/utils/arch";

import matrix_items_json from "@/assets/matrix.json";
import { matrixDeviceHref, matrixSocHref } from "~/utils/device-links";

const matrix_items: Matrix = matrix_items_json;

const route = useRoute();

const arch = computed(() => {
  const value = Array.isArray(route.params.arch)
    ? route.params.arch[0]
    : route.params.arch;
  return value || "riscv64";
});

if (!isSupportedArch(arch.value)) {
  throw createError({
    statusCode: 404,
    statusMessage: "设备支持矩阵不存在",
    fatal: true,
  });
}

const archLabel = computed(
  () => ARCH_LABELS[arch.value as keyof typeof ARCH_LABELS] || arch.value,
);
const cores = computed(() => matrix_items[arch.value] ?? []);

const matrixArchs = computed(() =>
  [...SUPPORTED_ARCHS].filter((item) => matrix_items[item]?.length),
);

const { data: installdocs } = await useAsyncData(
  "matrix-install-docs",
  () => queryCollection("installdocs").select("path").all(),
);

const installDocSlugs = computed(
  () =>
    new Set(
      (installdocs.value || []).map((doc) =>
        doc.path.replace(/^\/docs\/install\//, ""),
      ),
    ),
);

const query = ref("");
const showDeprecated = ref(true);

const matchesSearch = (core: MatrixCore, soc: MatrixSoC) => {
  if (!showDeprecated.value && soc.deprecated) return false;

  const search = query.value.trim().toLowerCase();
  if (!search) return true;

  return [
    core.core,
    soc.soc,
    soc.gpu,
    soc.extra,
    ...(soc.kernels || []),
    ...soc.devices.map((device) => device.device),
  ]
    .filter(Boolean)
    .some((value) => String(value).toLowerCase().includes(search));
};

const filteredCores = computed(() =>
  cores.value
    .map((core) => ({
      ...core,
      socs: core.socs.filter((soc) => matchesSearch(core, soc)),
    }))
    .filter((core) => core.socs.length > 0),
);

const totalDevices = computed(() =>
  cores.value.reduce(
    (count, core) =>
      count + core.socs.reduce((socCount, soc) => socCount + soc.devices.length, 0),
    0,
  ),
);

const coreDeviceCount = (core: MatrixCore) =>
  core.socs.reduce((count, soc) => count + soc.devices.length, 0);

const visibleDevices = computed(() =>
  filteredCores.value.reduce(
    (count, core) =>
      count + core.socs.reduce((socCount, soc) => socCount + soc.devices.length, 0),
    0,
  ),
);

const deviceLink = (soc: MatrixSoC, device: string) =>
  matrixDeviceHref(arch.value, soc.soc, device);

const socLink = (soc: MatrixSoC) => matrixSocHref(arch.value, soc.soc);

const hasInstallDoc = (device: string) => installDocSlugs.value.has(device);

useSeoMeta({
  title: `设备支持矩阵 (${arch.value})`,
  description: `deepin-ports ${arch.value} 架构设备支持矩阵，可按 SOC 或设备名筛选。`,
});
definePageMeta({ title: "设备支持矩阵" });
</script>

<style scoped>
.main-content {
  max-width: 1400px;
}

.matrix-search {
  width: 100%;
  max-width: 320px;
}

.device-link {
  color: rgb(var(--v-theme-primary));
  text-decoration: none;
}

.device-link::before {
  content: none !important;
}

.device-link:hover {
  text-decoration: underline;
}
</style>
