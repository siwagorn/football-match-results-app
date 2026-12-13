<template>
  <el-dialog
    :model-value="visible"
    title="นำเข้ารายชื่อนักเตะจาก LINE"
    width="92%"
    style="max-width: 480px;"
    destroy-on-close
    @update:model-value="$emit('update:visible', $event)"
  >
    <p class="import-desc">
      วางรายชื่อที่คัดลอกมาจากห้องแชต LINE ระบบจะดึงรายชื่อแยกตามทีม 1-4 ให้อัตโนมัติ
    </p>
    <el-input
      v-model="text"
      type="textarea"
      :rows="10"
      placeholder="ทีม1 🥵🔴
1.
2.

ทีม2 ⚪️🖤
1.
2.

ทีม3 😈🔵
1.
2.

ทีม4 🟢🥦
1.
2."
    />
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="$emit('update:visible', false)">ยกเลิก</el-button>
        <el-button type="primary" :loading="loading" @click="confirm">
          ยืนยันนำเข้า
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';

const props = defineProps<{
  visible: boolean;
  loading?: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void;
  (e: 'submit', text: string): void;
}>();

const text = ref('');

watch(
  () => props.visible,
  (isOpen) => {
    if (!isOpen) text.value = '';
  }
);

const confirm = () => {
  emit('submit', text.value);
};
</script>

<style scoped>
.import-desc {
  margin: 0 0 10px;
  font-size: 0.82rem;
  color: var(--text-muted);
}
</style>
