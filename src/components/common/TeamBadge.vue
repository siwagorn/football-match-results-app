<template>
  <span class="team-badge" :class="[`size-${size}`, { 'is-reverse': reverse }]">
    <span class="team-badge-dot" :style="{ backgroundColor: color }"></span>
    <span class="team-badge-name" :class="{ 'is-truncated': truncate }">{{ name }}</span>
  </span>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    name: string;
    color: string;
    size?: 'sm' | 'md';
    reverse?: boolean;
    truncate?: boolean;
  }>(),
  {
    size: 'md',
    reverse: false,
    truncate: true,
  }
);
</script>

<style scoped>
.team-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  max-width: 100%;
}

.team-badge.is-reverse {
  flex-direction: row-reverse;
  text-align: right;
}

.team-badge-dot {
  border-radius: 50%;
  flex-shrink: 0;
  border: 1px solid rgba(255, 255, 255, 0.15);
}

.size-sm .team-badge-dot {
  width: 8px;
  height: 8px;
}

.size-md .team-badge-dot {
  width: 10px;
  height: 10px;
}

.team-badge-name {
  font-weight: 600;
  line-height: 1.25;
}

.size-sm .team-badge-name {
  font-size: 0.82rem;
}

.size-md .team-badge-name {
  font-size: 0.92rem;
}

.is-truncated {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
