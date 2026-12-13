<script setup lang="ts">
import { onMounted } from 'vue';
import StandingsView from './views/StandingsView.vue';
import MatchesView from './views/MatchesView.vue';
import HistoryView from './views/HistoryView.vue';
import TeamsView from './views/TeamsView.vue';
import SettingsView from './views/SettingsView.vue';
import SessionFormDialog from './components/SessionFormDialog.vue';
import LineImportDialog from './components/LineImportDialog.vue';
import { useFootballApp } from './composables/useFootballApp';

const {
  appName,
  activeTab,
  isDark,
  sessions,
  isAdmin,
  isLoading,
  importDialogVisible,
  newSessionDialogVisible,
  editingSession,
  applyTheme,
  toggleTheme,
  fetchFromCloud,
  toggleAdminLock,
  saveSessionForm,
  importLineRoster,
} = useFootballApp();

onMounted(() => {
  applyTheme();
  fetchFromCloud();
});
</script>

<template>
  <div class="app-container">
    <!-- Compact Sticky App Header -->
    <header class="header-section">
      <h1 class="brand-title">
        <span class="brand-dot"></span>
        <span class="brand-text">{{ appName }}</span>
      </h1>

      <div class="header-actions">
        <el-tooltip content="รีเฟรชข้อมูลล่าสุด" placement="bottom">
          <el-button circle size="small" icon="Refresh" :loading="isLoading" @click="fetchFromCloud" />
        </el-tooltip>
        <el-tooltip :content="isAdmin ? 'โหมดผู้ดูแล (คลิกเพื่อล็อก)' : 'โหมดผู้ชม (คลิกเพื่อปลดล็อก)'" placement="bottom">
          <el-button
            circle
            size="small"
            :type="isAdmin ? 'success' : 'default'"
            :plain="isAdmin"
            :icon="isAdmin ? 'Unlock' : 'Lock'"
            @click="toggleAdminLock"
          />
        </el-tooltip>
        <el-button circle size="small" :icon="isDark ? 'Sunny' : 'Moon'" @click="toggleTheme" />
      </div>
    </header>

    <!-- Active View -->
    <main class="main-content">
      <Transition name="fade" mode="out-in">
        <StandingsView v-if="activeTab === 'standings'" key="standings" />
        <MatchesView v-else-if="activeTab === 'matches'" key="matches" />
        <HistoryView v-else-if="activeTab === 'history'" key="history" />
        <TeamsView v-else-if="activeTab === 'teams'" key="teams" />
        <SettingsView v-else key="settings" />
      </Transition>
    </main>

    <!-- Mobile-First Bottom Navigation -->
    <nav class="bottom-nav">
      <div
        class="bottom-nav-item"
        :class="{ active: activeTab === 'standings' }"
        @click="activeTab = 'standings'"
      >
        <el-icon><Trophy /></el-icon>
        <span>ตารางคะแนน</span>
      </div>

      <div
        class="bottom-nav-item"
        :class="{ active: activeTab === 'matches' }"
        @click="activeTab = 'matches'"
      >
        <el-icon><Calendar /></el-icon>
        <span>ผลการแข่ง</span>
      </div>

      <div
        class="bottom-nav-item"
        :class="{ active: activeTab === 'history' }"
        @click="activeTab = 'history'"
      >
        <el-icon><Clock /></el-icon>
        <span>ประวัติ</span>
      </div>

      <div
        class="bottom-nav-item"
        :class="{ active: activeTab === 'teams' }"
        @click="activeTab = 'teams'"
      >
        <el-icon><Avatar /></el-icon>
        <span>จัดการทีม</span>
      </div>

      <div
        class="bottom-nav-item"
        :class="{ active: activeTab === 'settings' }"
        @click="activeTab = 'settings'"
      >
        <el-icon><Setting /></el-icon>
        <span>ตั้งค่า</span>
      </div>
    </nav>

    <!-- Shared Modals -->
    <SessionFormDialog
      v-model:visible="newSessionDialogVisible"
      :editing-session="editingSession"
      :next-session-number="sessions.length + 1"
      @submit="saveSessionForm"
    />

    <LineImportDialog
      v-model:visible="importDialogVisible"
      :loading="isLoading"
      @submit="importLineRoster"
    />
  </div>
</template>

<style scoped>
.header-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}
</style>
