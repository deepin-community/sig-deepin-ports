<template>
  <v-card
    class="my-2 align-self-stretch blog-item"
    variant="outlined"
    color="primary"
    width="100%"
  >
    <v-card-item>
      <v-card-title class="blog-item__title">{{ post.title }}</v-card-title>
      <v-card-subtitle>
        {{ post.author || "deepin-ports SIG" }}
      </v-card-subtitle>
    </v-card-item>
    <v-card-text class="blog-item__summary text-medium-emphasis">
      {{ post.description }}
    </v-card-text>
    <v-card-actions class="flex-wrap ga-1">
      <v-chip variant="text" prepend-icon="mdi-calendar-outline">
        {{ formatDate(post.date) }}
      </v-chip>
      <v-chip
        v-for="tag in post.tags || []"
        :key="tag"
        size="x-small"
        color="secondary"
        variant="outlined"
      >
        {{ tag }}
      </v-chip>
      <v-spacer />
      <v-btn text :to="post.path" append-icon="mdi-arrow-right">
        阅读全文
      </v-btn>
    </v-card-actions>
  </v-card>
</template>

<script setup lang="ts">
import { formatDate } from "~/utils/format";

defineProps({
  post: { type: Object, required: true },
});
</script>

<style scoped>
.blog-item__title {
  color: rgb(var(--v-theme-primary));
  white-space: normal;
}

.blog-item__summary {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}
</style>
