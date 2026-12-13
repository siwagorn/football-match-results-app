<template>
  <el-dialog
    :model-value="visible"
    :title="editingSession ? 'แก้ไขสัปดาห์การแข่งขัน' : 'สร้างสัปดาห์การแข่งขันใหม่'"
    width="92%"
    style="max-width: 480px;"
    destroy-on-close
    @update:model-value="$emit('update:visible', $event)"
  >
    <div class="session-form">
      <div class="form-field">
        <label class="field-label">ชื่อสัปดาห์</label>
        <el-input v-model="name" size="large" placeholder="เช่น สัปดาห์ที่ 2" />
      </div>

      <div class="form-field">
        <label class="field-label">วันที่เตะ</label>
        <input v-model="date" type="date" class="native-date-input" />
      </div>

      <div class="form-field">
        <label class="field-label">รูปแบบการแข่งขัน</label>
        <el-radio-group v-model="matchMode" class="mode-radio-group" :disabled="hasPlayedMatches">
          <el-radio-button value="fixed">ตารางคงที่ (12 นัด)</el-radio-button>
          <el-radio-button value="flexible">อิสระ / ชนะอยู่ต่อ</el-radio-button>
        </el-radio-group>
        <p class="field-hint">
          <template v-if="hasPlayedMatches">
            * ไม่สามารถเปลี่ยนรูปแบบได้เนื่องจากสัปดาห์นี้มีแมตช์ที่เล่นไปแล้ว
          </template>
          <template v-else-if="matchMode === 'fixed'">
            * สร้างตารางพบกันหมด 4 ทีมล่วงหน้า 12 แมตช์ (เลก 1 และเลก 2) อัตโนมัติ
          </template>
          <template v-else>
            * ไม่มีตารางล่วงหน้า แอดมินเพิ่มคู่เตะทีละนัดและใช้ปุ่ม "ผู้ชนะอยู่ต่อ" ได้อิสระ
          </template>
        </p>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="$emit('update:visible', false)">ยกเลิก</el-button>
        <el-button type="primary" @click="submit">
          {{ editingSession ? 'บันทึกการแก้ไข' : 'ยืนยันสร้าง' }}
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import type { GameSession } from '../utils/parser';

const props = defineProps<{
  visible: boolean;
  editingSession: GameSession | null;
  nextSessionNumber: number;
}>();

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void;
  (e: 'submit', payload: { name: string; date: string; matchMode: 'fixed' | 'flexible' }): void;
}>();

const name = ref('');
const date = ref('');
const matchMode = ref<'fixed' | 'flexible'>('fixed');

const hasPlayedMatches = computed(
  () => Boolean(props.editingSession?.matches.some((m) => m.played))
);

watch(
  () => props.visible,
  (isOpen) => {
    if (!isOpen) return;
    if (props.editingSession) {
      name.value = props.editingSession.name;
      date.value = props.editingSession.date;
      matchMode.value = props.editingSession.matchMode || 'fixed';
    } else {
      name.value = `สัปดาห์ที่ ${props.nextSessionNumber}`;
      date.value = new Date().toISOString().slice(0, 10);
      matchMode.value = 'fixed';
    }
  }
);

const submit = () => {
  emit('submit', {
    name: name.value,
    date: date.value,
    matchMode: matchMode.value,
  });
};
</script>

<style scoped>
.session-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.form-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field-label {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--text-secondary);
}

.native-date-input {
  width: 100%;
  min-height: 40px;
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid var(--border-color);
  background: var(--bg-color);
  color: var(--text-primary);
  font-family: var(--sans-font);
  font-size: 0.95rem;
  box-sizing: border-box;
}

.mode-radio-group {
  display: flex;
  width: 100%;
}

:deep(.mode-radio-group .el-radio-button) {
  flex: 1;
}

:deep(.mode-radio-group .el-radio-button__inner) {
  width: 100%;
}

.field-hint {
  margin: 2px 0 0;
  font-size: 0.75rem;
  color: var(--text-muted);
  line-height: 1.4;
}
</style>
