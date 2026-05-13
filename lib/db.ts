import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.join(process.cwd(), 'bcl_status.db');

function getDb() {
  return new Database(dbPath);
}

export function initDb() {
  const db = getDb();
  db.exec(`
    CREATE TABLE IF NOT EXISTS health_checks (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      service_id TEXT    NOT NULL,
      timestamp  DATETIME DEFAULT CURRENT_TIMESTAMP,
      status     TEXT    NOT NULL,
      response_ms INTEGER NOT NULL,
      status_code INTEGER,
      error      TEXT
    );

    CREATE TABLE IF NOT EXISTS service_cache (
      service_id    TEXT PRIMARY KEY,
      status        TEXT NOT NULL,
      response_ms   INTEGER,
      status_code   INTEGER,
      error         TEXT,
      last_checked  DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      title      TEXT NOT NULL,
      message    TEXT NOT NULL,
      type       TEXT NOT NULL DEFAULT 'info',
      active     INTEGER NOT NULL DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_hc_service_time
      ON health_checks(service_id, timestamp DESC);
  `);
  db.close();
}

export function saveCheck(
  serviceId: string,
  status: string,
  responseMs: number,
  statusCode: number | null,
  error: string | null
) {
  const db = getDb();
  db.prepare(
    'INSERT INTO health_checks (service_id, status, response_ms, status_code, error) VALUES (?, ?, ?, ?, ?)'
  ).run(serviceId, status, responseMs, statusCode, error);

  const exists = db.prepare('SELECT 1 FROM service_cache WHERE service_id = ?').get(serviceId);
  if (exists) {
    db.prepare(
      'UPDATE service_cache SET status = ?, response_ms = ?, status_code = ?, error = ?, last_checked = CURRENT_TIMESTAMP WHERE service_id = ?'
    ).run(status, responseMs, statusCode, error, serviceId);
  } else {
    db.prepare(
      'INSERT INTO service_cache (service_id, status, response_ms, status_code, error) VALUES (?, ?, ?, ?, ?)'
    ).run(serviceId, status, responseMs, statusCode, error);
  }
  db.close();
}

export function getLastChecked(serviceId: string): string | null {
  const db = getDb();
  const row = db.prepare('SELECT last_checked FROM service_cache WHERE service_id = ?').get(serviceId) as any;
  db.close();
  return row?.last_checked ?? null;
}

export function getServiceHistory(serviceId: string, limit = 90): Array<{ status: string; response_ms: number; timestamp: string }> {
  const db = getDb();
  const rows = db.prepare(
    'SELECT status, response_ms, timestamp FROM health_checks WHERE service_id = ? ORDER BY timestamp DESC LIMIT ?'
  ).all(serviceId, limit) as any[];
  db.close();
  return rows.reverse();
}

export function getServiceUptime(serviceId: string, limit = 90): number {
  const db = getDb();
  const row = db.prepare(
    'SELECT COUNT(*) as total, SUM(CASE WHEN status = "up" THEN 1 ELSE 0 END) as up_count FROM (SELECT status FROM health_checks WHERE service_id = ? ORDER BY timestamp DESC LIMIT ?)'
  ).get(serviceId, limit) as any;
  db.close();
  if (!row || row.total === 0) return 100;
  return (row.up_count / row.total) * 100;
}

export interface Announcement {
  id: number;
  title: string;
  message: string;
  type: string;
  active: number;
  created_at: string;
  updated_at: string;
}

export function getActiveAnnouncements(): Announcement[] {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM announcements WHERE active = 1 ORDER BY created_at DESC').all() as Announcement[];
  db.close();
  return rows;
}

export function getAllAnnouncements(): Announcement[] {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM announcements ORDER BY created_at DESC').all() as Announcement[];
  db.close();
  return rows;
}

export function createAnnouncement(title: string, message: string, type: string, active: number): Announcement {
  const db = getDb();
  const result = db.prepare(
    'INSERT INTO announcements (title, message, type, active) VALUES (?, ?, ?, ?)'
  ).run(title, message, type, active);
  const row = db.prepare('SELECT * FROM announcements WHERE id = ?').get(result.lastInsertRowid) as Announcement;
  db.close();
  return row;
}

export function updateAnnouncement(id: number, fields: Partial<Pick<Announcement, 'title' | 'message' | 'type' | 'active'>>): Announcement | null {
  const db = getDb();
  const sets: string[] = [];
  const vals: any[] = [];
  for (const [k, v] of Object.entries(fields)) {
    sets.push(`${k} = ?`);
    vals.push(v);
  }
  sets.push('updated_at = CURRENT_TIMESTAMP');
  vals.push(id);
  db.prepare(`UPDATE announcements SET ${sets.join(', ')} WHERE id = ?`).run(...vals);
  const row = db.prepare('SELECT * FROM announcements WHERE id = ?').get(id) as Announcement | null;
  db.close();
  return row;
}

export function deleteAnnouncement(id: number): boolean {
  const db = getDb();
  const result = db.prepare('DELETE FROM announcements WHERE id = ?').run(id);
  db.close();
  return result.changes > 0;
}
