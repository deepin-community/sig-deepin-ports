<template>
  <v-list
    density="compact"
    :items="toc.links"
    item-title="text"
    item-value="id"
    nav
    :opened="openedIds"
    open-strategy="multiple"
  >
    <template #header="{ props: itemProps }">
      <v-list-item
        v-bind="itemProps"
        :class="{ 'toc-list__item--active': activeId === itemProps.value }"
      />
    </template>
    <template #item="{ props: itemProps }">
      <v-list-item
        v-bind="itemProps"
        :class="{ 'toc-list__item--active': activeId === itemProps.value }"
        @click="select(String(itemProps.value))"
      />
    </template>
  </v-list>
</template>

<script setup lang="ts">
type TocLink = {
  id: string;
  text: string;
  children?: TocLink[];
};

const props = defineProps<{
  toc: { links: TocLink[] };
}>();

const emit = defineEmits<{ select: [id: string] }>();

const route = useRoute();
const router = useRouter();
const activeId = ref("");

const openedIds = computed(() => props.toc.links?.map((link) => link.id) || []);

const flattenLinks = (links: TocLink[] = []): TocLink[] =>
  links.flatMap((link) => [link, ...flattenLinks(link.children || [])]);

let frame = 0;

const updateActive = () => {
  frame = 0;

  const links = flattenLinks(props.toc.links);
  let current = "";

  for (const link of links) {
    const heading = document.getElementById(link.id);
    if (!heading) continue;

    if (heading.getBoundingClientRect().top <= 96) {
      current = link.id;
    } else if (current) {
      break;
    }
  }

  activeId.value = current || links[0]?.id || "";
};

const onScroll = () => {
  if (!frame) {
    frame = requestAnimationFrame(updateActive);
  }
};

const select = async (id: string) => {
  if (!id) return;

  const currentHash = decodeURIComponent(route.hash);
  if (currentHash !== `#${id}`) {
    await router.push({ hash: `#${id}` });
  }

  await nextTick();

  const heading = document.getElementById(id);
  if (heading) {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    heading.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    });
  }

  emit("select", id);
};

onMounted(() => {
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  updateActive();
});

onBeforeUnmount(() => {
  window.removeEventListener("scroll", onScroll);
  window.removeEventListener("resize", onScroll);
  if (frame) cancelAnimationFrame(frame);
});

watch(
  () => props.toc,
  () => nextTick(updateActive),
  { deep: true },
);

watch(
  () => route.hash,
  () => nextTick(updateActive),
);
</script>

<style scoped>
:deep(.toc-list__item--active) {
  color: rgb(var(--v-theme-primary)) !important;
  font-weight: 600;
}

:deep(.toc-list__item--active) .v-list-item__overlay {
  opacity: 0.08;
}
</style>
