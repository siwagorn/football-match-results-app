<template>
  <div>
    <!-- Matchday Scoreboard Strip -->
    <div class="scoreboard-strip">
      <div class="strip-cell">
        <span class="strip-label">
          แข่งแล้ว ({{ standingViewType === 'weekly' ? 'สัปดาห์นี้' : standingViewType === 'monthly' ? 'เดือนนี้' : 'สะสม' }})
        </span>
        <span class="strip-value font-numeric">
          {{ playedMatchesCount }}<span class="strip-unit"> / {{ totalMatchesCount }}</span>
        </span>
        <div v-if="totalMatchesCount > 0" class="strip-progress">
          <div
            class="strip-progress-bar"
            :style="{ width: `${Math.round((playedMatchesCount / totalMatchesCount) * 100)}%` }"
          ></div>
        </div>
      </div>

      <div class="strip-cell">
        <span class="strip-label">ประตูรวม</span>
        <span class="strip-value font-numeric">{{ totalGoals }}</span>
        <span class="strip-sub">เฉลี่ย {{ averageGoals }} / เกม</span>
      </div>

      <div v-if="leadingTeam" class="strip-cell strip-leader" :style="{ '--team-color': leadingTeam.color }">
        <span class="strip-label">จ่าฝูง</span>
        <div class="strip-leader-name">
          <TeamBadge :name="leadingTeam.name" :color="leadingTeam.color" />
        </div>
        <span class="strip-sub font-numeric">
          {{ leadingTeam.points }} แต้ม (GD {{ leadingTeam.goalDiff > 0 ? '+' + leadingTeam.goalDiff : leadingTeam.goalDiff }})
        </span>
      </div>
    </div>

    <!-- Standings Filter Controls -->
    <div class="standings-filters custom-card">
      <div class="filter-row-between">
        <el-radio-group v-model="standingViewType" size="default" class="view-mode-group">
          <el-radio-button value="weekly">รายสัปดาห์</el-radio-button>
          <el-radio-button value="monthly">รายเดือน</el-radio-button>
          <el-radio-button value="alltime">สะสมทั้งหมด</el-radio-button>
        </el-radio-group>

        <el-button type="primary" size="default" @click="openShareDialog">
          <el-icon><Share /></el-icon> แชร์ผล
        </el-button>
      </div>

      <div v-if="standingViewType === 'weekly'" class="filter-row sub-row">
        <span class="filter-label">สัปดาห์:</span>
        <SessionSelect
          :model-value="activeSessionId"
          :sessions="sessions"
          width="100%"
          @update:modelValue="setActiveSession($event, false)"
        />
      </div>

      <div v-else-if="standingViewType === 'monthly'" class="filter-row sub-row">
        <span class="filter-label">เดือน:</span>
        <el-select v-model="selectedMonth" size="default" style="width: 100%;">
          <el-option
            v-for="m in availableMonths"
            :key="m"
            :label="formatMonthThai(m)"
            :value="m"
          />
        </el-select>
      </div>
    </div>

    <StandingsTable
      :standings="standings"
      :view-type="standingViewType"
      :session-name="activeSessionName"
      :selected-month-label="selectedMonthLabel"
      :team-players="activeSession?.teamPlayers"
      :is-admin="isAdmin"
      @import-roster="importDialogVisible = true"
    />

    <!-- Share Dialog -->
    <el-dialog
      v-model="shareDialogVisible"
      title="แชร์ตารางคะแนน"
      width="92%"
      style="max-width: 480px;"
      destroy-on-close
    >
      <div class="share-stack">
        <div>
          <span class="share-label">1. คัดลอกข้อความส่งเข้าห้องแชต</span>
          <el-input v-model="shareText" type="textarea" :rows="8" readonly />
          <el-button type="primary" style="margin-top: 8px; width: 100%;" @click="copyShareText">
            <el-icon><CopyDocument /></el-icon> คัดลอกข้อความสรุปคะแนน
          </el-button>
        </div>

        <div class="share-divider">
          <span class="share-label">2. บันทึกรูปภาพตารางคะแนน</span>
          <el-button
            type="success"
            style="width: 100%;"
            :loading="isLoading"
            @click="downloadStandingsImage"
          >
            <el-icon><Download /></el-icon> ดาวน์โหลดรูปภาพ PNG
          </el-button>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { ElMessage } from 'element-plus';
