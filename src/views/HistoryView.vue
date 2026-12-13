<template>
  <HistoryList
    :sessions="sessions"
    :teams="teams"
    :active-session-id="activeSessionId"
    :is-admin="isAdmin"
    @select-session="setActiveSession($event, true)"
    @delete-session="deleteSession"
    @add-session="openNewSessionDialog"
    @edit-session="openEditSessionDialog"
  />
</template>

<script setup lang="ts">
import HistoryList from '../components/HistoryList.vue';
import { useFootballApp } from '../composables/useFootballApp';

const {
  sessions,
  teams,
  activeSessionId,
  isAdmin,
  setActiveSession,
  deleteSession,
  openNewSessionDialog,
  openEditSessionDialog,
} = useFootballApp();
</script>
