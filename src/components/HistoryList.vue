<template>
  <div class="custom-card">
    <div class="history-header">
      <div>
        <h2 class="section-title">
          ประวัติการเล่น ({{ displayedSessions.length }}/{{ sessions.length }})
        </h2>
        <p class="section-desc">รายการสรุปผลคะแนนประจำสัปดาห์ทั้งหมด</p>
      </div>
      <el-button v-if="isAdmin" type="primary" size="default" @click="$emit('add-session')">
        <el-icon><Plus /></el-icon> เพิ่มสัปดาห์
      </el-button>
    </div>

    <!-- Mobile-friendly Filters Section -->
    <div v-if="sessions.length > 0" class="history-filters-box">
      <div class="filters-header">
        <span class="filters-title">
          <el-icon><Filter /></el-icon> ตัวกรองประวัติ
        </span>
        <el-button
          v-if="hasActiveFilters"
          type="warning"
          size="small"
          link
          @click="clearFilters"
        >
          <el-icon><Refresh /></el-icon> ล้างตัวกรอง
        </el-button>
      </div>

      <div class="filters-grid">
        <!-- Mobile-friendly separate date inputs (replaces wide daterange popup) -->
        <div class="filter-item">
          <span class="filter-item-label">ตั้งแต่วันที่</span>
          <input v-model="filterStartDate" type="date" class="mobile-date-input" />
        </div>

        <div class="filter-item">
          <span class="filter-item-label">ถึงวันที่</span>
          <input v-model="filterEndDate" type="date" class="mobile-date-input" />
        </div>

        <!-- Year Filter -->
        <div class="filter-item">
          <span class="filter-item-label">ปี (พ.ศ.)</span>
          <el-select v-model="filterYear" size="default" style="width: 100%">
            <el-option label="ทั้งหมด" value="all" />
            <el-option
              v-for="year in availableYears"
              :key="year"
              :label="parseInt(year, 10) + 543"
              :value="year"
            />
          </el-select>
        </div>

        <!-- Month Filter -->
        <div class="filter-item">
          <span class="filter-item-label">เดือน</span>
          <el-select v-model="filterMonth" size="default" style="width: 100%">
            <el-option label="ทั้งหมด" value="all" />
            <el-option
              v-for="m in thaiMonths"
              :key="m.value"
              :label="m.label"
              :value="m.value"
            />
          </el-select>
        </div>

        <!-- Limit Filter -->
        <div class="filter-item full-span">
          <span class="filter-item-label">จำนวนที่แสดง</span>
          <el-radio-group v-model="displayLimit" size="default" class="limit-radio-group">
            <el-radio-button :value="5">5 ล่าสุด</el-radio-button>
            <el-radio-button :value="10">10</el-radio-button>
            <el-radio-button :value="20">20</el-radio-button>
            <el-radio-button value="all">ทั้งหมด</el-radio-button>
          </el-radio-group>
        </div>
      </div>
    </div>

    <div v-if="sessions.length === 0" class="no-history">
      <el-empty description="ยังไม่มีประวัติการแข่ง" />
    </div>

    <div v-else-if="displayedSessions.length === 0" class="no-history">
      <el-empty description="ไม่พบประวัติการแข่งที่ตรงกับเงื่อนไขตัวกรอง" />
    </div>

    <div v-else class="sessions-timeline">
      <div
        v-for="session in displayedSessions"
        :key="session.id"
        class="session-card"
        :class="{ 'is-active': session.id === activeSessionId }"
      >
        <div class="session-card-header">
          <div class="session-meta">
            <div class="session-badges">
              <el-tag v-if="session.id === activeSessionId" size="small" effect="dark" type="success">
                กำลังใช้งาน
              </el-tag>
              <el-tag size="small" effect="plain" :type="session.matchMode === 'flexible' ? 'warning' : 'info'">
                {{ session.matchMode === 'flexible' ? 'อิสระ' : 'ตารางคงที่' }}
              </el-tag>
            </div>
            <h3 class="session-name">{{ session.name }}</h3>
            <span class="session-date font-numeric">{{ formatDate(session.date) }}</span>
          </div>

          <div class="session-actions">
            <el-button
              type="primary"
              size="default"
              plain
              @click="$emit('select-session', session.id)"
            >
              เปิดดู
            </el-button>
            <el-button
              v-if="isAdmin"
              size="default"
              plain
              @click="$emit('edit-session', session)"
            >
              <el-icon><Edit /></el-icon>
            </el-button>
            <el-button
              v-if="isAdmin"
              type="danger"
              size="default"
              link
              @click="confirmDelete(session)"
            >
              <el-icon><Delete /></el-icon>
            </el-button>
          </div>
        </div>

        <!-- Mini Standings Preview -->
        <div class="mini-standings">
          <div class="mini-standings-grid">
            <div
              v-for="(row, idx) in getSessionStandings(session)"
              :key="row.teamId"
              class="mini-standing-row"
            >
              <span class="mini-rank font-numeric">{{ idx + 1 }}.</span>
              <TeamBadge :name="row.name" :color="row.color" size="sm" style="flex: 1; min-width: 0;" />
              <span class="mini-team-points font-numeric font-bold">{{ row.points }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { ElMessageBox } from 'element-plus';
import TeamBadge from './common/TeamBadge.vue';
import type { GameSession, Team } from '../utils/parser';

const props = withDefaults(
  defineProps<{
    sessions: GameSession[];
    teams: Team[];
    activeSessionId: string;
    isAdmin?: boolean;
  }>(),
  {
    isAdmin: false,
  }
);

const emit = defineEmits<{
  (e: 'select-session', sessionId: string): void;
  (e: 'delete-session', sessionId: string): void;
  (e: 'add-session'): void;
  (e: 'edit-session', session: GameSession): void;
}>();

const filterYear = ref<string>('all');
const filterMonth = ref<string>('all');
const filterStartDate = ref<string>('');
const filterEndDate = ref<string>('');
const displayLimit = ref<number | 'all'>(5);

const availableYears = computed(() => {
  const years = new Set<string>();
  props.sessions.forEach((s) => {
    if (s.date) {
      const year = s.date.split('-')[0];
      if (year) years.add(year);
    }
  });
  return Array.from(years).sort((a, b) => b.localeCompare(a));
});

const thaiMonths = [
  { value: '01', label: 'มกราคม' },
  { value: '02', label: 'กุมภาพันธ์' },
  { value: '03', label: 'มีนาคม' },
  { value: '04', label: 'เมษายน' },
  { value: '05', label: 'พฤษภาคม' },
  { value: '06', label: 'มิถุนายน' },
  { value: '07', label: 'กรกฎาคม' },
  { value: '08', label: 'สิงหาคม' },
  { value: '09', label: 'กันยายน' },
  { value: '10', label: 'ตุลาคม' },
  { value: '11', label: 'พฤศจิกายน' },
  { value: '12', label: 'ธันวาคม' },
];

const sortedSessions = computed(() =>
  [...props.sessions].sort((a, b) => b.date.localeCompare(a.date))
);

const filteredSessions = computed(() => {
  return sortedSessions.value.filter((session) => {
    if (filterYear.value !== 'all' && session.date.split('-')[0] !== filterYear.value) {
      return false;
    }
    if (filterMonth.value !== 'all' && session.date.split('-')[1] !== filterMonth.value) {
      return false;
    }
    if (filterStartDate.value && session.date < filterStartDate.value) {
      return false;
    }
    if (filterEndDate.value && session.date > filterEndDate.value) {
      return false;
    }
    return true;
  });
});

const displayedSessions = computed(() => {
  if (displayLimit.value === 'all') return filteredSessions.value;
  return filteredSessions.value.slice(0, displayLimit.value);
});

const hasActiveFilters = computed(
  () =>
    filterYear.value !== 'all' ||
    filterMonth.value !== 'all' ||
    Boolean(filterStartDate.value) ||
    Boolean(filterEndDate.value)
);

const clearFilters = () => {
  filterYear.value = 'all';
  filterMonth.value = 'all';
  filterStartDate.value = '';
  filterEndDate.value = '';
};

const formatDate = (dateStr: string) => {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('th-TH', {
    year: '2-digit',
    month: 'short',
    day: 'numeric',
  });
};

const getSessionStandings = (session: GameSession) => {
  const list = props.teams.map((t) => ({
    teamId: t.id,
    name: t.name,
    color: t.color,
    points: 0,
    goalDiff: 0,
    goalsFor: 0,
  }));

  session.matches.forEach((m) => {
    if (!m.played || m.homeScore === null || m.awayScore === null) return;
    const homeRow = list.find((r) => r.teamId === m.homeTeamId);
    const awayRow = list.find((r) => r.teamId === m.awayTeamId);
    if (!homeRow || !awayRow) return;

    homeRow.goalsFor += m.homeScore;
    homeRow.goalDiff += m.homeScore - m.awayScore;
    awayRow.goalsFor += m.awayScore;
    awayRow.goalDiff += m.awayScore - m.homeScore;

    if (m.homeScore > m.awayScore) {
      homeRow.points += 3;
    } else if (m.homeScore < m.awayScore) {
      awayRow.points += 3;
    } else {
      homeRow.points += 1;
      awayRow.points += 1;
    }
  });

  list.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.goalDiff !== a.goalDiff) return b.goalDiff - a.goalDiff;
    if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
    return a.name.localeCompare(b.name);
  });

  return list;
};