import html2canvas from 'html2canvas';
import StandingsTable from '../components/StandingsTable.vue';
import TeamBadge from '../components/common/TeamBadge.vue';
import SessionSelect from '../components/common/SessionSelect.vue';
import { formatMonthThai, useFootballApp } from '../composables/useFootballApp';
import { generateMonthlyShareText, generateWeeklyShareText } from '../utils/parser';

const {
  isDark,
  sessions,
  activeSessionId,
  activeSession,
  activeSessionName,
  standingViewType,
  selectedMonth,
  availableMonths,
  selectedMonthLabel,
  isAdmin,
  isLoading,
  importDialogVisible,
  standings,
  playedMatchesCount,
  totalMatchesCount,
  totalGoals,
  averageGoals,
  leadingTeam,
  setActiveSession,
} = useFootballApp();

const shareDialogVisible = ref(false);
const shareText = ref('');

const openShareDialog = () => {
  if (standingViewType.value === 'weekly') {
    if (!activeSession.value) return;
    shareText.value = generateWeeklyShareText(activeSession.value, standings.value);
  } else {
    const label = standingViewType.value === 'monthly' ? selectedMonthLabel.value : 'ทั้งหมด (All-time)';
    shareText.value = generateMonthlyShareText(label, standings.value);
  }
  shareDialogVisible.value = true;
};

const copyShareText = () => {
  navigator.clipboard.writeText(shareText.value);
  ElMessage.success('คัดลอกข้อความสรุปคะแนนไปยังคลิปบอร์ดแล้ว!');
};

const downloadStandingsImage = async () => {
  const element = document.getElementById('standings-table-card');
  if (!element) {
    ElMessage.error('ไม่พบตารางคะแนนสำหรับส่งออกภาพ');
    return;
  }
  isLoading.value = true;
  try {
    const canvas = await html2canvas(element, {
      backgroundColor: isDark.value ? '#141a23' : '#ffffff',
      scale: 2,
      logging: false,
      useCORS: true,
    });
    const link = document.createElement('a');
    link.download = `ตารางคะแนน_${standingViewType.value}_${new Date().toISOString().slice(0, 10)}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    ElMessage.success('ดาวน์โหลดรูปภาพตารางคะแนนสำเร็จ!');
  } catch (err) {
    console.error(err);
    ElMessage.error('ไม่สามารถสร้างรูปภาพได้');
  } finally {
    isLoading.value = false;
  }
};
</script>

<style scoped>
.scoreboard-strip {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
  margin-bottom: 12px;
}

@media (min-width: 480px) {
  .scoreboard-strip {
    grid-template-columns: repeat(3, 1fr);
  }
}

.strip-cell {
  background: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.strip-leader {
  grid-column: span 2;
  border-left: 3px solid var(--team-color, var(--accent));
}

@media (min-width: 480px) {
  .strip-leader {
    grid-column: span 1;
  }
}

.strip-label {
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--text-muted);
}

.strip-value {
  font-family: var(--display-font);
  font-size: 1.4rem;
  font-weight: 700;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}

.strip-unit {
  font-size: 0.85rem;
  color: var(--text-muted);
  font-weight: 500;
}

.strip-sub {
  font-size: 0.75rem;
  color: var(--text-secondary);
}

.strip-leader-name {
  margin: 2px 0;
}

.strip-progress {
  height: 4px;
  border-radius: 999px;
  background: var(--border-color);
  overflow: hidden;
  margin-top: 4px;
}

.strip-progress-bar {
  height: 100%;
  background: var(--accent);
  transition: width 0.25s ease;
}

.standings-filters {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px 14px;
  margin-bottom: 12px;
}

.filter-row-between {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.view-mode-group {
  flex: 1;
}

.sub-row {
  display: flex;
  align-items: center;
  gap: 10px;
  border-top: 1px dashed var(--border-color);
  padding-top: 10px;
}

.filter-label {
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--text-secondary);
  white-space: nowrap;
}

.share-stack {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.share-label {
  display: block;
  font-size: 0.85rem;
  font-weight: 600;
  margin-bottom: 8px;
}

.share-divider {
  border-top: 1px solid var(--border-color);
  padding-top: 16px;
}
</style>
