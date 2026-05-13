'use client';

import React, { useState, useEffect, useCallback } from 'react';

// ─── Types ─────────────────────────────────────────────────────────────────

interface HistoryPoint { status: string; response_ms: number; timestamp: string; }
interface Service {
  id: string; name: string; description: string; group: string;
  status: string; response_ms: number; uptime: number;
  history: HistoryPoint[]; error?: string | null; lastChecked: string;
}
interface StatusData {
  overall: string; services: Service[];
  site: { name: string; tagline: string; logo: string };
  refreshInterval: number; timestamp: string;
}
interface Announcement {
  id: number; title: string; message: string;
  type: string; active: number; created_at: string;
}

// ─── Helpers ───────────────────────────────────────────────────────────────

const statusLabel = (s: string) =>
  s === 'up' ? 'Operational' : s === 'degraded' ? 'Degraded' : s === 'down' ? 'Down' : 'Unknown';

const overallLabel = (o: string) =>
  o === 'operational' ? 'All Systems Operational'
  : o === 'partial'   ? 'Partial Outage'
  : o === 'down'      ? 'Major Outage'
  : 'Checking…';

const overallColor = (o: string) =>
  o === 'operational' ? 'var(--green)'
  : o === 'partial'   ? 'var(--yellow)'
  : o === 'down'      ? 'var(--red)'
  : 'var(--muted)';

const annIcon: Record<string, string> = {
  info: 'ℹ️', warning: '⚠️', maintenance: '🔧', incident: '🔴',
};

// ─── UptimeBar ─────────────────────────────────────────────────────────────

