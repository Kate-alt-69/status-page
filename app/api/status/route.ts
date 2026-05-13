import { NextResponse } from 'next/server';
import { getConfig } from '@/lib/config';
import { uploadSnapshot } from '@/lib/cloudSync';

// DB is optional — if better-sqlite3 native binary is missing we still serve pings
let db: {
  initDb: () => void;
  saveCheck: (...a: any[]) => void;
  getLastChecked: (id: string) => string | null;
  getServiceHistory: (id: string, n: number) => any[];
  getServiceUptime: (id: string, n: number) => number;
} | null = null;

try {
  // Dynamic require so module load failures don't kill the route
  db = require('@/lib/db');
  db!.initDb();
} catch (e) {
  console.warn('[status] SQLite unavailable — running without history:', (e as Error).message);
}

const TTL_MS = 25_000;

async function ping(url: string, expectedStatus: number, timeout: number) {
  const start = Date.now();
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(timeout),
      cache: 'no-store',
      headers: { 'User-Agent': 'BCL-StatusPage/2.0' },
    });
    const ms = Date.now() - start;
    const ok = res.status === expectedStatus || res.status < 400;
    return { status: ok ? 'up' : 'degraded', response_ms: ms, status_code: res.status, error: null as string | null };
  } catch (err: any) {
    return { status: 'down', response_ms: Date.now() - start, status_code: null, error: err.message as string };
  }
}

export async function GET() {
  try {
    const cfg = getConfig();
    const now = Date.now();

    const services = await Promise.all(
      cfg.services.map(async (svc) => {
        // Check TTL cache in DB (skip if DB unavailable)
        let stale = true;
        if (db) {
          try {
            const lastChecked = db.getLastChecked(svc.id);
            stale = !lastChecked || now - new Date(lastChecked).getTime() > TTL_MS;
          } catch { /* DB error — always ping */ }
        }

        let result: { status: string; response_ms: number; status_code: number | null; error: string | null };

        if (stale) {
          result = await ping(svc.url, svc.expectedStatus, svc.timeout);
          if (db) {
            try { db.saveCheck(svc.id, result.status, result.response_ms, result.status_code, result.error); }
            catch { /* ignore DB write errors */ }
          }
        } else {
          const hist = db?.getServiceHistory(svc.id, 1) ?? [];
          const cached = hist[0];
          result = cached
            ? { status: cached.status, response_ms: cached.response_ms, status_code: null, error: null }
            : { status: 'unknown', response_ms: 0, status_code: null, error: null };
        }

        let history: any[] = [];
        let uptime = 100;
        if (db) {
          try {
            history = db.getServiceHistory(svc.id, cfg.historyLength);
            uptime = db.getServiceUptime(svc.id, cfg.historyLength);
          } catch { /* no history available */ }
        }

        return {
          id: svc.id,
          name: svc.name,
          description: svc.description,
          group: svc.group,
          status: result.status,
          response_ms: result.response_ms,
          error: result.error,
          uptime: parseFloat(uptime.toFixed(2)),
          history,
          lastChecked: new Date().toISOString(),
        };
      })
    );

    const statuses = services.map((s) => s.status);
    const overall =
      statuses.every((s) => s === 'up') ? 'operational'
      : statuses.some((s) => s === 'up') ? 'partial'
      : 'down';

    const payload = {
      overall,
      services,
      site: cfg.site,
      refreshInterval: cfg.refreshInterval,
      timestamp: new Date().toISOString(),
    };

    // Fire-and-forget cloud sync (doesn't block the response)
    uploadSnapshot(payload).catch((e: Error) =>
      console.warn('[status] Cloud sync skipped:', e.message)
    );

    return NextResponse.json(payload);
  } catch (err: any) {
    console.error('[status] Fatal:', err);
    return NextResponse.json(
      { error: err.message, overall: 'unknown', services: [], timestamp: new Date().toISOString() },
      { status: 500 }
    );
  }
}
