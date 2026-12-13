<template>
  <div class="custom-card">
    <div class="match-list-header">
      <h2 class="section-title">
        <el-icon><Calendar /></el-icon>
        การแข่งขัน ({{ playedMatchesCount }}/{{ matches.length }})
        <el-tag :type="matchMode === 'fixed' ? 'primary' : 'warning'" size="small">
          {{ matchMode === 'fixed' ? 'ตารางคงที่' : 'โหมดอิสระ' }}
        </el-tag>
      </h2>
      <div class="filter-controls">
        <el-tooltip
          v-if="matchMode === 'fixed' && isAdmin"
          content="ไม่สามารถสุ่มตารางแข่งได้เนื่องจากมีการแข่งบางแมตช์แล้ว"
          placement="top"
          :disabled="playedMatchesCount === 0"
        >
          <span>
            <el-button
              type="warning"
              size="small"
              plain
              :disabled="playedMatchesCount > 0"
              @click="$emit('shuffle-matches')"
            >
              <el-icon><Refresh /></el-icon> สุ่มตารางแข่ง
            </el-button>
          </span>
        </el-tooltip>
        <el-radio-group v-model="filterActive" size="small">
          <el-radio-button value="all">ทั้งหมด</el-radio-button>
          <el-radio-button value="pending">ยังไม่แข่ง</el-radio-button>
          <el-radio-button value="completed">แข่งแล้ว</el-radio-button>
        </el-radio-group>
      </div>
    </div>

    <!-- Quick Add Match Form (Flexible Mode) -->
    <div v-if="matchMode === 'flexible' && isAdmin" class="add-match-form">
      <div class="add-match-header">
        <span class="add-match-title">
          <el-icon><Plus /></el-icon> เพิ่มคู่แข่งขันด่วน
        </span>
        <el-button
          v-if="lastWinnerTeam"
          type="primary"
          size="small"
          plain
          @click="applyWinnerStays"
        >
          ผู้ชนะอยู่ต่อ ({{ lastWinnerTeam.name }})
        </el-button>
      </div>

      <div class="add-match-controls">
        <el-select v-model="addMatchHomeTeamId" placeholder="ทีมเหย้า" size="default" class="team-select">
          <el-option
            v-for="t in teams"
            :key="t.id"
            :label="t.name"
            :value="t.id"
          >
            <TeamBadge :name="t.name" :color="t.color" size="sm" />
          </el-option>
        </el-select>

        <span class="vs-text-form">VS</span>

        <el-select v-model="addMatchAwayTeamId" placeholder="ทีมเยือน" size="default" class="team-select">
          <el-option
            v-for="t in teams"
            :key="t.id"
            :label="t.name"
            :value="t.id"
          >
            <TeamBadge :name="t.name" :color="t.color" size="sm" />
          </el-option>
        </el-select>

        <el-button type="success" size="default" class="add-match-submit" @click="submitAddMatch">
          เพิ่มคู่แข่ง
        </el-button>
      </div>
    </div>

    <!-- Match Rounds Grouping (Fixed Mode) -->
    <div v-if="matchMode === 'fixed'" class="rounds-container">
      <div
        v-for="roundNum in 6"
        :key="roundNum"
        v-show="getMatchesByRound(roundNum).length > 0"
        class="round-group"
      >
        <div class="round-title">นัดที่ {{ roundNum }} {{ roundNum > 3 ? '(เลก 2)' : '(เลก 1)' }}</div>

        <div class="matches-list">
          <MatchCard
            v-for="match in getMatchesByRound(roundNum)"
            :key="match.id"
            :match="match"
            :home-team="getTeam(match.homeTeamId)"
            :away-team="getTeam(match.awayTeamId)"
            :is-admin="isAdmin"
            @adjust-score="adjustScore"
            @reset-match="$emit('reset-match', $event)"
          />
        </div>
      </div>
    </div>

    <!-- Single Sequential List (Flexible Mode) -->
    <div v-else class="rounds-container">
      <div class="matches-list">
        <MatchCard
          v-for="(match, idx) in filteredMatches"
          :key="match.id"
          :match="match"
          :home-team="getTeam(match.homeTeamId)"
          :away-team="getTeam(match.awayTeamId)"
          :label="`นัดที่ ${idx + 1}`"
          :is-admin="isAdmin"
          deletable
          @adjust-score="adjustScore"
          @reset-match="$emit('reset-match', $event)"
          @delete-match="$emit('delete-match', $event)"
        />

        <div v-if="filteredMatches.length === 0" class="no-matches-flexible">
          <el-empty description="ยังไม่มีคู่แข่งขัน (กรุณาเพิ่มคู่แข่งด่วนด้านบน)" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { ElMessage } from 'element-plus';
import MatchCard from './MatchCard.vue';
import TeamBadge from './common/TeamBadge.vue';
import type { Match, Team } from '../utils/parser';

