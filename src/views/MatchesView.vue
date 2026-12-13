<template>
  <div>
    <!-- Active Session Control Bar -->
    <div class="session-bar custom-card">
      <div class="session-bar-top">
        <div class="session-select-wrap">
          <span class="session-label">สัปดาห์:</span>
          <SessionSelect
            :model-value="activeSessionId"
            :sessions="sessions"
            width="100%"
            @update:modelValue="setActiveSession($event, false)"
          />
        </div>

        <div v-if="isAdmin" class="session-bar-actions">
          <el-button
            v-if="activeSession"
            size="small"
            plain
            @click="openEditSessionDialog(activeSession)"
          >
            <el-icon><Edit /></el-icon> แก้ไขสัปดาห์
          </el-button>
          <el-button type="primary" size="small" plain @click="openNewSessionDialog">
            <el-icon><Plus /></el-icon> เพิ่มสัปดาห์
          </el-button>
          <el-button type="success" size="small" plain @click="importDialogVisible = true">
            <el-icon><Upload /></el-icon> รายชื่อ LINE
          </el-button>
        </div>
      </div>
    </div>

    <MatchList
      :matches="activeSessionMatches"
      :teams="teams"
      :match-mode="activeSession?.matchMode || 'fixed'"
      :is-admin="isAdmin"
      @update-score="updateScore"
      @reset-match="resetMatch"
      @shuffle-matches="shuffleMatches"
      @add-match="addMatch"
      @delete-match="deleteMatch"
    />
  </div>
</template>

<script setup lang="ts">
import MatchList from '../components/MatchList.vue';
import SessionSelect from '../components/common/SessionSelect.vue';
import { useFootballApp } from '../composables/useFootballApp';

const {
  teams,
  sessions,
  activeSessionId,
  activeSession,
  activeSessionMatches,
  isAdmin,
  importDialogVisible,
  setActiveSession,
  openNewSessionDialog,
  openEditSessionDialog,
  updateScore,
  resetMatch,
  shuffleMatches,
  addMatch,
  deleteMatch,
} = useFootballApp();
</script>

<style scoped>
.session-bar {
  padding: 12px 14px;
  margin-bottom: 12px;
}

.session-bar-top {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.session-select-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
}

.session-label {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--text-secondary);
  white-space: nowrap;
}

.session-bar-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
</style>
