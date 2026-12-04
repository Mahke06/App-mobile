<template>
  <div role="status" aria-label="Chargement en cours">
    <div v-for="n in count" :key="n" class="placeholder" aria-hidden="true">
      <i class="avatar"></i>
      <div class="lines"><i></i><i></i><i></i></div>
    </div>
  </div>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ count?: number }>(), { count: 1 });
</script>

<style scoped>
.placeholder { display: flex; gap: 12px; margin: 10px 0; padding: 16px; border: 1px solid var(--mw-border); border-radius: var(--mw-radius); background: var(--mw-surface); }
.placeholder i { display: block; background: var(--mw-surface-muted); }
.avatar { width: 38px; height: 38px; border-radius: 50%; }
.lines { flex: 1; display: grid; gap: 9px; }
.lines i { height: 12px; border-radius: 6px; }
.lines i:first-child { width: 34%; }
.lines i:last-child { width: 68%; }
@media (prefers-reduced-motion: no-preference) {
  .lines, .avatar { animation: pulse 1.3s ease-in-out infinite alternate; }
  @keyframes pulse { to { opacity: .45; } }
}
</style>
