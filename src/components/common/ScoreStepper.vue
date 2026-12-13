<template>
  <div class="score-stepper">
    <button
      v-if="editable"
      type="button"
      class="stepper-btn stepper-minus"
      :disabled="score !== null && score <= 0"
      aria-label="ลดคะแนน"
      @click="$emit('adjust', -1)"
    >
      <el-icon><Minus /></el-icon>
    </button>

    <span class="stepper-value font-numeric" :class="{ 'is-empty': score === null }">
      {{ score !== null ? score : '-' }}
    </span>

    <button
      v-if="editable"
      type="button"
      class="stepper-btn stepper-plus"
      aria-label="เพิ่มคะแนน"
      @click="$emit('adjust', 1)"
    >
      <el-icon><Plus /></el-icon>
    </button>
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    score: number | null;
    editable?: boolean;
  }>(),
  {
    editable: false,
  }
);

defineEmits<{
  (e: 'adjust', delta: number): void;
}>();
</script>

<style scoped>
.score-stepper {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: rgba(0, 0, 0, 0.04);
  border: 1px solid var(--border-color);
  border-radius: 999px;
  padding: 4px 6px;
}

.dark-theme .score-stepper {
  background: rgba(255, 255, 255, 0.04);
}

.stepper-btn {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  border: 1px solid var(--border-color);
  background: var(--card-bg);
  color: var(--text-primary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font-size: 0.9rem;
  transition: transform 0.1s ease, background-color 0.15s ease;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
}

.stepper-btn:active:not(:disabled) {
  transform: scale(0.92);
}

.stepper-plus {
  background: var(--accent-soft);
  border-color: var(--accent);
  color: var(--accent);
}

.stepper-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.stepper-value {
  font-family: var(--display-font);
  font-size: 1.35rem;
  font-weight: 700;
  min-width: 26px;
  text-align: center;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
}

.stepper-value.is-empty {
  color: var(--text-muted);
}
</style>
