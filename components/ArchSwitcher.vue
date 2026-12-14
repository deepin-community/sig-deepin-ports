<template>
  <v-btn-group
    class="arch-switcher"
    variant="tonal"
    divided
    density="comfortable"
  >
    <v-btn
      v-for="item in archs"
      :key="item"
      :to="`${basePath}/${item}`"
      :color="item === current ? 'primary' : undefined"
      :variant="item === current ? 'flat' : 'text'"
      :aria-current="item === current ? 'page' : undefined"
      size="small"
    >
      {{ ARCH_LABELS[item as keyof typeof ARCH_LABELS] || item }}
    </v-btn>
  </v-btn-group>
</template>

<script setup lang="ts">
import { ARCH_LABELS } from "~/utils/arch";

defineProps<{
  archs: string[];
  current: string;
  basePath: string;
}>();
</script>
