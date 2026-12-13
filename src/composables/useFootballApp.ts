import { ref, computed } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import {
  clearLocalSnapshot,
  deleteSessionRemote,
  fetchBootstrap,
  getStoredPasscode,
  loadLocalSnapshot,
  restoreRemote,
  saveLocalActiveSessionId,
  saveLocalSnapshot,
  saveSessionRemote,
  saveTeamsRemote,
  setStoredPasscode,
  verifyPasscode,
} from '../services/cloudApi';
import { parseLineRoster } from '../utils/parser';
import type { GameSession, Match, StandingRow, Team } from '../utils/parser';

export type AppTab = 'standings' | 'matches' | 'history' | 'teams' | 'settings';
export type StandingViewType = 'weekly' | 'monthly' | 'alltime';

const DEFAULT_TEAMS: Team[] = [
  { id: 'team-1', name: 'ทีมสีน้ำเงิน', color: '#2563eb' },
  { id: 'team-2', name: 'ทีมสีแดง', color: '#dc2626' },
  { id: 'team-3', name: 'ทีมสีเขียว', color: '#16a34a' },
  { id: 'team-4', name: 'ทีมสีเหลือง', color: '#d97706' },
];

export function generateInitialMatches(currentTeams: Team[]): Match[] {
  const [t1, t2, t3, t4] = currentTeams.map((t) => t.id);
  return [
    { id: 1, round: 1, homeTeamId: t1, awayTeamId: t2, homeScore: null, awayScore: null, played: false },
    { id: 2, round: 1, homeTeamId: t3, awayTeamId: t4, homeScore: null, awayScore: null, played: false },
    { id: 3, round: 2, homeTeamId: t1, awayTeamId: t3, homeScore: null, awayScore: null, played: false },
    { id: 4, round: 2, homeTeamId: t2, awayTeamId: t4, homeScore: null, awayScore: null, played: false },
    { id: 5, round: 3, homeTeamId: t1, awayTeamId: t4, homeScore: null, awayScore: null, played: false },
    { id: 6, round: 3, homeTeamId: t2, awayTeamId: t3, homeScore: null, awayScore: null, played: false },
    { id: 7, round: 4, homeTeamId: t2, awayTeamId: t1, homeScore: null, awayScore: null, played: false },
    { id: 8, round: 4, homeTeamId: t4, awayTeamId: t3, homeScore: null, awayScore: null, played: false },
    { id: 9, round: 5, homeTeamId: t3, awayTeamId: t1, homeScore: null, awayScore: null, played: false },
    { id: 10, round: 5, homeTeamId: t4, awayTeamId: t2, homeScore: null, awayScore: null, played: false },
    { id: 11, round: 6, homeTeamId: t4, awayTeamId: t1, homeScore: null, awayScore: null, played: false },
    { id: 12, round: 6, homeTeamId: t3, awayTeamId: t2, homeScore: null, awayScore: null, played: false },
  ];
}

export function formatMonthThai(monthStr: string): string {
  if (!monthStr) return '';
  const [year, month] = monthStr.split('-');
  const monthNames = [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
  ];
  const thaiYear = parseInt(year, 10) + 543;
  return `${monthNames[parseInt(month, 10) - 1]} ${thaiYear}`;
}

// Singleton reactive state shared across all views
const activeTab = ref<AppTab>('standings');
const isDark = ref(true);
const teams = ref<Team[]>([]);
const sessions = ref<GameSession[]>([]);
const activeSessionId = ref<string>('');
const standingViewType = ref<StandingViewType>('weekly');
const selectedMonth = ref<string>(new Date().toISOString().slice(0, 7));

const adminPasscode = ref(getStoredPasscode());
const isAdmin = ref(false);
const isCloudConnected = ref(false);
const isLoading = ref(false);

const importDialogVisible = ref(false);
const newSessionDialogVisible = ref(false);
const editingSession = ref<GameSession | null>(null);

