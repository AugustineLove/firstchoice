// src/components/rider/Overview.jsx
import { useEffect, useRef, useState } from 'react';
import { RefreshCw, Navigation, MapPin, DollarSign, Truck, Star, CalendarDays, AlertCircle, ArrowRight, Store, Package, Repeat, Bike, Trophy } from 'lucide-react';
import { Card, Btn, StatCard, Spinner, usePolling, money, beep, card } from './ui';
import { JobRow } from './RiderJobs';

export function RiderOverview({ api, theme, rider, reloadRider, activeJobs, handoffCount, openJob, go, notify }) {
  const [toggling, setToggling] = useState(false);
  const [locating, setLocating] = useState(false);
  const earnings = usePolling(() => api.earnings(), 60000);
  const incoming = usePolling(() => api.incoming(), 12000);

  const isOnline = rider?.availability === 'ONLINE';
  const pending = (incoming.data || []).slice(0, 7);
  const hidden = (incoming.data || []).length - pending.length;

  // Sound + toast when a NEW request lands
  const seen = useRef(null);
  useEffect(() => {
    if (!incoming.data) return;
    const ids = new Set(incoming.data.map((j) => j.kind + j.id));
    if (seen.current && [...ids].some((id) => !seen.current.has(id))) {
      beep(); notify('🔔 New delivery request!');
    }
    seen.current = ids;
  }, [incoming.data, notify]);

  async function toggle() {
    setToggling(true);
    try { await api.setAvailability(isOnline ? 'OFFLINE' : 'ONLINE'); reloadRider(); }
    catch (e) { notify(e.message, 'err'); }
    setToggling(false);
  }

  function shareLocation() {
    if (!navigator.geolocation) return notify('Location not supported on this device', 'err');
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try { await api.setLocation(coords.latitude, coords.longitude); reloadRider(); notify('Location updated'); }
        catch (e) { notify(e.message, 'err'); }
        setLocating(false);
      },
      () => { notify('Allow location access in your browser', 'err'); setLocating(false); },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  function viewLeaderboard() { go('leaderboard'); }

  // Works with both the app's shape ({today, allTime}) and the older flat shape
  const e = earnings.data || {};
  const today = e.today || {}; const all = e.allTime || {};
  const stats = [
    { icon: <CalendarDays size={17} />, label: "Today's Earnings", value: money(today.total), color: theme.green },
    { icon: <Truck size={17} />,        label: "Today's Jobs",     value: (today.ordersCount || 0) + (today.deliveriesCount || 0), color: '#3b82f6' },
    { icon: <DollarSign size={17} />,   label: 'All-Time Earnings', value: money(all.total ?? e.totalEarnings), color: '#8b5cf6' },
    { icon: <Star size={17} />,         label: 'Rating', value: (e.rating || rider?.rating) > 0 ? `⭐ ${Number(e.rating || rider.rating).toFixed(1)}` : '—', color: '#f59e0b' },
  ];

  const Break = ({ period, d = {} }) => (
    <div>
      <div style={{ fontSize: 11.5, fontWeight: 700, color: '#6b7280', marginBottom: 8 }}>{period}</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        {[['Orders', d.orders, d.ordersCount, <Store size={15} />, '#3b82f6'], ['Deliveries', d.deliveries, d.deliveriesCount, <Package size={15} />, theme.green]].map(([l, amt, n, ic, c]) => (
          <div key={l} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <div style={{ width: 30, height: 30, borderRadius: 8, background: `${c}1a`, color: c, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{ic}</div>
            <div><div style={{ fontSize: 13, fontWeight: 800 }}>{money(amt)}</div><div style={{ fontSize: 10.5, color: '#9ca3af' }}>{l} · {n || 0}</div></div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div style={{ maxWidth: 820 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 900, margin: 0, color: '#0f1117' }}>Hello, {rider?.user?.name?.split(' ')[0] || rider?.name?.split(' ')[0] || 'Rider'} 👋</h2>
          <p style={{ color: '#6b7280', fontSize: 13, margin: '4px 0 0' }}>Manage your deliveries & earnings</p>
        </div>
        <Btn ghost small color="#374151" icon={<RefreshCw size={13} />} onClick={() => { earnings.reload(); incoming.reload(); reloadRider(); }}>Refresh</Btn>
      </div>

      {/* Availability */}
      <div style={{ background: isOnline ? '#f0fdf4' : '#f9fafb', border: `2px solid ${isOnline ? '#bbf7d0' : '#e5e7eb'}`, borderRadius: 16, padding: '18px 20px', marginBottom: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontWeight: 800, fontSize: 16 }}>{isOnline ? '🟢 You are Online' : '⚫ You are Offline'}</div>
          <div style={{ fontSize: 12.5, color: '#6b7280', marginTop: 4 }}>{isOnline ? "You're visible to dispatchers and can receive jobs" : 'Go online to start receiving delivery jobs'}</div>
        </div>
        <Btn color={isOnline ? '#dc2626' : theme.green} loading={toggling} onClick={toggle}>{isOnline ? 'Go Offline' : 'Go Online'}</Btn>
      </div>

      {/* Active job banner */}
      {activeJobs?.length > 0 && (
        <div onClick={() => openJob(activeJobs[0])}
          style={{ background: `linear-gradient(135deg,${theme.green},${theme.greenMid})`, color: '#fff', borderRadius: 14, padding: 14, display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', marginBottom: 16, boxShadow: `0 6px 14px ${theme.green}40` }}>
          <div style={{ width: 42, height: 42, borderRadius: 10, background: 'rgba(255,255,255,.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Bike size={22} /></div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 0.5 }}>ACTIVE JOB{activeJobs.length > 1 ? `S (${activeJobs.length})` : ''}</div>
            <div style={{ fontSize: 13, fontWeight: 600, opacity: 0.92, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{activeJobs[0].title}</div>
          </div>
          <span style={{ background: 'rgba(255,255,255,.2)', padding: '6px 12px', borderRadius: 8, fontSize: 12, fontWeight: 700 }}>View</span>
        </div>
      )}

      {/* Hand-overs waiting for me */}
      {handoffCount > 0 && (
        <div onClick={() => go('handoffs')}
          style={{ ...card, display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', marginBottom: 16, border: '1px solid #ddd6fe', background: '#faf5ff' }}>
          <div style={{ width: 38, height: 38, borderRadius: 10, background: '#ede9fe', color: '#7c3aed', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Repeat size={18} /></div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13.5, fontWeight: 800, color: '#5b21b6' }}>{handoffCount} job{handoffCount > 1 ? 's' : ''} handed over by other riders</div>
            <div style={{ fontSize: 12, color: '#7c3aed' }}>Take one over before it expires</div>
          </div>
          <ArrowRight size={16} color="#7c3aed" />
        </div>
      )}

      {/* Available deliveries */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <h3 style={{ fontSize: 16, fontWeight: 800, margin: 0 }}>Available Deliveries</h3>
        <Btn ghost small color="#6b7280" icon={<RefreshCw size={12} />} onClick={incoming.reload}>Refresh</Btn>
      </div>
      <button onClick={() => go('all')}
        style={{ ...card, width: '100%', padding: 12, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 6, cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, fontWeight: 700, color: theme.green, marginBottom: 12 }}>
        {hidden > 0 ? `View all (+${hidden} more)` : 'View all deliveries & orders'} <ArrowRight size={14} />
      </button>
      {incoming.loading && !incoming.data ? <Spinner pad={28} /> : !pending.length ? (
        <div style={{ ...card, textAlign: 'center', padding: '26px 0', background: '#f9fafb', color: '#9ca3af', marginBottom: 20 }}>
          <Truck size={34} style={{ opacity: 0.4 }} />
          <div style={{ fontSize: 13, fontWeight: 600, marginTop: 8 }}>No pending deliveries right now</div>
          <div style={{ fontSize: 12, marginTop: 3 }}>New requests appear here automatically</div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 10, marginBottom: 20 }}>
          {pending.map((j) => <JobRow key={j.kind + j.id} job={j} theme={theme} onClick={() => openJob(j)} />)}
        </div>
      )}

      {/* Stats */}
      <div style={{ marginBottom: 12 }}>
        <Btn ghost small color="#6b7280" icon={<Trophy size={12} />} onClick={viewLeaderboard}>
          View leaderboard
        </Btn>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(170px,1fr))', gap: 12, marginBottom: 12 }}>
        {stats.map((s) => <StatCard key={s.label} {...s} value={earnings.loading && !earnings.data ? '…' : s.value} />)}
      </div>
      {earnings.data && (
        <Card title="Breakdown" style={{ marginBottom: 16 }}>
          <Break period="Today" d={today} />
          <div style={{ borderTop: '1px solid #f3f4f6', margin: '14px 0' }} />
          <Break period="All time" d={all} />
        </Card>
      )}

      {/* Location */}
      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h3 style={{ fontSize: 14, fontWeight: 800, margin: 0 }}>Current Location</h3>
          <Btn ghost small color={theme.green} loading={locating} icon={<Navigation size={13} />} onClick={shareLocation}>{locating ? 'Locating...' : 'Update'}</Btn>
        </div>
        {rider?.currentLatitude ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#374151' }}>
            <MapPin size={16} color="#3b82f6" />
            <span style={{ fontFamily: 'monospace' }}>{Number(rider.currentLatitude).toFixed(5)}, {Number(rider.currentLongitude).toFixed(5)}</span>
          </div>
        ) : (
          <div style={{ color: '#9ca3af', fontSize: 12.5, display: 'flex', gap: 8, alignItems: 'center' }}><AlertCircle size={15} /> No location set — dispatchers prefer riders with live location</div>
        )}
        {isOnline && <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 8 }}>While you're online this tab shares your location automatically — keep it open.</div>}
      </Card>
    </div>
  );
}