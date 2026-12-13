<template>
  <el-select
    :model-value="modelValue"
    size="small"
    :style="{ width }"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <el-option
      v-for="session in sessions"
      :key="session.id"
      :label="session.name"
      :value="session.id"
    />
  </el-select>
</template>

<script setup lang="ts">
import type { GameSession } from '../../utils/parser';

withDefaults(
  defineProps<{
    modelValue: string;
    sessions: GameSession[];
    width?: string;
  }>(),
  {
    width: '150px',
  }
);

defineEmits<{
  (e: 'update:modelValue', value: string): void;
}>();
</script>
