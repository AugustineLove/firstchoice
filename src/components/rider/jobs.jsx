// src/components/rider/Jobs.jsx
import { useState } from 'react';
import { RefreshCw, Truck, Package, Store, MapPin, Circle } from 'lucide-react';
import { StatusBadge, Spinner, Empty, usePolling, money, fmtTime, fmtDate, shortId, card } from './ui';

export function JobRow({ job, onClick, theme }) {
    console.log('job', job);
  const Icon = job.kind === 'order' ? Store : Package;
  return (
    <div onClick={onClick}
      style={{ ...card, padding: 0, display: 'flex', cursor: 'pointer', overflow: 'hidden', border: `1px solid ${theme.green}40`, boxShadow: `0 3px 8px ${theme.green}10` }}>
      <div style={{ width: 4, background: theme.green, flexShrink: 0 }} />
      <div style={{ display: 'flex', gap: 10, padding: 12, flex: 1, minWidth: 0, alignItems: 'center' }}>
        <div style={{ width: 38, height: 38, borderRadius: 10, background: `${theme.green}15`, color: theme.green, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <Icon size={18} />
        </div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ fontSize: 13, fontWeight: 800, color: '#0f1117', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{job.title}</div>
          <div style={{ fontSize: 11, color: '#6b7280', display: 'flex', alignItems: 'center', gap: 4, marginTop: 3, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>
            <Circle size={8} color={theme.green} /> {job.pickupAddress || '—'}
          </div>
          <div style={{ fontSize: 11, color: '#6b7280', display: 'flex', alignItems: 'center', gap: 4, marginTop: 2, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>
            <MapPin size={9} color="#dc2626" /> {job.destinationAddress || '—'}
          </div>
          <div>
            {job.riderName && (
                <div style={{ fontSize: 11, color: '#4b5563', marginTop: 2, overflow: 'hidden', alignItems: 'left', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>
                Rider: {job.riderName}
                </div>
            )}
          </div>
        </div>
        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 900, color: theme.green }}>{money(job.fee)}</div>
          <div style={{ marginTop: 4 }}><StatusBadge status={job.status} /></div>
          <div style={{ fontSize: 10, color: '#9ca3af', marginTop: 3 }}>{fmtTime(job.createdAt)}</div>
        </div>
      </div>
    </div>
  );
}

const Head = ({ title, count, onRefresh, theme }) => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
    <h2 style={{ fontSize: 22, fontWeight: 900, color: '#0f1117', margin: 0 }}>
      {title}
      {count > 0 && <span style={{ marginLeft: 10, fontSize: 14, fontWeight: 700, padding: '2px 10px', borderRadius: 50, background: `${theme.green}18`, color: theme.green }}>{count}</span>}
    </h2>
    {onRefresh && (
      <button onClick={onRefresh} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 8, border: '1px solid #e5e7eb', background: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 600, color: '#374151', fontFamily: 'inherit' }}>
        <RefreshCw size={13} /> Refresh
      </button>
    )}
  </div>
);

/* ── Active jobs ── */
export function RiderActiveJobs({ jobs, loading, reload, openJob, theme }) {
  const list = jobs || [];
  return (
    <div style={{ maxWidth: 760 }}>
      <Head title="Active Jobs" count={list.length} onRefresh={reload} theme={theme} />
      {loading && !jobs ? <Spinner /> : !list.length ? (
        <Empty icon={<Truck size={36} />} title="No active jobs" sub="Go online and accept a request to get started" />
      ) : (
        <div style={{ display: 'grid', gap: 10 }}>
          {list.map((j) => <JobRow key={j.kind + j.id} job={j} theme={theme} onClick={() => openJob(j)} />)}
        </div>
      )}
    </div>
  );
}

/* ── All deliveries & orders (type + status filters) ── */
const TYPES = [['all', 'All'], ['delivery', 'Deliveries'], ['order', 'Orders']];
const STATUSES = [['ALL', 'All'], ['PENDING', 'Pending'], ['ACTIVE', 'In progress'], ['DELIVERED', 'Delivered'], ['CANCELLED', 'Cancelled']];

export function RiderAllJobs({ api, openJob, theme, initialStatus = 'ALL' }) {
  const [type, setType] = useState('all');
  const [status, setStatus] = useState(initialStatus);
  const { data, loading, reload } = usePolling(() => api.allJobs(), 30000);

  const list = (data || []).filter((j) => {
    if (type !== 'all' && j.kind !== type) return false;
    if (status === 'ALL') return true;
    if (status === 'ACTIVE') return !['PENDING', 'DELIVERED', 'CANCELLED'].includes(j.status);
    return j.status === status;
  });

  const chip = (on) => ({ padding: '7px 14px', borderRadius: 50, border: `1px solid ${on ? theme.green : '#e5e7eb'}`, background: on ? `${theme.green}15` : '#fff', color: on ? theme.green : '#6b7280', fontWeight: 700, fontSize: 12.5, cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap' });

  return (
    <div style={{ maxWidth: 760 }}>
      <Head title="All Deliveries & Orders" onRefresh={reload} theme={theme} />
      <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
        {TYPES.map(([k, l]) => (
          <button key={k} onClick={() => setType(k)}
            style={{ flex: 1, padding: '9px 0', borderRadius: 10, border: `1px solid ${type === k ? theme.green : '#e5e7eb'}`, background: type === k ? theme.green : '#f9fafb', color: type === k ? '#fff' : '#6b7280', fontWeight: 700, fontSize: 12.5, cursor: 'pointer', fontFamily: 'inherit' }}>{l}</button>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 6, marginBottom: 12 }}>
        {STATUSES.map(([k, l]) => <button key={k} onClick={() => setStatus(k)} style={chip(status === k)}>{l}</button>)}
      </div>
      {loading && !data ? <Spinner /> : !list.length ? (
        <Empty title="Nothing here" sub="No deliveries or orders match this filter" />
      ) : (
        <div style={{ display: 'grid', gap: 10 }}>
          {list.map((j) => <JobRow key={j.kind + j.id} job={j} theme={theme} onClick={() => openJob(j)} />)}
        </div>
      )}
    </div>
  );
}

/* ── History ── */
export function RiderJobHistory({ api, openJob, theme }) {
  const { data, loading, reload } = usePolling(() => api.allJobs(), 0);
  const done = (data || []).filter((j) => ['DELIVERED', 'CANCELLED'].includes(j.status));
  const delivered = done.filter((j) => j.status === 'DELIVERED');
  const earned = delivered.reduce((s, j) => s + Number(j.fee || 0), 0);
  const th = { padding: '10px 14px', textAlign: 'left', fontWeight: 700, color: '#6b7280', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' };
  const td = { padding: '12px 14px', fontSize: 13 };

  return (
    <div>
      <Head title="Job History" onRefresh={reload} theme={theme} />
      <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
        <div style={{ ...card, padding: '12px 18px' }}><div style={{ fontSize: 11, color: '#6b7280', fontWeight: 600 }}>Completed</div><div style={{ fontSize: 20, fontWeight: 900 }}>{delivered.length}</div></div>
        <div style={{ ...card, padding: '12px 18px' }}><div style={{ fontSize: 11, color: '#6b7280', fontWeight: 600 }}>Delivery fees earned</div><div style={{ fontSize: 20, fontWeight: 900, color: theme.green }}>{money(earned)}</div></div>
      </div>
      {loading && !data ? <Spinner /> : !done.length ? <Empty title="No completed jobs yet" /> : (
        <div style={{ ...card, padding: 0, overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 640 }}>
            <thead><tr style={{ borderBottom: '2px solid #f3f4f6' }}>
              {['ID', 'Type', 'Customer', 'Route', 'Fee', 'Status', 'Date'].map((h) => <th key={h} style={th}>{h}</th>)}
            </tr></thead>
            <tbody>
              {done.map((j) => (
                <tr key={j.kind + j.id} onClick={() => openJob(j)} style={{ borderBottom: '1px solid #f9fafb', cursor: 'pointer' }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#fafafa')} onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}>
                  <td style={{ ...td, fontFamily: 'monospace', fontSize: 12, color: '#6b7280' }}>{shortId(j.id)}</td>
                  <td style={td}>{j.kind === 'order' ? 'Order' : 'Delivery'}</td>
                  <td style={{ ...td, fontWeight: 600 }}>{j.customerName || '—'}</td>
                  <td style={{ ...td, fontSize: 12, color: '#6b7280', maxWidth: 260 }}>{j.pickupAddress} → {j.destinationAddress}</td>
                  <td style={{ ...td, fontWeight: 700, color: '#10b981' }}>{money(j.fee)}</td>
                  <td style={td}><StatusBadge status={j.status} /></td>
                  <td style={{ ...td, color: '#9ca3af' }}>{fmtDate(j.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}