const confirmDelete = (session: GameSession) => {
  ElMessageBox.confirm(
    `คุณต้องการลบข้อมูลของ "${session.name}" หรือไม่? ข้อมูลทั้งหมดของสัปดาห์นี้จะหายไปถาวร`,
    'ลบสัปดาห์การแข่งขัน',
    {
      confirmButtonText: 'ลบข้อมูล',
      cancelButtonText: 'ยกเลิก',
      type: 'warning',
      confirmButtonClass: 'el-button--danger',
    }
  )
    .then(() => {
      emit('delete-session', session.id);
    })
    .catch(() => {});
};
</script>

<style scoped>
.history-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 16px;
}

.section-title {
  font-size: 1.15rem;
  margin-bottom: 2px;
}

.section-desc {
  font-size: 0.8rem;
  color: var(--text-muted);
  margin: 0;
}

.no-history {
  padding: 28px 0;
}

.sessions-timeline {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.session-card {
  border: 1px solid var(--border-color);
  background: rgba(0, 0, 0, 0.015);
  border-radius: 12px;
  padding: 14px;
}

.dark-theme .session-card {
  background: rgba(255, 255, 255, 0.015);
}

.session-card.is-active {
  border-color: var(--accent);
  background: rgba(22, 163, 74, 0.04);
}

.session-card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
  margin-bottom: 10px;
  padding-bottom: 10px;
  border-bottom: 1px dashed var(--border-color);
}

