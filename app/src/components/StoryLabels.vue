<template>
  <div v-if="mood || tags?.length" class="labels">
    <span v-if="mood" class="mood">Humeur · {{ mood }}</span>
    <span v-for="tag in tags" :key="tag" class="tag">#{{ tag }}</span>
  </div>
</template>
<script setup lang="ts">
defineProps<{ mood?: string; tags?: string[] }>();
</script>
<style scoped>
.labels { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px; margin-top: 8px; font-size: .8rem; }
.mood { color: var(--mw-text-muted); }
.tag { padding: 2px 8px; border-radius: 12px; background: var(--mw-primary-soft); color: var(--mw-primary-strong); overflow-wrap: anywhere; }
</style>
