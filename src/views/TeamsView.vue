<template>
  <TeamConfig
    :model-value="teams"
    :is-admin="isAdmin"
    @update:model-value="updateTeams"
  />
</template>

<script setup lang="ts">
import TeamConfig from '../components/TeamConfig.vue';
import { useFootballApp } from '../composables/useFootballApp';

const { teams, isAdmin, updateTeams } = useFootballApp();
</script>
