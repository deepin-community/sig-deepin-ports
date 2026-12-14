<template>
  <div class="hidden-lg-and-up">
    <v-fab
      v-if="!showtoc"
      icon="mdi-list-box-outline"
      position="sticky"
      app
      appear
      location="bottom left"
      variant="outlined"
      aria-label="打开目录"
      @click="showtoc = true"
    />
    <v-navigation-drawer v-model="showtoc" temporary aria-label="文章目录">
      <v-list-item title="目录" prepend-icon="mdi-format-list-bulleted" />
      <v-divider />
      <TocList :toc="toc" @select="showtoc = false" />
    </v-navigation-drawer>
  </div>
</template>

<script setup lang="ts">
defineProps({
  toc: { type: Object, required: true },
});

const showtoc = ref(false);
</script>
