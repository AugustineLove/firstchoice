// src/components/rider/RiderHistory.jsx
// Complete history page: summary + trends + filters + day-grouped list + server pagination + CSV export.
import { useEffect, useMemo, useState } from 'react';
import { Download, Search, X, ChevronLeft, ChevronRight, TrendingUp, TrendingDown, Store, Package, ShoppingBag, Wallet, CheckCircle2, Gauge, Percent, Trophy, Repeat } from 'lucide-react';
import { Btn, Spinner, Empty, StatusBadge, usePolling, money, fmtTime, shortId, card } from './ui';

const iso = (d) => d.toISOString().slice(0, 10); // Ghana = GMT, so UTC days == local days

const PRESETS = [['today', 'Today'], ['7d', '7 days'], ['30d', '30 days'], ['90d', '90 days'], ['month', 'This month'], ['all', 'All time'], ['custom', 'Custom']];
function rangeFor(preset, custom) {
  const now = new Date(); const t = iso(now);
  const back = (n) => iso(new Date(now.getTime() - n * 864e5));
  switch (preset) {
    case 'today': return { from: t, to: t };
    case '7d': return { from: back(6), to: t };
    case '30d': return { from: back(29), to: t };
    case '90d': return { from: back(89), to: t };
    case 'month': return { from: `${t.slice(0, 8)}01`, to: t };
    case 'custom': return { from: custom.from || undefined, to: custom.to || undefined };
    default: return {};
  }
}

const STATUS_OPTS = [['finished', 'Finished'], ['completed', 'Delivered'], ['cancelled', 'Cancelled'], ['active', 'In progress'], ['all', 'Everything']];
const KIND_OPTS = [['all', 'All'], ['order', 'Orders'], ['delivery', 'Deliveries']];
const PAY_OPTS = [['', 'Any payment'], ['CASH', 'Cash'], ['MOMO', 'MoMo']];
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const fmtDay = (k) => new Date(`${k}T00:00:00Z`).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const fmtShort = (k) => new Date(`${k}T00:00:00Z`).toLocaleDateString([], { day: 'numeric', month: 'short', timeZone: 'UTC' });
const fmtMonth = (k) => new Date(`${k}-01T00:00:00Z`).toLocaleDateString([], { month: 'short', year: '2-digit', timeZone: 'UTC' });
const delta = (cur, prev) => (prev > 0 ? Math.round(((cur - prev) / prev) * 100) : null);

/* ── small building blocks ── */
function Stat({ icon, label, value, sub, color, change }) {
  return (
    <div style={{ ...card, padding: '14px 16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <div style={{ width: 30, height: 30, borderRadius: 8, background: `${color}18`, color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{icon}</div>
        <div style={{ fontSize: 11.5, color: '#6b7280', fontWeight: 700 }}>{label}</div>
      </div>
      <div style={{ fontSize: 21, fontWeight: 900, color: '#0f1117', letterSpacing: -0.5 }}>{value}</div>
      {change !== undefined && change !== null ? (
        <div style={{ fontSize: 11, fontWeight: 700, marginTop: 3, color: change >= 0 ? '#16a34a' : '#dc2626', display: 'flex', alignItems: 'center', gap: 3 }}>
          {change >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />} {Math.abs(change)}% vs previous period
        </div>
      ) : sub ? <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 3 }}>{sub}</div> : null}
    </div>
  );
}

function Bars({ data, color, height = 110, fmt = (v) => v }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const every = Math.max(1, Math.ceil(data.length / 8));
  const gap = data.length > 40 ? 1 : 3;
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap, height }}>
        {data.map((d, i) => (
          <div key={i} title={`${d.label}: ${fmt(d.value)}`}
            style={{ flex: 1, minWidth: 2, height: `${d.value ? Math.max(4, (d.value / max) * 100) : 1.5}%`, background: d.value ? color : '#eef0f2', borderRadius: '3px 3px 0 0', transition: 'height .3s' }} />
        ))}
      </div>
      <div style={{ display: 'flex', gap, marginTop: 5 }}>
        {data.map((d, i) => (
          <div key={i} style={{ flex: 1, minWidth: 2, fontSize: 9, color: '#9ca3af', textAlign: 'center', whiteSpace: 'nowrap' }}>{i % every === 0 ? d.short : ''}</div>
        ))}
      </div>
    </div>
  );
}

