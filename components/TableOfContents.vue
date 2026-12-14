<template>
  <v-card class="toc-card" width="100%" variant="plain">
    <v-list-item title="目录" prepend-icon="mdi-format-list-bulleted" />
    <v-divider />
    <TocList :toc="toc" />
  </v-card>
</template>

<script setup lang="ts">
defineProps({
  toc: { type: Object, required: true },
});
</script>

<style scoped>
.toc-card {
  position: sticky;
  top: calc(var(--v-layout-top, 64px) + 12px);
  height: calc(100vh - var(--v-layout-top, 64px) - 24px);
  overflow-y: auto;
  scrollbar-gutter: stable;
}
</style>
