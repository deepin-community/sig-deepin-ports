<template>
  <v-app>
    <NavBar />
    <v-main>
      <v-container class="main-content my-6">
        <div class="d-flex flex-column align-center">
          <v-empty-state icon="mdi-alert-circle-outline">
            <template #headline>
              <div class="text-h4">
                {{ error.statusCode || 500 }}
              </div>
            </template>

            <template #title>
              <div class="text-h6">
                {{ statusMessage }}
              </div>
            </template>

            <template #text>
              <div v-if="error.data" class="text-medium-emphasis text-caption">
                {{ error.data }}
              </div>
            </template>
            <template #actions>
              <div class="d-flex flex-wrap justify-center ga-2 mt-8">
                <v-btn variant="outlined" to="/">返回主页</v-btn>
                <v-btn variant="text" to="/docs">查看文档</v-btn>
              </div>
            </template>
          </v-empty-state>
        </div>
      </v-container>
    </v-main>
    <BackToTop />
    <FooterBar />
  </v-app>
</template>

<script setup lang="ts">
import type { NuxtError } from "#app";

useSeoMeta({
  title: "错误页",
});

const props = defineProps({
  error: {
    type: Object as () => NuxtError,
    default: () => ({
      statusCode: 500,
      statusMessage: "Internal Server Error",
    }),
  },
});

const statusMessage = computed(() => {
  if (props.error.statusCode === 404) return "页面不存在";
  if (props.error.statusCode === 500) return "服务器错误";
  return props.error.statusMessage || "发生未知错误";
});
</script>

<style>
html {
  overflow-y: auto !important;
}

.main-content {
  max-width: 900px;
}

a:not([class*="v"])::before {
  font-family: "Material Design Icons";
  content: "\F0339 ";
}
</style>