function Panel({ title, children, style }) {
  return <div style={{ ...card, ...style }}><div style={{ fontSize: 12, fontWeight: 800, color: '#6b7280', marginBottom: 12, letterSpacing: 0.3 }}>{title}</div>{children}</div>;
}

function Pager({ page, totalPages, onPage }) {
  const nums = [...new Set([1, totalPages, page - 1, page, page + 1])].filter((n) => n >= 1 && n <= totalPages).sort((a, b) => a - b);
  const items = [];
  nums.forEach((n, i) => { if (i && n - nums[i - 1] > 1) items.push('…'); items.push(n); });
  const b = (on, off) => ({ minWidth: 34, height: 34, borderRadius: 8, border: `1px solid ${on ? '#16a34a' : '#e5e7eb'}`, background: on ? '#16a34a' : '#fff', color: on ? '#fff' : '#374151', fontWeight: 700, fontSize: 13, cursor: off ? 'not-allowed' : 'pointer', opacity: off ? 0.45 : 1, fontFamily: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center' });
  return (
    <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
      <button style={b(false, page <= 1)} disabled={page <= 1} onClick={() => onPage(page - 1)}><ChevronLeft size={16} /></button>
      {items.map((n, i) => n === '…' ? <span key={`g${i}`} style={{ color: '#9ca3af' }}>…</span> : <button key={n} style={b(n === page)} onClick={() => onPage(n)}>{n}</button>)}
      <button style={b(false, page >= totalPages)} disabled={page >= totalPages} onClick={() => onPage(page + 1)}><ChevronRight size={16} /></button>
    </div>
  );
}

function HistoryRow({ job, onClick, theme }) {
  const Icon = job.kind === 'order' ? Store : job.isErrand ? ShoppingBag : Package;
  const cancelled = job.status === 'CANCELLED';
  return (
    <div onClick={onClick} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '12px 14px', cursor: 'pointer', borderBottom: '1px solid #f5f5f5' }}
      onMouseEnter={(e) => (e.currentTarget.style.background = '#fafafa')} onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}>
      <div style={{ width: 38, height: 38, borderRadius: 10, flexShrink: 0, background: cancelled ? '#fef2f2' : `${theme.green}15`, color: cancelled ? '#dc2626' : theme.green, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon size={18} /></div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span style={{ fontSize: 13, fontWeight: 800, color: '#0f1117', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{job.customerName || job.title}</span>
          <span style={{ fontFamily: 'monospace', fontSize: 10.5, color: '#9ca3af' }}>#{shortId(job.id)}</span>
        </div>
        <div style={{ fontSize: 11.5, color: '#6b7280', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: 2 }}>{job.pickupName || job.pickupAddress || '—'} → {job.destinationAddress || '—'}</div>
        <div style={{ fontSize: 10.5, color: '#9ca3af', marginTop: 2 }}>{fmtTime(job.finishedAt)} · {job.payment === 'MOMO' ? 'MoMo' : 'Cash'}</div>
      </div>
      <div style={{ textAlign: 'right', flexShrink: 0 }}>
        <div style={{ fontSize: 14, fontWeight: 900, color: cancelled ? '#9ca3af' : '#10b981', textDecoration: cancelled ? 'line-through' : 'none' }}>{money(job.fee)}</div>
        <div style={{ marginTop: 4 }}><StatusBadge status={job.status} /></div>
      </div>
    </div>
  );
}

const sel = { padding: '8px 10px', borderRadius: 9, border: '1px solid #e5e7eb', background: '#fff', fontSize: 13, fontFamily: 'inherit', fontWeight: 600, color: '#374151', cursor: 'pointer' };

/* ── main ── */
export function RiderJobHistory({ api, openJob, theme, notify }) {
  const say = notify || ((m) => window.alert(m));
  const [preset, setPreset] = useState('30d');
  const [custom, setCustom] = useState({ from: '', to: '' });
  const [qInput, setQInput] = useState('');
  const [q, setQ] = useState('');
  const [kind, setKind] = useState('all');
  const [status, setStatus] = useState('finished');
  const [payment, setPayment] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [exporting, setExporting] = useState(false);

  useEffect(() => { const t = setTimeout(() => { setQ(qInput.trim()); setPage(1); }, 350); return () => clearTimeout(t); }, [qInput]);

  const range = useMemo(() => rangeFor(preset, custom), [preset, custom]);
  const filters = { ...range, q, kind, status, payment, sort };

  const summary = usePolling(() => api.historySummary(range), 0, [range.from, range.to]);
  const list = usePolling(() => api.history({ ...filters, page, limit }), 0, [range.from, range.to, q, kind, status, payment, sort, page, limit]);

  const reset = (fn) => (v) => { fn(v); setPage(1); };
  const dirty = q || kind !== 'all' || status !== 'finished' || payment || sort !== 'newest';
  const clear = () => { setQInput(''); setQ(''); setKind('all'); setStatus('finished'); setPayment(''); setSort('newest'); setPage(1); };

  const s = summary.data; const t = s?.totals;
  const pg = list.data?.pagination; const tot = list.data?.totals;

  const trend = (s?.trend.points || []).map((p) => ({
    value: p.earnings, label: s.trend.granularity === 'day' ? fmtShort(p.key) : fmtMonth(p.key),
    short: s.trend.granularity === 'day' ? p.key.slice(8) : fmtMonth(p.key),
  }));
  const kindLabel = { order: ['Marketplace orders', <Store size={14} key="o" />, '#3b82f6'], delivery: ['Deliveries', <Package size={14} key="d" />, theme.green], errand: ['Errands', <ShoppingBag size={14} key="e" />, '#f59e0b'] };
  const maxKind = Math.max(1, ...(s?.byKind || []).map((k) => k.earnings));
  const payTotal = (s?.payment.cash || 0) + (s?.payment.momo || 0);

  const groups = useMemo(() => {
    const m = new Map();
    (list.data?.items || []).forEach((j) => { const k = iso(new Date(j.finishedAt)); if (!m.has(k)) m.set(k, []); m.get(k).push(j); });
    return [...m.entries()];
  }, [list.data]);

  async function exportCsv() {
    setExporting(true);
    try {
      const blob = await api.exportHistory(filters);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = `rider-history-${iso(new Date())}.csv`; a.click();
      URL.revokeObjectURL(url);
    } catch (e) { say(e.message, 'err'); }
    setExporting(false);
  }

  const chip = (on) => ({ padding: '7px 13px', borderRadius: 50, border: `1px solid ${on ? theme.green : '#e5e7eb'}`, background: on ? `${theme.green}15` : '#fff', color: on ? theme.green : '#6b7280', fontWeight: 700, fontSize: 12.5, cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap' });
  const from = pg ? (pg.total ? (pg.page - 1) * pg.limit + 1 : 0) : 0;
  const to = pg ? Math.min(pg.page * pg.limit, pg.total) : 0;

  return (
    <div style={{ maxWidth: 980 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 900, margin: 0 }}>Job History</h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#6b7280' }}>Your earnings, performance and every job you've handled.</p>
        </div>
        <Btn ghost small color="#374151" loading={exporting} icon={<Download size={14} />} onClick={exportCsv}>Export CSV</Btn>
      </div>

      {/* range */}
      <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 6, marginBottom: 6 }}>
        {PRESETS.map(([k, l]) => <button key={k} onClick={() => { setPreset(k); setPage(1); }} style={chip(preset === k)}>{l}</button>)}
      </div>
      {preset === 'custom' && (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10, flexWrap: 'wrap' }}>
          <input type="date" value={custom.from} max={custom.to || undefined} onChange={(e) => { setCustom({ ...custom, from: e.target.value }); setPage(1); }} style={sel} />
          <span style={{ color: '#9ca3af' }}>to</span>
          <input type="date" value={custom.to} min={custom.from || undefined} onChange={(e) => { setCustom({ ...custom, to: e.target.value }); setPage(1); }} style={sel} />
        </div>
      )}

      {/* summary */}
      {summary.loading && !s ? <Spinner pad={30} /> : s && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: 12, margin: '10px 0 14px', opacity: summary.loading ? 0.6 : 1 }}>
            <Stat icon={<Wallet size={16} />} label="Earnings" color={theme.green} value={money(t.earnings)} change={s.previous ? delta(t.earnings, s.previous.earnings) : undefined} sub={`${t.delivered} delivered`} />
            <Stat icon={<CheckCircle2 size={16} />} label="Jobs delivered" color="#3b82f6" value={t.delivered} change={s.previous ? delta(t.delivered, s.previous.delivered) : undefined} sub={t.active ? `${t.active} in progress` : 'All finished'} />
            <Stat icon={<Gauge size={16} />} label="Avg per job" color="#8b5cf6" value={money(t.avgPerJob)} sub="Delivery fee per completed job" />
            <Stat icon={<Percent size={16} />} label="Completion rate" color="#0ea5e9" value={`${t.completionRate}%`} sub={`${t.cancelled} cancelled`} />
            <Stat icon={<Trophy size={16} />} label="Best day" color="#f59e0b" value={s.bestDay ? money(s.bestDay.earnings) : '—'} sub={s.bestDay ? `${fmtShort(s.bestDay.date)} · ${s.bestDay.jobs} jobs` : 'No completed jobs'} />
            <Stat icon={<Repeat size={16} />} label="Handed over" color="#7c3aed" value={t.handedOver} sub="Jobs passed to other riders" />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))', gap: 12, marginBottom: 20, opacity: summary.loading ? 0.6 : 1 }}>
            <Panel title={`EARNINGS ${s.trend.granularity === 'day' ? 'PER DAY' : 'PER MONTH'}`} style={{ gridColumn: 'span 2', minWidth: 0 }}>
              {trend.length ? <Bars data={trend} color={theme.green} fmt={money} /> : <div style={{ fontSize: 13, color: '#9ca3af' }}>No data in this range</div>}
            </Panel>
            <Panel title="WHERE EARNINGS COME FROM">
              {s.byKind.map((k) => { const [l, ic, c] = kindLabel[k.kind]; return (
                <div key={k.kind} style={{ marginBottom: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 700, marginBottom: 5 }}>
                    <span style={{ display: 'flex', gap: 6, alignItems: 'center', color: c }}>{ic}<span style={{ color: '#374151' }}>{l}</span></span>
                    <span>{money(k.earnings)} <span style={{ color: '#9ca3af', fontWeight: 600 }}>· {k.jobs}</span></span>
                  </div>
                  <div style={{ height: 7, borderRadius: 4, background: '#f3f4f6' }}><div style={{ height: '100%', width: `${(k.earnings / maxKind) * 100}%`, borderRadius: 4, background: c, transition: 'width .3s' }} /></div>
                </div>); })}
              <div style={{ fontSize: 11.5, fontWeight: 700, color: '#6b7280', margin: '14px 0 6px' }}>PAYMENT MIX</div>
              <div style={{ display: 'flex', height: 9, borderRadius: 5, overflow: 'hidden', background: '#f3f4f6' }}>
                <div style={{ width: `${payTotal ? (s.payment.cash / payTotal) * 100 : 0}%`, background: '#f59e0b' }} />
                <div style={{ width: `${payTotal ? (s.payment.momo / payTotal) * 100 : 0}%`, background: '#3b82f6' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: '#6b7280', marginTop: 5 }}>
                <span>🟠 Cash {s.payment.cash}</span><span>🔵 MoMo {s.payment.momo}</span>
              </div>
            </Panel>
            <Panel title="BUSIEST HOURS">
              <Bars data={s.peaks.hours.map((v, h) => ({ value: v, label: `${h}:00`, short: h % 3 === 0 ? String(h) : '' }))} color="#3b82f6" height={80} fmt={(v) => `${v} jobs`} />
            </Panel>
            <Panel title="BUSIEST DAYS">
              <Bars data={s.peaks.weekdays.map((v, i) => ({ value: v, label: DOW[i], short: DOW[i] }))} color="#8b5cf6" height={80} fmt={(v) => `${v} jobs`} />
            </Panel>
          </div>
        </>
      )}

      {/* filters */}
      <div style={{ ...card, padding: 12, marginBottom: 12 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: '1 1 220px' }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: 10, color: '#9ca3af' }} />
            <input value={qInput} onChange={(e) => setQInput(e.target.value)} placeholder="Search customer, vendor, address, ID…"
              style={{ ...sel, width: '100%', boxSizing: 'border-box', paddingLeft: 32, fontWeight: 500 }} />
          </div>
          <select value={status} onChange={(e) => reset(setStatus)(e.target.value)} style={sel}>{STATUS_OPTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
          <select value={kind} onChange={(e) => reset(setKind)(e.target.value)} style={sel}>{KIND_OPTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
          <select value={payment} onChange={(e) => reset(setPayment)(e.target.value)} style={sel}>{PAY_OPTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
          <select value={sort} onChange={(e) => reset(setSort)(e.target.value)} style={sel}><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select>
          {dirty && <button onClick={clear} style={{ ...sel, color: '#dc2626', display: 'flex', alignItems: 'center', gap: 4 }}><X size={13} /> Clear</button>}
        </div>
        {tot && <div style={{ fontSize: 12, color: '#6b7280', marginTop: 10 }}><b>{tot.count}</b> job{tot.count === 1 ? '' : 's'} match · <b>{tot.delivered}</b> delivered · <b style={{ color: '#10b981' }}>{money(tot.earnings)}</b> earned</div>}
      </div>

      {/* list */}
      <div style={{ ...card, padding: 0, overflow: 'hidden', opacity: list.loading && list.data ? 0.55 : 1, transition: 'opacity .15s' }}>
        {list.loading && !list.data ? <Spinner /> : list.error && !list.data ? (
          <Empty title="Couldn't load history" sub={list.error} />
        ) : !groups.length ? (
          <Empty title="No jobs found" sub={dirty ? 'Try clearing a filter or widening the date range' : 'Completed jobs will appear here'} />
        ) : groups.map(([day, jobs]) => (
          <div key={day}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 14px', background: '#f9fafb', borderBottom: '1px solid #f0f0f0', fontSize: 11.5, fontWeight: 800, color: '#6b7280' }}>
              <span>{fmtDay(day)}</span>
              <span>{jobs.length} job{jobs.length > 1 ? 's' : ''} · <span style={{ color: '#10b981' }}>{money(jobs.filter((j) => j.status === 'DELIVERED').reduce((a, j) => a + Number(j.fee || 0), 0))}</span></span>
            </div>
            {jobs.map((j) => <HistoryRow key={j.kind + j.id} job={j} theme={theme} onClick={() => openJob(j)} />)}
          </div>
        ))}
      </div>

      {/* pagination */}
      {pg && pg.total > 0 && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginTop: 14 }}>
          <div style={{ fontSize: 12.5, color: '#6b7280' }}>Showing <b>{from}–{to}</b> of <b>{pg.total}</b></div>
          <Pager page={pg.page} totalPages={pg.totalPages} onPage={(n) => { setPage(n); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
          <select value={limit} onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }} style={sel}>{[10, 20, 50].map((n) => <option key={n} value={n}>{n} / page</option>)}</select>
        </div>
      )}
    </div>
  );
}