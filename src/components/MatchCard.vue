<template>
  <div class="match-item-card" :class="{ 'is-played': match.played }">
    <!-- Header: Match label, status, and admin actions -->
    <div class="match-card-top">
      <div class="match-top-left">
        <span v-if="label" class="match-seq-title">{{ label }}</span>
        <el-tag
          :type="match.played ? 'success' : hasStarted ? 'warning' : 'info'"
          size="small"
          effect="plain"
          class="status-tag"
        >
          {{ match.played ? 'จบเกม' : hasStarted ? 'กำลังแข่ง' : 'ยังไม่แข่ง' }}
        </el-tag>
      </div>

      <div v-if="isAdmin" class="match-top-actions">
        <el-button
          v-if="!match.played && hasStarted"
          type="success"
          size="small"
          plain
          @click="$emit('finish-match', match.id)"
        >
          <el-icon><Check /></el-icon> จบเกม
        </el-button>

        <el-button
          v-if="match.played || hasStarted"
          type="danger"
          link
          size="small"
          @click="$emit('reset-match', match.id)"
        >
          <el-icon><RefreshRight /></el-icon> รีเซ็ต
        </el-button>

        <el-button
          v-if="deletable"
          type="danger"
          link
          size="small"
          @click="$emit('delete-match', match.id)"
        >
          <el-icon><Delete /></el-icon> ลบ
        </el-button>
      </div>
    </div>

    <!-- Row 1: Team Names (Full width, easy to read on mobile) -->
    <div class="match-teams-row">
      <div class="team-col home">
        <TeamBadge :name="homeTeam.name" :color="homeTeam.color" :truncate="false" />
      </div>
      <span class="vs-pill">VS</span>
      <div class="team-col away">
        <TeamBadge :name="awayTeam.name" :color="awayTeam.color" reverse :truncate="false" />
      </div>
    </div>

    <!-- Row 2: Touch-friendly Score Steppers -->
    <div class="match-scores-row">
      <ScoreStepper
        :score="match.homeScore"
        :editable="isAdmin"
        @adjust="$emit('adjust-score', match.id, 'home', $event)"
      />
      <span class="score-colon">:</span>
      <ScoreStepper
        :score="match.awayScore"
        :editable="isAdmin"
        @adjust="$emit('adjust-score', match.id, 'away', $event)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import TeamBadge from './common/TeamBadge.vue';
import ScoreStepper from './common/ScoreStepper.vue';
import type { Match, Team } from '../utils/parser';

const props = withDefaults(
  defineProps<{
    match: Match;
    homeTeam: Team;
    awayTeam: Team;
    label?: string;
    isAdmin?: boolean;
    deletable?: boolean;
  }>(),
  {
    label: '',
    isAdmin: false,
    deletable: false,
  }
);

defineEmits<{
  (e: 'adjust-score', matchId: number, side: 'home' | 'away', amount: number): void;
  (e: 'finish-match', matchId: number): void;
  (e: 'reset-match', matchId: number): void;
  (e: 'delete-match', matchId: number): void;
}>();

const hasStarted = computed(
  () => props.match.homeScore !== null || props.match.awayScore !== null
);
</script>

<style scoped>
.match-item-card {
  background: rgba(0, 0, 0, 0.015);
  border: 1px solid var(--border-color);
  border-radius: 14px;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  transition: border-color 0.2s ease, background-color 0.2s ease;
}

.dark-theme .match-item-card {
  background: rgba(255, 255, 255, 0.02);
}

.match-item-card.is-played {
  background: rgba(16, 185, 129, 0.04);
  border-color: rgba(16, 185, 129, 0.28);
}

.match-card-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.match-top-left,
.match-top-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.match-seq-title {
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--text-secondary);
}

.status-tag {
  font-size: 0.7rem;
}

.match-teams-row {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 10px;
}

.team-col {
  display: flex;
  min-width: 0;
}

.team-col.home {
  justify-content: flex-start;
}

.team-col.away {
  justify-content: flex-end;
}

.vs-pill {
  font-family: var(--display-font);
  font-size: 0.7rem;
  font-weight: 700;
  color: var(--text-muted);
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.12);
  letter-spacing: 0.06em;
}

.match-scores-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.score-colon {
  font-family: var(--display-font);
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--text-muted);
}
</style>
