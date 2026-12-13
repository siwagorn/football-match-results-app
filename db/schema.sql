-- ----------------------------------------------------
-- CLOUDFLARE D1 (SQLite) DATABASE SCHEMA
-- Run locally:  npx wrangler d1 execute football-db --local --file=db/schema.sql
-- Run remotely: npx wrangler d1 execute football-db --remote --file=db/schema.sql
-- ----------------------------------------------------

-- 1. Create teams table
CREATE TABLE IF NOT EXISTS teams (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    color TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 2. Create sessions table
CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    date TEXT NOT NULL,
    month TEXT NOT NULL,
    matches TEXT NOT NULL DEFAULT '[]',
    team_players TEXT NOT NULL DEFAULT '{}',
    match_mode TEXT NOT NULL DEFAULT 'fixed',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 3. Insert Default Teams
INSERT INTO teams (id, name, color) VALUES
('team-1', 'ทีมสีน้ำเงิน', '#3b82f6'),
('team-2', 'ทีมสีแดง', '#ef4444'),
('team-3', 'ทีมสีเขียว', '#10b981'),
('team-4', 'ทีมสีเหลือง', '#f59e0b')
ON CONFLICT (id) DO UPDATE SET
    name = excluded.name,
    color = excluded.color;