.session-meta {
  min-width: 0;
}

.session-badges {
  display: flex;
  gap: 6px;
  margin-bottom: 4px;
}

.session-name {
  font-size: 0.98rem;
  font-weight: 700;
  margin-bottom: 2px;
}

.session-date {
  font-size: 0.78rem;
  color: var(--text-muted);
}

.session-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.mini-standings-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px 14px;
}

.mini-standing-row {
  display: flex;
  align-items: center;
  font-size: 0.82rem;
  gap: 6px;
  min-width: 0;
}

.mini-rank {
  font-weight: 700;
  color: var(--text-muted);
  width: 16px;
}

.mini-team-points {
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
}

.font-numeric {
  font-family: var(--display-font);
}

.font-bold {
  font-weight: 700;
}

/* Mobile-friendly Filters */
.history-filters-box {
  background: rgba(0, 0, 0, 0.02);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  padding: 12px;
  margin-bottom: 16px;
}

.dark-theme .history-filters-box {
  background: rgba(255, 255, 255, 0.02);
}

.filters-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  border-bottom: 1px solid var(--border-color);
  padding-bottom: 6px;
}

.filters-title {
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--text-secondary);
  display: flex;
  align-items: center;
  gap: 6px;
}

.filters-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}

.filter-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.filter-item.full-span {
  grid-column: span 2;
}

.filter-item-label {
  font-size: 0.76rem;
  font-weight: 500;
  color: var(--text-secondary);
}

.mobile-date-input {
  width: 100%;
  min-height: 36px;
  padding: 6px 10px;
  border-radius: 6px;
  border: 1px solid var(--border-color);
  background: var(--card-bg);
  color: var(--text-primary);
  font-family: var(--sans-font);
  font-size: 0.85rem;
  box-sizing: border-box;
}

.limit-radio-group {
  display: flex;
  width: 100%;
}

:deep(.limit-radio-group .el-radio-button) {
  flex: 1;
}

:deep(.limit-radio-group .el-radio-button__inner) {
  width: 100%;
  padding: 8px 4px;
  font-size: 0.8rem;
}
</style>