const props = withDefaults(
  defineProps<{
    matches: Match[];
    teams: Team[];
    matchMode?: 'fixed' | 'flexible';
    isAdmin?: boolean;
  }>(),
  {
    matchMode: 'fixed',
    isAdmin: false,
  }
);

const emit = defineEmits<{
  (e: 'update-score', matchId: number, homeScore: number | null, awayScore: number | null, played: boolean): void;
  (e: 'reset-match', matchId: number): void;
  (e: 'shuffle-matches'): void;
  (e: 'add-match', homeTeamId: string, awayTeamId: string): void;
  (e: 'delete-match', matchId: number): void;
}>();

const filterActive = ref<'all' | 'pending' | 'completed'>('all');
const addMatchHomeTeamId = ref('');
const addMatchAwayTeamId = ref('');

const filterByStatus = (list: Match[]) => {
  if (filterActive.value === 'all') return list;
  if (filterActive.value === 'pending') return list.filter((m) => !m.played);
  return list.filter((m) => m.played);
};

const filteredMatches = computed(() => filterByStatus(props.matches));

const playedMatchesCount = computed(() => props.matches.filter((m) => m.played).length);

const getTeam = (teamId: string): Team => {
  return props.teams.find((t) => t.id === teamId) || { id: teamId, name: 'Unknown', color: '#cbd5e1' };
};

const getMatchesByRound = (roundNum: number) => {
  return filterByStatus(props.matches.filter((m) => m.round === roundNum));
};

const lastWinnerTeam = computed<Team | null>(() => {
  const played = props.matches.filter((m) => m.played && m.homeScore !== null && m.awayScore !== null);
  if (played.length === 0) return null;
  const last = played[played.length - 1];
  if (last.homeScore! > last.awayScore!) return getTeam(last.homeTeamId);
  if (last.awayScore! > last.homeScore!) return getTeam(last.awayTeamId);
  return null;
});

const applyWinnerStays = () => {
  if (!lastWinnerTeam.value) return;
  addMatchHomeTeamId.value = lastWinnerTeam.value.id;
  if (addMatchAwayTeamId.value === lastWinnerTeam.value.id) {
    addMatchAwayTeamId.value = '';
  }
};

const submitAddMatch = () => {
  if (!addMatchHomeTeamId.value || !addMatchAwayTeamId.value) {
    ElMessage.warning('กรุณาเลือกทีมทั้งสองฝั่ง');
    return;
  }
  if (addMatchHomeTeamId.value === addMatchAwayTeamId.value) {
    ElMessage.warning('ไม่สามารถเลือกทีมเดียวกันเจอกันเองได้');
    return;
  }
  emit('add-match', addMatchHomeTeamId.value, addMatchAwayTeamId.value);
  addMatchHomeTeamId.value = '';
  addMatchAwayTeamId.value = '';
};

const adjustScore = (matchId: number, side: 'home' | 'away', amount: number) => {
  const match = props.matches.find((m) => m.id === matchId);
  if (!match) return;

  let newHome = match.homeScore;
  let newAway = match.awayScore;

  if (side === 'home') {
    newHome = (newHome !== null ? newHome : -1) + amount;
    if (newHome < 0) newHome = 0;
    if (newAway === null) newAway = 0;
  } else {
    newAway = (newAway !== null ? newAway : -1) + amount;
    if (newAway < 0) newAway = 0;
    if (newHome === null) newHome = 0;
  }

  emit('update-score', matchId, newHome, newAway, true);
};
</script>

<style scoped>
.match-list-header {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 16px;
}

.filter-controls {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

@media (min-width: 480px) {
  .match-list-header {
    flex-direction: row;
    justify-content: space-between;
    align-items: center;
  }
}

.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 1.15rem;
  flex-wrap: wrap;
}

.rounds-container {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.round-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.round-title {
  font-family: var(--display-font);
  font-size: 0.85rem;
  font-weight: 700;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  padding-left: 6px;
  border-left: 3px solid var(--accent);
  line-height: 1.1;
}

.matches-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.add-match-form {
  padding: 14px;
  margin-bottom: 16px;
  background: rgba(0, 0, 0, 0.02);
  border: 1px dashed var(--border-color);
  border-radius: 12px;
}

.dark-theme .add-match-form {
  background: rgba(255, 255, 255, 0.02);
}

.add-match-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 10px;
}

.add-match-title {
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--text-secondary);
  display: flex;
  align-items: center;
  gap: 6px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.add-match-controls {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 8px;
}

.add-match-submit {
  grid-column: span 3;
  width: 100%;
}

@media (min-width: 480px) {
  .add-match-controls {
    grid-template-columns: 1fr auto 1fr auto;
  }
  .add-match-submit {
    grid-column: auto;
    width: auto;
  }
}

.team-select {
  width: 100%;
}

.vs-text-form {
  font-size: 0.75rem;
  color: var(--text-muted);
  font-weight: bold;
  text-align: center;
}

.no-matches-flexible {
  padding: 24px 0;
}
</style>