export function useFootballApp() {
  const appName = import.meta.env.VITE_APP_NAME || 'เตะบอลวันอังคาร';

  const activeSession = computed(() =>
    sessions.value.find((s) => s.id === activeSessionId.value) || null
  );

  const activeSessionMatches = computed(() =>
    activeSession.value ? activeSession.value.matches : []
  );

  const activeSessionName = computed(() =>
    activeSession.value ? activeSession.value.name : ''
  );

  const availableMonths = computed(() => {
    const months = new Set<string>();
    sessions.value.forEach((s) => {
      if (s.month) months.add(s.month);
    });
    if (months.size === 0) {
      months.add(new Date().toISOString().slice(0, 7));
    }
    return Array.from(months).sort().reverse();
  });

  const selectedMonthLabel = computed(() => formatMonthThai(selectedMonth.value));

  const calculateStandings = (sessionsToAggregate: GameSession[]): StandingRow[] => {
    const list: StandingRow[] = teams.value.map((t) => ({
      teamId: t.id,
      name: t.name,
      color: t.color,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      goalDiff: 0,
      points: 0,
    }));

    sessionsToAggregate.forEach((session) => {
      session.matches.forEach((m) => {
        if (!m.played || m.homeScore === null || m.awayScore === null) return;
        const homeRow = list.find((r) => r.teamId === m.homeTeamId);
        const awayRow = list.find((r) => r.teamId === m.awayTeamId);
        if (!homeRow || !awayRow) return;

        homeRow.played++;
        awayRow.played++;
        homeRow.goalsFor += m.homeScore;
        homeRow.goalsAgainst += m.awayScore;
        awayRow.goalsFor += m.awayScore;
        awayRow.goalsAgainst += m.homeScore;

        if (m.homeScore > m.awayScore) {
          homeRow.won++;
          homeRow.points += 3;
          awayRow.lost++;
        } else if (m.homeScore < m.awayScore) {
          awayRow.won++;
          awayRow.points += 3;
          homeRow.lost++;
        } else {
          homeRow.drawn++;
          homeRow.points += 1;
          awayRow.drawn++;
          awayRow.points += 1;
        }
      });
    });

    list.forEach((r) => {
      r.goalDiff = r.goalsFor - r.goalsAgainst;
    });

    list.sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.goalDiff !== a.goalDiff) return b.goalDiff - a.goalDiff;
      if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
      return a.name.localeCompare(b.name);
    });

    return list;
  };

  const activeSessionsForStats = computed(() => {
    if (standingViewType.value === 'weekly') {
      return activeSession.value ? [activeSession.value] : [];
    }
    if (standingViewType.value === 'monthly') {
      return sessions.value.filter((s) => s.month === selectedMonth.value);
    }
    return sessions.value;
  });

  const standings = computed(() => calculateStandings(activeSessionsForStats.value));

  const playedMatchesCount = computed(() =>
    activeSessionsForStats.value.reduce(
      (acc, s) => acc + s.matches.filter((m) => m.played).length,
      0
    )
  );

  const totalMatchesCount = computed(() =>
    activeSessionsForStats.value.reduce((acc, s) => acc + s.matches.length, 0)
  );

  const totalGoals = computed(() =>
    activeSessionsForStats.value.reduce(
      (acc, s) =>
        acc +
        s.matches.reduce(
          (sum, m) => (m.played ? sum + (m.homeScore || 0) + (m.awayScore || 0) : sum),
          0
        ),
      0
    )
  );

  const averageGoals = computed(() => {
    if (playedMatchesCount.value === 0) return '0.0';
    return (totalGoals.value / playedMatchesCount.value).toFixed(1);
  });

  const leadingTeam = computed(() => {
    if (standings.value.length === 0 || playedMatchesCount.value === 0) return null;
    return standings.value[0];
  });

  const persistLocal = () => {
    saveLocalSnapshot(teams.value, sessions.value, activeSessionId.value);
  };

  const syncSession = async (session: GameSession) => {
    persistLocal();
    if (!isCloudConnected.value) return;
    try {
      await saveSessionRemote(session, adminPasscode.value);
    } catch (err) {
      console.error('Failed to save session to D1:', err);
    }
  };

  const syncTeams = async (updatedTeams: Team[]) => {
    persistLocal();
    if (!isCloudConnected.value) return;
    try {
      await saveTeamsRemote(updatedTeams, adminPasscode.value);
    } catch (err) {
      console.error('Failed to save teams to D1:', err);
    }
  };

  const loadLocalFallback = () => {
    const snap = loadLocalSnapshot();
    teams.value = snap.teams ?? [...DEFAULT_TEAMS];

    if (snap.sessions && snap.activeSessionId) {
      sessions.value = snap.sessions.map((s) => ({
        ...s,
        matchMode: s.matchMode || 'fixed',
      }));
      activeSessionId.value = snap.activeSessionId;
    } else {
      const firstSession: GameSession = {
        id: `session-${Date.now()}`,
        name: 'สัปดาห์ที่ 1',
        date: new Date().toISOString().slice(0, 10),
        month: new Date().toISOString().slice(0, 7),
        matches: generateInitialMatches(teams.value),
        teamPlayers: {},
        matchMode: 'fixed',
      };
      sessions.value = [firstSession];
      activeSessionId.value = firstSession.id;
      persistLocal();
    }
  };

  const fetchFromCloud = async () => {
    isLoading.value = true;
    try {
      const data = await fetchBootstrap(adminPasscode.value);
      isCloudConnected.value = true;
      isAdmin.value = Boolean(data.isAdmin);

      if (Array.isArray(data.teams) && data.teams.length > 0) {
        teams.value = data.teams;
      } else {
        teams.value = [...DEFAULT_TEAMS];
        if (isAdmin.value) await syncTeams(teams.value);
      }

      if (Array.isArray(data.sessions) && data.sessions.length > 0) {
        sessions.value = data.sessions.map((s) => ({
          ...s,
          matchMode: s.matchMode || 'fixed',
        }));
        const savedActiveId = loadLocalSnapshot().activeSessionId;
        activeSessionId.value =
          savedActiveId && sessions.value.some((s) => s.id === savedActiveId)
            ? savedActiveId
            : sessions.value[sessions.value.length - 1].id;
      } else {
        const firstSession: GameSession = {
          id: `session-${Date.now()}`,
          name: 'สัปดาห์ที่ 1',
          date: new Date().toISOString().slice(0, 10),
          month: new Date().toISOString().slice(0, 7),
          matches: generateInitialMatches(teams.value),
          teamPlayers: {},
          matchMode: 'fixed',
        };
        sessions.value = [firstSession];
        activeSessionId.value = firstSession.id;
        if (isAdmin.value) await syncSession(firstSession);
      }
      persistLocal();
    } catch (err) {
      console.error('Cloudflare D1 fetch error, falling back to LocalStorage:', err);
      isCloudConnected.value = false;
      const fallbackCode = import.meta.env.VITE_ADMIN_PASSCODE || '1234';
      isAdmin.value = adminPasscode.value === fallbackCode;
      ElMessage.warning('ไม่สามารถเชื่อมต่อ Cloud ได้ กำลังใช้ข้อมูลสำรองในเครื่องนี้แทน');
      loadLocalFallback();
    } finally {
      isLoading.value = false;
    }
  };

  const saveAdminPasscode = async (val: string) => {
    adminPasscode.value = val;
    setStoredPasscode(val);
    try {
      const data = await verifyPasscode(val);
      isAdmin.value = Boolean(data.isAdmin);
      if (isAdmin.value) {
        ElMessage.success('เข้าสู่โหมดผู้ดูแลระบบเรียบร้อยแล้ว!');
      }
    } catch {
      const fallbackCode = import.meta.env.VITE_ADMIN_PASSCODE || '1234';
      isAdmin.value = val === fallbackCode;
      if (isAdmin.value) {
        ElMessage.success('เข้าสู่โหมดผู้ดูแลระบบเรียบร้อยแล้ว! (ออฟไลน์)');
      }
    }
  };

  const toggleAdminLock = () => {
    if (isAdmin.value) {
      adminPasscode.value = '';
      setStoredPasscode('');
      isAdmin.value = false;
      ElMessage.info('สลับกลับเป็นโหมดผู้ชม (Read-Only) แล้ว');
      return;
    }

    ElMessageBox.prompt('กรอกรหัสผ่านผู้ดูแลเพื่อปลดล็อกการแก้ไขข้อมูล', 'ปลดล็อกสิทธิ์ Admin', {
      confirmButtonText: 'ปลดล็อก',
      cancelButtonText: 'ยกเลิก',
      inputType: 'password',
      inputPlaceholder: 'รหัสผ่านผู้ดูแล',
    })
      .then(async ({ value }) => {
        await saveAdminPasscode(value || '');
        if (!isAdmin.value) ElMessage.error('รหัสผ่านไม่ถูกต้อง');
      })
      .catch(() => {});
  };

  const checkAdminAndExecute = (action: () => void) => {
    if (!isAdmin.value) {
      ElMessageBox.alert(
        'สิทธิ์ของคุณคือผู้ชมเท่านั้น (Read-Only) กดปุ่มกุญแจด้านบนเพื่อปลดล็อก Admin ก่อนแก้ไขข้อมูล',
        'สิทธิ์ไม่เพียงพอ',
        { confirmButtonText: 'ตกลง', type: 'warning' }
      );
      return false;
    }
    action();
    return true;
  };

  const applyTheme = () => {
    document.documentElement.classList.toggle('dark', isDark.value);
    document.documentElement.classList.toggle('dark-theme', isDark.value);
  };

  const toggleTheme = () => {
    isDark.value = !isDark.value;
    applyTheme();
  };

  const setActiveSession = (sessionId: string, jumpToMatches = false) => {
    activeSessionId.value = sessionId;
    saveLocalActiveSessionId(sessionId);
    if (jumpToMatches) {
      activeTab.value = 'matches';
      ElMessage.success(`เปิดใช้งาน: ${activeSessionName.value}`);
    }
  };

  const openNewSessionDialog = () => {
    checkAdminAndExecute(() => {
      editingSession.value = null;
      newSessionDialogVisible.value = true;
    });
  };

  const openEditSessionDialog = (session: GameSession) => {
    checkAdminAndExecute(() => {
      editingSession.value = session;
      newSessionDialogVisible.value = true;
    });
  };

  const saveSessionForm = (payload: {
    name: string;
    date: string;
    matchMode: 'fixed' | 'flexible';
  }) => {
    if (!payload.name.trim()) {
      ElMessage.warning('กรุณากรอกชื่อสัปดาห์');
      return;
    }

    const monthStr = payload.date.slice(0, 7);

    if (editingSession.value) {
      const target = sessions.value.find((s) => s.id === editingSession.value!.id);
      if (!target) return;

      const modeChanged = target.matchMode !== payload.matchMode;
      const hasPlayed = target.matches.some((m) => m.played);

      if (modeChanged && hasPlayed) {
        ElMessage.warning('เปลี่ยนรูปแบบการแข่งไม่ได้เนื่องจากมีแมตช์ที่เล่นไปแล้ว');
        return;
      }

      target.name = payload.name.trim();
      target.date = payload.date;
      target.month = monthStr;

      if (modeChanged) {
        target.matchMode = payload.matchMode;
        target.matches =
          payload.matchMode === 'fixed' ? generateInitialMatches(teams.value) : [];
      }

      syncSession(target);
      ElMessage.success(`อัปเดต "${target.name}" เรียบร้อยแล้ว`);
      newSessionDialogVisible.value = false;
      editingSession.value = null;
      return;
    }

    const newSession: GameSession = {
      id: `session-${Date.now()}`,
      name: payload.name.trim(),
      date: payload.date,
      month: monthStr,
      matches: payload.matchMode === 'fixed' ? generateInitialMatches(teams.value) : [],
      teamPlayers: {},
      matchMode: payload.matchMode,
    };

    sessions.value.push(newSession);
    activeSessionId.value = newSession.id;
    activeTab.value = 'matches';
    syncSession(newSession);
    ElMessage.success(`สร้าง "${newSession.name}" เรียบร้อยแล้ว!`);
    newSessionDialogVisible.value = false;
  };

  const deleteSession = (sessionId: string) => {
    checkAdminAndExecute(async () => {
      if (sessions.value.length <= 1) {
        ElMessage.warning('ไม่สามารถลบสัปดาห์สุดท้ายได้ อย่างน้อยต้องเหลือ 1 สัปดาห์');
        return;
      }

      sessions.value = sessions.value.filter((s) => s.id !== sessionId);
      if (activeSessionId.value === sessionId) {
        activeSessionId.value = sessions.value[0].id;
      }

      persistLocal();
      if (isCloudConnected.value) {
        try {
          await deleteSessionRemote(sessionId, adminPasscode.value);
        } catch (err) {
          console.error('Failed to delete session from D1:', err);
        }
      }
      ElMessage.success('ลบสัปดาห์เรียบร้อยแล้ว');
    });
  };

  const updateScore = (
    matchId: number,
    homeScore: number | null,
    awayScore: number | null,
    played: boolean
  ) => {
    checkAdminAndExecute(() => {
      if (!activeSession.value) return;
      const match = activeSession.value.matches.find((m) => m.id === matchId);
      if (match) {
        match.homeScore = homeScore;
        match.awayScore = awayScore;
        match.played = played;
        syncSession(activeSession.value);
      }
    });
  };

  const resetMatch = (matchId: number) => {
    checkAdminAndExecute(() => {
      if (!activeSession.value) return;
      const match = activeSession.value.matches.find((m) => m.id === matchId);
      if (match) {
        match.homeScore = null;
        match.awayScore = null;
        match.played = false;
        syncSession(activeSession.value);
        ElMessage.info('รีเซ็ตผลการแข่งขันแล้ว');
      }
    });
  };

  const shuffleMatches = () => {
    checkAdminAndExecute(() => {
      if (!activeSession.value) return;
      if (activeSession.value.matches.some((m) => m.played)) {
        ElMessage.warning('ไม่สามารถสุ่มตารางได้เนื่องจากมีการแข่งบางแมตช์เริ่มเล่นไปแล้ว');
        return;
      }

      const shuffleArray = <T>(array: T[]): T[] => {
        const arr = [...array];
        for (let i = arr.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr;
      };

      const isSameSchedule = (a: Match[], b: Match[]) =>
        a.length === b.length &&
        a.every((m, idx) => m.homeTeamId === b[idx].homeTeamId && m.awayTeamId === b[idx].awayTeamId);

      let shuffledTeams = [...teams.value];
      let newMatches = generateInitialMatches(shuffledTeams);
      let attempts = 0;

      while (isSameSchedule(activeSession.value.matches, newMatches) && attempts < 10) {
        shuffledTeams = shuffleArray(teams.value);
        newMatches = generateInitialMatches(shuffledTeams);
        attempts++;
      }

      activeSession.value.matches = newMatches;
      syncSession(activeSession.value);
      ElMessage.success('สุ่มและจัดตารางการแข่งขันใหม่เรียบร้อยแล้ว!');
    });
  };

  const addMatch = (homeTeamId: string, awayTeamId: string) => {
    checkAdminAndExecute(() => {
      if (!activeSession.value) return;
      if (!activeSession.value.matches) activeSession.value.matches = [];

      const nextId =
        activeSession.value.matches.length > 0
          ? Math.max(...activeSession.value.matches.map((m) => m.id)) + 1
          : 1;

      activeSession.value.matches.push({
        id: nextId,
        round: activeSession.value.matches.length + 1,
        homeTeamId,
        awayTeamId,
        homeScore: null,
        awayScore: null,
        played: false,
      });

      syncSession(activeSession.value);
      ElMessage.success('เพิ่มคู่แข่งขันเรียบร้อยแล้ว');
    });
  };

  const deleteMatch = (matchId: number) => {
    checkAdminAndExecute(() => {
      if (!activeSession.value) return;
      activeSession.value.matches = activeSession.value.matches.filter((m) => m.id !== matchId);
      activeSession.value.matches.forEach((m, idx) => {
        m.round = idx + 1;
      });
      syncSession(activeSession.value);
      ElMessage.success('ลบคู่แข่งขันเรียบร้อยแล้ว');
    });
  };

  const updateTeams = (updatedTeams: Team[]) => {
    checkAdminAndExecute(() => {
      teams.value = updatedTeams;
      syncTeams(updatedTeams);
    });
  };

  const importLineRoster = (text: string) => {
    checkAdminAndExecute(async () => {
      if (!activeSession.value) return;
      isLoading.value = true;
      try {
        activeSession.value.teamPlayers = parseLineRoster(text, teams.value);
        await syncSession(activeSession.value);
        importDialogVisible.value = false;
        ElMessage.success('นำเข้ารายชื่อนักเตะสำเร็จ!');
      } catch (err) {
        console.error(err);
        ElMessage.error('เกิดข้อผิดพลาดในการนำเข้ารายชื่อ');
      } finally {
        isLoading.value = false;
      }
    });
  };

  const resetAllData = () => {
    checkAdminAndExecute(() => {
      ElMessageBox.confirm(
        'คุณแน่ใจหรือไม่ที่จะลบทุกอย่าง? ข้อมูลสัปดาห์และทีมบน Cloud และเครื่องนี้จะกลับเป็นค่าเริ่มต้น',
        'ล้างข้อมูลระบบทั้งหมด',
        {
          confirmButtonText: 'ล้างข้อมูลทั้งหมด',
          cancelButtonText: 'ยกเลิก',
          type: 'warning',
          confirmButtonClass: 'el-button--danger',
        }
      )
        .then(async () => {
          clearLocalSnapshot();
          teams.value = [...DEFAULT_TEAMS];
          const firstSession: GameSession = {
            id: `session-${Date.now()}`,
            name: 'สัปดาห์ที่ 1',
            date: new Date().toISOString().slice(0, 10),
            month: new Date().toISOString().slice(0, 7),
            matches: generateInitialMatches(teams.value),
            teamPlayers: {},
            matchMode: 'fixed',
          };
          sessions.value = [firstSession];
          activeSessionId.value = firstSession.id;

          persistLocal();
          if (isCloudConnected.value) {
            isLoading.value = true;
            await restoreRemote(teams.value, sessions.value, adminPasscode.value);
          }

          activeTab.value = 'standings';
          ElMessage.success('ล้างฐานข้อมูลระบบและตั้งค่าเริ่มต้นเรียบร้อยแล้ว');
        })
        .catch(() => {})
        .finally(() => {
          isLoading.value = false;
        });
    });
  };

  const exportJsonData = () => {
    const dataStr =
      'data:text/json;charset=utf-8,' +
      encodeURIComponent(
        JSON.stringify({
          teams: teams.value,
          sessions: sessions.value,
          activeSessionId: activeSessionId.value,
        })
      );
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute(
      'download',
      `football_planner_all_backup_${new Date().toISOString().slice(0, 10)}.json`
    );
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    ElMessage.success('สำรองข้อมูลเสร็จสมบูรณ์!');
  };

  const importJsonData = () => {
    checkAdminAndExecute(() => {
      const fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = '.json';
      fileInput.onchange = (e: Event) => {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async (event) => {
          try {
            const data = JSON.parse(event.target?.result as string);
            const isValid =
              Array.isArray(data.teams) &&
              Array.isArray(data.sessions) &&
              data.teams.every((t: Team) => typeof t.id === 'string' && typeof t.name === 'string') &&
              data.sessions.every(
                (s: GameSession) =>
                  typeof s.id === 'string' && typeof s.name === 'string' && Array.isArray(s.matches)
              );

            if (!isValid) {
              ElMessage.error('โครงสร้างไฟล์ไม่ถูกต้อง');
              return;
            }

            isLoading.value = true;
            teams.value = data.teams;
            sessions.value = data.sessions;
            activeSessionId.value = data.activeSessionId || data.sessions[0].id;
            persistLocal();

            if (isCloudConnected.value) {
              await restoreRemote(teams.value, sessions.value, adminPasscode.value);
            }
            ElMessage.success('กู้คืนข้อมูลสำเร็จ!');
          } catch (err) {
            console.error(err);
            ElMessage.error('ไม่สามารถอ่านไฟล์ JSON ได้');
          } finally {
            isLoading.value = false;
          }
        };
        reader.readAsText(file);
      };
      fileInput.click();
    });
  };

  return {
    appName,
    activeTab,
    isDark,
    teams,
    sessions,
    activeSessionId,
    activeSession,
    activeSessionMatches,
    activeSessionName,
    standingViewType,
    selectedMonth,
    availableMonths,
    selectedMonthLabel,
    adminPasscode,
    isAdmin,
    isCloudConnected,
    isLoading,
    importDialogVisible,
    newSessionDialogVisible,
    editingSession,
    standings,
    playedMatchesCount,
    totalMatchesCount,
    totalGoals,
    averageGoals,
    leadingTeam,
    applyTheme,
    toggleTheme,
    fetchFromCloud,
    saveAdminPasscode,
    toggleAdminLock,
    setActiveSession,
    openNewSessionDialog,
    openEditSessionDialog,
    saveSessionForm,
    deleteSession,
    updateScore,
    resetMatch,
    shuffleMatches,
    addMatch,
    deleteMatch,
    updateTeams,
    importLineRoster,
    resetAllData,
    exportJsonData,
    importJsonData,
  };
}
