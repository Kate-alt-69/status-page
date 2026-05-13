'use client';

import React, { useState, useEffect, useCallback } from 'react';

interface Announcement {
  id: number; title: string; message: string;
  type: string; active: number; created_at: string;
}

interface ServiceStatus {
  id: string; name: string; status: string;
  response_ms: number; uptime: number;
}

const TYPE_COLORS: Record<string, string> = {
  info:        'rgba(56,189,248,0.15)',
  warning:     'rgba(251,191,36,0.15)',
  maintenance: 'rgba(167,139,250,0.15)',
  incident:    'rgba(248,113,113,0.15)',
};
const TYPE_ICON: Record<string, string> = {
  info: 'ℹ️', warning: '⚠️', maintenance: '🔧', incident: '🔴',
};

function StatusDot({ s }: { s: string }) {
  const c = s === 'up' ? 'var(--green)' : s === 'degraded' ? 'var(--yellow)' : s === 'down' ? 'var(--red)' : 'var(--muted)';
  return <span style={{ display:'inline-block', width:8, height:8, borderRadius:'50%', background:c, boxShadow:`0 0 6px ${c}`, marginRight:6 }} />;
}

export default function AdminPage() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [secret, setSecret] = useState('');
  const [loginErr, setLoginErr] = useState('');
  const [logging, setLogging] = useState(false);

  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [services, setServices] = useState<ServiceStatus[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  // Form
  const [form, setForm] = useState({ title: '', message: '', type: 'maintenance', active: true });
  const [submitting, setSubmitting] = useState(false);
  const [formMsg, setFormMsg] = useState('');

  // Edit
  const [editing, setEditing] = useState<Announcement | null>(null);

  // ── Check auth on mount ──────────────────────────────────────────────────
  useEffect(() => {
    fetch('/api/admin/announcements')
      .then(r => { setAuthed(r.status !== 401); })
      .catch(() => setAuthed(false));
  }, []);

  // ── Load data ────────────────────────────────────────────────────────────
  const loadData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [annRes, statusRes] = await Promise.all([
        fetch('/api/admin/announcements'),
        fetch('/api/status'),
      ]);
      const ann = await annRes.json();
      const status = await statusRes.json();
      setAnnouncements(ann.announcements ?? []);
      setServices(status.services ?? []);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (authed) loadData();
  }, [authed, loadData]);

  // ── Login ────────────────────────────────────────────────────────────────
  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLogging(true); setLoginErr('');
    try {
      const r = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ secret }),
      });
      if (r.ok) { setAuthed(true); }
      else { setLoginErr('Wrong secret. Try again.'); }
    } finally {
      setLogging(false);
    }
  }

  // ── Logout ───────────────────────────────────────────────────────────────
  async function handleLogout() {
    await fetch('/api/admin/logout', { method: 'POST' });
    setAuthed(false);
  }

  // ── Create / Edit announcement ───────────────────────────────────────────
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true); setFormMsg('');
    try {
      const url = editing
        ? `/api/admin/announcements/${editing.id}`
        : '/api/admin/announcements';
      const method = editing ? 'PATCH' : 'POST';
      const r = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, active: form.active ? 1 : 0 }),
      });
      if (r.ok) {
        setFormMsg(editing ? '✓ Updated' : '✓ Posted');
        setForm({ title: '', message: '', type: 'maintenance', active: true });
        setEditing(null);
        await loadData();
      } else {
        const d = await r.json();
        setFormMsg(`✗ ${d.error}`);
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: number) {
    if (!confirm('Delete this announcement?')) return;
    await fetch(`/api/admin/announcements/${id}`, { method: 'DELETE' });
    loadData();
  }

  async function toggleActive(ann: Announcement) {
    await fetch(`/api/admin/announcements/${ann.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: ann.active ? 0 : 1 }),
    });
    loadData();
  }

  function startEdit(ann: Announcement) {
    setEditing(ann);
    setForm({ title: ann.title, message: ann.message, type: ann.type, active: !!ann.active });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ── Render: loading ──────────────────────────────────────────────────────
  if (authed === null) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-[var(--border)] border-t-[var(--accent)] rounded-full animate-spin" />
      </div>
    );
  }

  // ── Render: login ────────────────────────────────────────────────────────
  if (!authed) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="card w-full max-w-sm p-8 fade-up">
          <div className="mb-6 text-center">
            <span className="text-4xl">🐄</span>
            <h1 className="font-display font-bold text-xl text-[var(--text)] mt-2">BCL Admin</h1>
            <p className="text-xs text-[var(--muted)] mt-1">Status Dashboard</p>
          </div>
          <form onSubmit={handleLogin} className="flex flex-col gap-3">
            <input
              type="password"
              placeholder="Dashboard secret…"
              value={secret}
              onChange={e => setSecret(e.target.value)}
              className="bg-[var(--bg)] border border-[var(--border)] rounded-lg px-4 py-2.5 text-sm text-[var(--text)] placeholder-[var(--muted)] outline-none focus:border-[var(--accent)] transition-colors"
              required
            />
            {loginErr && <p className="text-xs text-[var(--red)]">{loginErr}</p>}
            <button
              type="submit"
              disabled={logging}
              className="bg-[var(--accent)] text-[var(--bg)] font-display font-semibold text-sm rounded-lg py-2.5 hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {logging ? 'Checking…' : 'Enter'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ── Render: dashboard ────────────────────────────────────────────────────
  return (
    <div className="min-h-screen px-4 py-8 max-w-3xl mx-auto">

      {/* Header */}
      <div className="flex items-center justify-between mb-8 fade-up">
        <div>
          <h1 className="font-display font-extrabold text-2xl text-[var(--text)]">🐄 BCL Admin</h1>
          <p className="text-xs text-[var(--muted)] mt-0.5">Status Dashboard</p>
        </div>
        <div className="flex gap-2">
          <a
            href="/"
            className="text-xs px-3 py-1.5 rounded-lg border border-[var(--border)] hover:border-[var(--accent)] text-[var(--muted)] hover:text-[var(--accent)] transition-colors"
          >
            ← Public Page
          </a>
          <button
            onClick={handleLogout}
            className="text-xs px-3 py-1.5 rounded-lg border border-[var(--border)] hover:border-[var(--red)] text-[var(--muted)] hover:text-[var(--red)] transition-colors"
          >
            Logout
          </button>
        </div>
      </div>

      {/* Service status overview */}
      <div className="card p-5 mb-6 fade-up" style={{ animationDelay: '50ms' }}>
        <h2 className="font-display font-semibold text-sm text-[var(--text)] mb-4 uppercase tracking-wider">
          Live Service Status
        </h2>
        {loadingData && services.length === 0 ? (
          <p className="text-xs text-[var(--muted)]">Loading…</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {services.map(svc => (
              <div key={svc.id} className="flex items-center justify-between px-3 py-2 rounded-lg bg-[var(--bg)] border border-[var(--border)]">
                <div className="flex items-center gap-1.5 text-xs">
                  <StatusDot s={svc.status} />
                  <span className="text-[var(--text)]">{svc.name}</span>
                </div>
                <div className="flex items-center gap-3 text-[10px] text-[var(--muted)]">
                  <span>{svc.response_ms}ms</span>
                  <span>{svc.uptime.toFixed(1)}%</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Announcement form */}
      <div className="card p-5 mb-6 fade-up" style={{ animationDelay: '100ms' }}>
        <h2 className="font-display font-semibold text-sm text-[var(--text)] mb-4 uppercase tracking-wider">
          {editing ? '✏️ Edit Announcement' : '+ New Announcement'}
        </h2>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <input
            type="text"
            placeholder="Title — e.g. Scheduled Maintenance"
            value={form.title}
            onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
            required
            className="bg-[var(--bg)] border border-[var(--border)] rounded-lg px-4 py-2.5 text-sm text-[var(--text)] placeholder-[var(--muted)] outline-none focus:border-[var(--accent)] transition-colors"
          />
          <textarea
            placeholder="Message — e.g. API will be down for maintenance from 10AM to 12PM today."
            value={form.message}
            onChange={e => setForm(f => ({ ...f, message: e.target.value }))}
            required
            rows={3}
            className="bg-[var(--bg)] border border-[var(--border)] rounded-lg px-4 py-2.5 text-sm text-[var(--text)] placeholder-[var(--muted)] outline-none focus:border-[var(--accent)] transition-colors resize-none"
          />
          <div className="flex gap-3 flex-wrap">
            <select
              value={form.type}
              onChange={e => setForm(f => ({ ...f, type: e.target.value }))}
              className="bg-[var(--bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--text)] outline-none focus:border-[var(--accent)] transition-colors"
            >
              <option value="info">ℹ️ Info</option>
              <option value="warning">⚠️ Warning</option>
              <option value="maintenance">🔧 Maintenance</option>
              <option value="incident">🔴 Incident</option>
            </select>

            <label className="flex items-center gap-2 text-sm text-[var(--muted)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={form.active}
                onChange={e => setForm(f => ({ ...f, active: e.target.checked }))}
                className="w-4 h-4 accent-[var(--accent)]"
              />
              Active (show on public page)
            </label>
          </div>

          {formMsg && (
            <p className={`text-xs ${formMsg.startsWith('✓') ? 'text-[var(--green)]' : 'text-[var(--red)]'}`}>
              {formMsg}
            </p>
          )}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-[var(--accent)] text-[var(--bg)] font-display font-semibold text-sm rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {submitting ? 'Saving…' : editing ? 'Update' : 'Post'}
            </button>
            {editing && (
              <button
                type="button"
                onClick={() => { setEditing(null); setForm({ title:'', message:'', type:'maintenance', active:true }); setFormMsg(''); }}
                className="px-4 py-2 border border-[var(--border)] text-[var(--muted)] text-sm rounded-lg hover:border-[var(--red)] hover:text-[var(--red)] transition-colors"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Announcements list */}
      <div className="fade-up" style={{ animationDelay: '150ms' }}>
        <h2 className="font-display font-semibold text-sm text-[var(--text)] mb-3 uppercase tracking-wider">
          All Announcements ({announcements.length})
        </h2>
        {announcements.length === 0 ? (
          <div className="card p-6 text-center text-xs text-[var(--muted)]">
            No announcements yet. Use the form above to post one.
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {announcements.map(ann => (
              <div
                key={ann.id}
                className="card p-4 flex items-start justify-between gap-4"
                style={{ background: TYPE_COLORS[ann.type] ?? 'var(--card)' }}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="text-base">{TYPE_ICON[ann.type]}</span>
                    <span className="font-display font-semibold text-sm text-[var(--text)] truncate">{ann.title}</span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full border ${
                        ann.active
                          ? 'border-[var(--green)] text-[var(--green)]'
                          : 'border-[var(--border)] text-[var(--muted)]'
                      }`}
                    >
                      {ann.active ? 'Active' : 'Hidden'}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--muted)] leading-relaxed">{ann.message}</p>
                  <p className="text-[10px] text-[var(--muted)] mt-1.5">
                    {new Date(ann.created_at).toLocaleString()}
                  </p>
                </div>
                <div className="flex flex-col gap-1 flex-shrink-0">
                  <button
                    onClick={() => toggleActive(ann)}
                    className="text-[10px] px-2 py-1 rounded border border-[var(--border)] hover:border-[var(--accent)] text-[var(--muted)] hover:text-[var(--accent)] transition-colors whitespace-nowrap"
                  >
                    {ann.active ? 'Hide' : 'Show'}
                  </button>
                  <button
                    onClick={() => startEdit(ann)}
                    className="text-[10px] px-2 py-1 rounded border border-[var(--border)] hover:border-[var(--yellow)] text-[var(--muted)] hover:text-[var(--yellow)] transition-colors"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(ann.id)}
                    className="text-[10px] px-2 py-1 rounded border border-[var(--border)] hover:border-[var(--red)] text-[var(--muted)] hover:text-[var(--red)] transition-colors"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <p className="text-[10px] text-[var(--muted)] text-center mt-8">
        BCL Admin • <a href="https://api.httpsbuffcowland.in/health" target="_blank" rel="noreferrer" className="hover:text-[var(--accent)] transition-colors">api.httpsbuffcowland.in</a>
      </p>
    </div>
  );
}
