export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  ADMIN_PASSCODE?: string;
  VITE_ADMIN_PASSCODE?: string;
}

interface TeamRow {
  id: string;
  name: string;
  color: string;
  updated_at?: string;
}

interface SessionRow {
  id: string;
  name: string;
  date: string;
  month: string;
  matches: string;
  team_players: string;
  match_mode: string;
  created_at?: string;
}

interface TeamPayload {
  id: string;
  name: string;
  color: string;
}

interface SessionPayload {
  id: string;
  name: string;
  date: string;
  month: string;
  matches: unknown[];
  teamPlayers?: Record<string, string[]>;
  matchMode?: 'fixed' | 'flexible';
}

function getExpectedPasscode(env: Env): string {
  return env.ADMIN_PASSCODE || env.VITE_ADMIN_PASSCODE || '1234';
}

function isAuthorized(request: Request, env: Env): boolean {
  const expected = getExpectedPasscode(env);
  if (!expected) return true;
  const provided = request.headers.get('x-admin-passcode') || '';
  return provided === expected;
}

function unauthorizedResponse(): Response {
  return Response.json(
    { error: 'Unauthorized: invalid admin passcode' },
    { status: 401 }
  );
}

function parseSessionRow(row: SessionRow): SessionPayload {
  let matches: unknown[] = [];
  let teamPlayers: Record<string, string[]> = {};
  try {
    matches = JSON.parse(row.matches || '[]');
  } catch {
    matches = [];
  }
  try {
    teamPlayers = JSON.parse(row.team_players || '{}');
  } catch {
    teamPlayers = {};
  }

  return {
    id: row.id,
    name: row.name,
    date: row.date,
    month: row.month,
    matches,
    teamPlayers,
    matchMode: row.match_mode === 'flexible' ? 'flexible' : 'fixed',
  };
}

async function upsertTeams(db: D1Database, teams: TeamPayload[]): Promise<void> {
  const stmt = db.prepare(
    `INSERT INTO teams (id, name, color, updated_at)
     VALUES (?, ?, ?, datetime('now'))
     ON CONFLICT (id) DO UPDATE SET
       name = excluded.name,
       color = excluded.color,
       updated_at = excluded.updated_at`
  );

  const batch = teams.map((t) => stmt.bind(t.id, t.name, t.color));
  if (batch.length > 0) {
    await db.batch(batch);
  }
}

async function upsertSession(db: D1Database, session: SessionPayload): Promise<void> {
  const createdMs = parseInt(session.id.split('-')[1] || '', 10);
  const createdAt = Number.isFinite(createdMs)
    ? new Date(createdMs).toISOString()
    : new Date().toISOString();

  await db
    .prepare(
      `INSERT INTO sessions (id, name, date, month, matches, team_players, match_mode, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET
         name = excluded.name,
         date = excluded.date,
         month = excluded.month,
         matches = excluded.matches,
         team_players = excluded.team_players,
         match_mode = excluded.match_mode`
    )
    .bind(
      session.id,
      session.name,
      session.date,
      session.month,
      JSON.stringify(session.matches || []),
      JSON.stringify(session.teamPlayers || {}),
      session.matchMode || 'fixed',
      createdAt
    )
    .run();
}

async function handleApiRequest(request: Request, env: Env, url: URL): Promise<Response> {
  const path = url.pathname;
  const method = request.method;

  if (path === '/api/bootstrap' && method === 'GET') {
    const { results: teamRows } = await env.DB.prepare(
      'SELECT id, name, color FROM teams ORDER BY id ASC'
    ).all<TeamRow>();

    const { results: sessionRows } = await env.DB.prepare(
      'SELECT id, name, date, month, matches, team_players, match_mode, created_at FROM sessions ORDER BY created_at ASC'
    ).all<SessionRow>();

    return Response.json({
      teams: teamRows,
      sessions: sessionRows.map(parseSessionRow),
      isAdmin: isAuthorized(request, env),
    });
  }

  if (path === '/api/auth/verify' && method === 'POST') {
    return Response.json({ isAdmin: isAuthorized(request, env) });
  }

  // All mutating routes below require valid admin passcode
  if (!isAuthorized(request, env)) {
    return unauthorizedResponse();
  }

  if (path === '/api/teams' && method === 'PUT') {
    const body = (await request.json()) as { teams?: TeamPayload[] };
    if (!Array.isArray(body.teams)) {
      return Response.json({ error: 'Invalid teams payload' }, { status: 400 });
    }
    await upsertTeams(env.DB, body.teams);
    return Response.json({ ok: true });
  }

  if (path === '/api/sessions' && method === 'PUT') {
    const body = (await request.json()) as { session?: SessionPayload };
    if (!body.session || !body.session.id) {
      return Response.json({ error: 'Invalid session payload' }, { status: 400 });
    }
    await upsertSession(env.DB, body.session);
    return Response.json({ ok: true });
  }

  if (path.startsWith('/api/sessions/') && method === 'DELETE') {
    const sessionId = decodeURIComponent(path.slice('/api/sessions/'.length));
    if (!sessionId) {
      return Response.json({ error: 'Missing sessionId' }, { status: 400 });
    }
    await env.DB.prepare('DELETE FROM sessions WHERE id = ?').bind(sessionId).run();
    return Response.json({ ok: true });
  }

  if (path === '/api/restore' && method === 'POST') {
    const body = (await request.json()) as {
      teams?: TeamPayload[];
      sessions?: SessionPayload[];
    };
    if (!Array.isArray(body.teams) || !Array.isArray(body.sessions)) {
      return Response.json({ error: 'Invalid restore payload' }, { status: 400 });
    }

    await env.DB.batch([
      env.DB.prepare('DELETE FROM sessions'),
      env.DB.prepare('DELETE FROM teams'),
    ]);
    await upsertTeams(env.DB, body.teams);
    for (const s of body.sessions) {
      await upsertSession(env.DB, s);
    }
    return Response.json({ ok: true });
  }

  return Response.json({ error: 'Not found' }, { status: 404 });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      try {
        return await handleApiRequest(request, env, url);
      } catch (err) {
        console.error('Worker API error:', err);
        return Response.json(
          { error: err instanceof Error ? err.message : 'Internal server error' },
          { status: 500 }
        );
      }
    }

    return env.ASSETS.fetch(request);
  },
};