function UptimeBar({ history, total = 90 }: { history: HistoryPoint[]; total?: number }) {
  const [tip, setTip] = useState<{ idx: number; x: number; y: number } | null>(null);
  const safe   = Array.isArray(history) ? history.slice(-total) : [];
  const empty  = Math.max(0, total - safe.length);
  const bars   = [...Array(empty).fill(null), ...safe];

  return (
    <div className="relative">
      <div className="flex gap-[2px] items-end h-5">
        {bars.map((b, i) => (
          <div
            key={i}
            className={`flex-1 rounded-[1px] h-full cursor-default hover:opacity-70 transition-opacity ${
              b == null       ? 'bar-empty opacity-25'
              : b.status === 'up'       ? 'bar-up'
              : b.status === 'degraded' ? 'bar-degraded'
              : 'bar-down'
            }`}
            onMouseEnter={e => b && setTip({ idx: i, x: e.clientX, y: e.clientY })}
            onMouseMove={e  => b && setTip({ idx: i, x: e.clientX, y: e.clientY })}
            onMouseLeave={() => setTip(null)}
          />
        ))}
      </div>

      {tip !== null && bars[tip.idx] && (
        <div
          className="fixed z-50 pointer-events-none card px-2.5 py-1.5 text-xs shadow-xl"
          style={{ left: tip.x + 12, top: tip.y - 36 }}
        >
          <span className={`status-${bars[tip.idx]!.status} font-semibold`}>
            {statusLabel(bars[tip.idx]!.status)}
          </span>
          <span className="text-[var(--muted)] ml-2">{bars[tip.idx]!.response_ms}ms</span>
          <div className="text-[var(--muted)] text-[10px] mt-0.5">
            {new Date(bars[tip.idx]!.timestamp).toLocaleString()}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── ServiceCard ───────────────────────────────────────────────────────────

function ServiceCard({ svc, delay }: { svc: Service; delay: number }) {
  return (
    <div
      className="card p-5 fade-up hover:border-[var(--accent)] transition-colors duration-300"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start justify-between mb-3 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 animate-pulse-dot dot-${svc.status}`} />
          <span className="font-display font-semibold text-sm text-[var(--text)] truncate">{svc.name}</span>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0 text-xs">
          <span className="text-[var(--muted)]">{svc.response_ms}ms</span>
          <span className={`font-semibold status-${svc.status}`}>{statusLabel(svc.status)}</span>
        </div>
      </div>

      <p className="text-[11px] text-[var(--muted)] mb-4 leading-relaxed">{svc.description}</p>

      <UptimeBar history={svc.history ?? []} />

      <div className="flex justify-between mt-2 text-[10px] text-[var(--muted)]">
        <span>last 90 checks</span>
        <span>
          <span className={`status-${svc.status} font-medium`}>{svc.uptime?.toFixed(2) ?? '100.00'}%</span>{' '}uptime
        </span>
      </div>

      {svc.error && (
        <div className="mt-3 px-3 py-2 rounded-lg bg-[rgba(248,113,113,0.06)] border border-[rgba(248,113,113,0.2)] text-[11px] text-[var(--red)] break-all">
          {svc.error}
        </div>
      )}
    </div>
  );
}

// ─── AnnouncementBanner ────────────────────────────────────────────────────

function AnnouncementBanner({ ann }: { ann: Announcement }) {
  return (
    <div className={`ann-${ann.type} border rounded-xl px-4 py-3 mb-3 fade-up`}>
      <div className="flex gap-2.5 items-start">
        <span className="text-base leading-tight mt-0.5 flex-shrink-0">{annIcon[ann.type] ?? 'ℹ️'}</span>
        <div>
          <p className="font-display font-semibold text-sm text-[var(--text)]">{ann.title}</p>
          <p className="text-xs text-[var(--muted)] mt-0.5 leading-relaxed whitespace-pre-wrap">{ann.message}</p>
        </div>
      </div>
    </div>
  );
}

// ─── Countdown ─────────────────────────────────────────────────────────────

function Countdown({ to }: { to: number }) {
  const [left, setLeft] = useState(to);
  useEffect(() => {
    setLeft(to);
    const id = setInterval(() => setLeft(p => Math.max(0, p - 1)), 1000);
    return () => clearInterval(id);
  }, [to]);
  return <>{left}s</>;
}

// ─── Page ──────────────────────────────────────────────────────────────────

export default function StatusPage() {
  const [data, setData]               = useState<StatusData | null>(null);
  const [announcements, setAnn]       = useState<Announcement[]>([]);
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState<string | null>(null);
  const [nextRefresh, setNextRefresh] = useState(30);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [statusRes, annRes] = await Promise.all([
        fetch('/api/status', { cache: 'no-store' }),
        fetch('/api/announcements', { cache: 'no-store' }),
      ]);

      // Always parse even on error — error body has {overall,services:[]}
      const statusJson: StatusData = await statusRes.json();
      const annJson = await annRes.json().catch(() => ({ announcements: [] }));

      // Guard: ensure services is always an array
      if (!Array.isArray(statusJson.services)) {
        statusJson.services = [];
      }

      setData(statusJson);
      setAnn(annJson.announcements ?? []);
      setLastUpdated(new Date());
      setNextRefresh(statusJson.refreshInterval ?? 30);
    } catch (e: any) {
      setError(e.message ?? 'Failed to reach status API');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  useEffect(() => {
    const interval = setInterval(fetchAll, (data?.refreshInterval ?? 30) * 1_000);
    return () => clearInterval(interval);
  }, [data?.refreshInterval, fetchAll]);

  // Group services by their "group" field — safe even when services = []
  const groups: [string, Service[]][] = data?.services?.length
    ? Object.entries(
        data.services.reduce<Record<string, Service[]>>((acc, svc) => {
          (acc[svc.group] = acc[svc.group] ?? []).push(svc);
          return acc;
        }, {})
      )
    : [];

  return (
    <div className="min-h-screen px-4 py-8 max-w-4xl mx-auto">

      {/* Announcement banners */}
      {announcements.length > 0 && (
        <div className="mb-8">
          {announcements.map(a => <AnnouncementBanner key={a.id} ann={a} />)}
        </div>
      )}

      {/* Header */}
      <div className="mb-10 fade-up">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <h1 className="font-display text-3xl font-extrabold text-[var(--text)] leading-tight">
              {data?.site?.logo ?? '🐄'} {data?.site?.name ?? 'BuffCowLand'}
            </h1>
            <p className="text-[var(--muted)] text-sm mt-1">System Status</p>
          </div>

          {data && (
            <div
              className="card px-4 py-2.5 flex items-center gap-2.5"
              style={{ borderColor: overallColor(data.overall) + '50' }}
            >
              <div
                className="w-2.5 h-2.5 rounded-full animate-pulse-dot"
                style={{
                  background: overallColor(data.overall),
                  boxShadow: `0 0 8px ${overallColor(data.overall)}`,
                }}
              />
              <span
                className="font-display font-semibold text-sm"
                style={{ color: overallColor(data.overall) }}
              >
                {overallLabel(data.overall)}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="card p-4 mb-6 border-[rgba(248,113,113,0.3)] bg-[rgba(248,113,113,0.06)] text-[var(--red)] text-sm fade-up">
          ⚠ {error} —{' '}
          <button onClick={fetchAll} className="underline hover:no-underline">retry</button>
        </div>
      )}

      {/* Loading spinner */}
      {loading && !data && (
        <div className="flex flex-col items-center justify-center py-24 gap-4 text-[var(--muted)]">
          <div className="w-7 h-7 border-2 border-[var(--border)] border-t-[var(--accent)] rounded-full animate-spin" />
          <span className="text-sm">Pinging services…</span>
        </div>
      )}

      {/* Service groups */}
      {groups.map(([group, svcs], gi) => (
        <div key={group} className="mb-8 fade-up" style={{ animationDelay: `${gi * 60}ms` }}>
          <div className="flex items-center gap-3 mb-4">
            <p className="text-[10px] font-semibold tracking-widest text-[var(--muted)] uppercase">{group}</p>
            <div className="flex-1 h-px bg-[var(--border)]" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {svcs.map((svc, si) => (
              <ServiceCard key={svc.id} svc={svc} delay={si * 50} />
            ))}
          </div>
        </div>
      ))}

      {/* No data / empty state */}
      {!loading && !error && groups.length === 0 && (
        <div className="card p-8 text-center text-[var(--muted)] text-sm fade-up">
          No service data yet. First ping in progress…
        </div>
      )}

      {/* Footer */}
      {!loading && (
        <div className="mt-10 flex items-center justify-between text-[11px] text-[var(--muted)] border-t border-[var(--border)] pt-4 flex-wrap gap-2">
          <span>
            {lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString()}` : 'Updating…'}
          </span>
          <div className="flex items-center gap-3">
            <span>Refreshing in <Countdown to={nextRefresh} /></span>
            <button
              onClick={fetchAll}
              className="px-3 py-1 rounded-lg border border-[var(--border)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors text-[11px]"
            >
              Refresh now
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
