import type { GameSession, Team } from '../utils/parser';

export interface BootstrapResponse {
  teams: Team[];
  sessions: GameSession[];
  isAdmin: boolean;
}

const STORAGE_KEYS = {
  TEAMS: 'football_app_teams',
  SESSIONS: 'football_app_sessions_v2',
  ACTIVE_SESSION_ID: 'football_app_active_session_id',
  ADMIN_PASSCODE: 'football_app_admin_passcode',
} as const;

export function getStoredPasscode(): string {
  return localStorage.getItem(STORAGE_KEYS.ADMIN_PASSCODE) || '';
}

export function setStoredPasscode(passcode: string): void {
  if (passcode) {
    localStorage.setItem(STORAGE_KEYS.ADMIN_PASSCODE, passcode);
  } else {
    localStorage.removeItem(STORAGE_KEYS.ADMIN_PASSCODE);
  }
}

export function saveLocalSnapshot(
  teams: Team[],
  sessions: GameSession[],
  activeSessionId: string
): void {
  localStorage.setItem(STORAGE_KEYS.TEAMS, JSON.stringify(teams));
  localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(sessions));
  localStorage.setItem(STORAGE_KEYS.ACTIVE_SESSION_ID, activeSessionId);
}

export function saveLocalActiveSessionId(sessionId: string): void {
  localStorage.setItem(STORAGE_KEYS.ACTIVE_SESSION_ID, sessionId);
}

export function loadLocalSnapshot(): {
  teams: Team[] | null;
  sessions: GameSession[] | null;
  activeSessionId: string | null;
} {
  const rawTeams = localStorage.getItem(STORAGE_KEYS.TEAMS);
  const rawSessions = localStorage.getItem(STORAGE_KEYS.SESSIONS);
  const activeSessionId = localStorage.getItem(STORAGE_KEYS.ACTIVE_SESSION_ID);

  return {
    teams: rawTeams ? (JSON.parse(rawTeams) as Team[]) : null,
    sessions: rawSessions ? (JSON.parse(rawSessions) as GameSession[]) : null,
    activeSessionId,
  };
}

export function clearLocalSnapshot(): void {
  localStorage.removeItem(STORAGE_KEYS.TEAMS);
  localStorage.removeItem(STORAGE_KEYS.SESSIONS);
  localStorage.removeItem(STORAGE_KEYS.ACTIVE_SESSION_ID);
}

async function apiFetch<T>(
  url: string,
  passcode: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');
  if (passcode) {
    headers.set('x-admin-passcode', passcode);
  }

  const res = await fetch(url, { ...options, headers });
  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error || `HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

export function fetchBootstrap(passcode: string): Promise<BootstrapResponse> {
  return apiFetch<BootstrapResponse>('/api/bootstrap', passcode, { method: 'GET' });
}

export function verifyPasscode(passcode: string): Promise<{ isAdmin: boolean }> {
  return apiFetch<{ isAdmin: boolean }>('/api/auth/verify', passcode, { method: 'POST' });
}

export function saveTeamsRemote(teams: Team[], passcode: string): Promise<{ ok: boolean }> {
  return apiFetch<{ ok: boolean }>('/api/teams', passcode, {
    method: 'PUT',
    body: JSON.stringify({ teams }),
  });
}

export function saveSessionRemote(session: GameSession, passcode: string): Promise<{ ok: boolean }> {
  return apiFetch<{ ok: boolean }>('/api/sessions', passcode, {
    method: 'PUT',
    body: JSON.stringify({ session }),
  });
}

export function deleteSessionRemote(sessionId: string, passcode: string): Promise<{ ok: boolean }> {
  return apiFetch<{ ok: boolean }>(`/api/sessions/${encodeURIComponent(sessionId)}`, passcode, {
    method: 'DELETE',
  });
}

export function restoreRemote(
  teams: Team[],
  sessions: GameSession[],
  passcode: string
): Promise<{ ok: boolean }> {
  return apiFetch<{ ok: boolean }>('/api/restore', passcode, {
    method: 'POST',
    body: JSON.stringify({ teams, sessions }),
  });
}
