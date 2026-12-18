// src/components/rider/ui.jsx
import { useEffect, useRef, useState, useCallback } from 'react';
import { Loader2, Inbox, Check } from 'lucide-react';

export const money   = (n) => `GHS ${Number(n || 0).toFixed(2)}`;
export const shortId = (id) => String(id || '').slice(-8).toUpperCase();
export const fmtTime = (d) => (d ? new Date(d).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '');
export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString() : '');
export const fmtDateTime = (d) => (d ? new Date(d).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '');
export const minsLeft = (iso) => Math.max(0, Math.ceil((new Date(iso) - Date.now()) / 60000));

// Ghana-friendly WhatsApp link: 0244123456 -> https://wa.me/233244123456
export function waLink(phone) {
  const d = String(phone || '').replace(/\D/g, '');
  if (!d) return null;
  const intl = d.startsWith('233') ? d : d.startsWith('0') ? `233${d.slice(1)}` : d;
  return `https://wa.me/${intl}`;  
}

export function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.frequency.value = 880; g.gain.value = 0.08;
    o.start(); setTimeout(() => { o.stop(); ctx.close(); }, 220);
  } catch { /* autoplay blocked – ignore */ }
}

// Fetch now, then re-fetch every `ms` while the tab is visible. ms=0 → fetch once.
export function usePolling(fn, ms = 15000, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const ref = useRef(fn); ref.current = fn;

  const seq = useRef(0);
  const run = useCallback(async () => {
    const mine = ++seq.current;            // ignore stale responses (fast filter changes)
    try { const d = await ref.current(); if (mine === seq.current) { setData(d); setError(null); } }
    catch (e) { if (mine === seq.current) setError(e.message); }
    finally { if (mine === seq.current) setLoading(false); }
  }, []);

  useEffect(() => {
    setLoading(true); run();
    if (!ms) return undefined;
    const t = setInterval(() => { if (!document.hidden) run(); }, ms);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, ms, ...deps]);

  return { data, loading, error, reload: run };
}

const BADGES = {
  ONLINE: ['#065f46', '#d1fae5'], OFFLINE: ['#374151', '#f3f4f6'], BUSY: ['#1e40af', '#dbeafe'],
  PENDING: ['#92400e', '#fef3c7'], ACCEPTED: ['#5b21b6', '#ede9fe'], RIDER_ASSIGNED: ['#1e40af', '#dbeafe'],
  PICKED_UP: ['#92400e', '#fef3c7'], IN_TRANSIT: ['#0369a1', '#e0f2fe'], ARRIVED: ['#075985', '#e0f2fe'],
  DELIVERED: ['#065f46', '#d1fae5'], CANCELLED: ['#991b1b', '#fee2e2'],
};
export function StatusBadge({ status }) {
  const [color, bg] = BADGES[status] || ['#374151', '#f3f4f6'];
  return <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 50, background: bg, color, whiteSpace: 'nowrap' }}>{String(status || '').replace(/_/g, ' ')}</span>;
}

export const card = { background: '#fff', borderRadius: 14, border: '1px solid #f0f0f0', padding: 16 };

export function Card({ title, icon, children, style }) {
  return (
    <div style={{ ...card, ...style }}>
      {title && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10, fontSize: 12, fontWeight: 800, color: '#6b7280', letterSpacing: 0.3 }}>
          {icon}{title}
        </div>
      )}
      {children}
    </div>
  );
}

export function Spinner({ pad = 60 }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 10, padding: pad, color: '#9ca3af' }}>
      <Loader2 size={20} style={{ animation: 'spin 1s linear infinite' }} /> Loading...
    </div>
  );
}

export function Empty({ icon, title, sub }) {
  return (
    <div style={{ textAlign: 'center', padding: '48px 20px', color: '#9ca3af' }}>
      <div style={{ opacity: 0.45, marginBottom: 10 }}>{icon || <Inbox size={34} />}</div>
      <div style={{ fontSize: 14, fontWeight: 700 }}>{title}</div>
      {sub && <div style={{ fontSize: 12, marginTop: 4 }}>{sub}</div>}
    </div>
  );
}

export function Btn({ children, onClick, color = '#16a34a', loading, disabled, ghost, small, style, icon }) {
  const off = loading || disabled;
  return (
    <button onClick={onClick} disabled={off}
      style={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7,
        padding: small ? '7px 14px' : '11px 20px', borderRadius: small ? 8 : 11, fontFamily: 'inherit',
        fontWeight: 700, fontSize: small ? 13 : 14, cursor: off ? 'not-allowed' : 'pointer', opacity: off ? 0.6 : 1,
        border: ghost ? `1px solid ${color}55` : 'none', background: ghost ? `${color}0d` : color, color: ghost ? color : '#fff', ...style,
      }}>
      {loading ? <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> : icon}
      {children}
    </button>
  );
}

export function StatCard({ icon, label, value, color }) {
  return (
    <div style={{ ...card, padding: '16px 18px' }}>
      <div style={{ width: 34, height: 34, borderRadius: 9, background: `${color}18`, color, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 10 }}>{icon}</div>
      <div style={{ fontSize: 20, fontWeight: 900, color: '#0f1117', letterSpacing: -0.5 }}>{value ?? '—'}</div>
      <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2, fontWeight: 600 }}>{label}</div>
    </div>
  );
}

export function ProgressTracker({ steps, labels, current, color }) {
  const idx = steps.indexOf(current);
  return (
    <Card title="Progress">
      <div style={{ display: 'flex', alignItems: 'flex-start' }}>
        {steps.map((s, i) => {
          const done = i <= idx; const now = i === idx;
          return (
            <div key={s} style={{ display: 'flex', alignItems: 'flex-start', flex: i === steps.length - 1 ? '0 0 auto' : 1 }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 54 }}>
                <div style={{ width: now ? 28 : 22, height: now ? 28 : 22, borderRadius: '50%', background: done ? color : '#f3f4f6', color: done ? '#fff' : '#9ca3af', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 800, boxShadow: now ? `0 0 0 4px ${color}30` : 'none', transition: 'all .3s' }}>
                  {done ? <Check size={13} /> : i + 1}
                </div>
                <div style={{ fontSize: 9.5, marginTop: 6, textAlign: 'center', fontWeight: now ? 800 : 600, color: now ? color : done ? '#0f1117' : '#9ca3af' }}>{labels[s]}</div>
              </div>
              {i < steps.length - 1 && <div style={{ flex: 1, height: 2, marginTop: 11, background: i < idx ? color : '#e5e7eb', transition: 'all .4s' }} />}
            </div>
          );
        })}
      </div>
    </Card>
  );
}