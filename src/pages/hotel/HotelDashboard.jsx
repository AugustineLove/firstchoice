import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { LayoutDashboard, CalendarCheck, CalendarDays, BedDouble, Star, Settings as Cog, LogOut, Menu, ChevronLeft, BedSingle, LogIn, DoorOpen, Clock, TrendingUp, AlertTriangle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { makeApi, money, day, card, h3, btn, Badge, Stat, Bars, Empty, Spinner } from '../../components/hotel/ui';
import { Bookings } from '../../components/hotel/bookingsSection';
import { Rooms } from '../../components/hotel/roomsSection';
import { CalendarSection, ReviewsSection } from '../../components/hotel/calendarReviewsSections';
import { Settings } from '../../components/hotel/settingsSection';

/* ───────── Overview ───────── */
function Overview({ d, hotel, go }) {
  const wk = dt => new Date(dt + 'T00:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' });
  const list = (title, icon, items, empty) => (
    <div style={card}>
      <h3 style={h3}>{icon} {title} ({items.length})</h3>
      {items.length ? items.map(b => (
        <div key={b.id} onClick={() => go('bookings')} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 0', borderTop: '1px solid #f5f5f5', cursor: 'pointer', gap: 8 }}>
          <div><div style={{ fontWeight: 700, fontSize: 14 }}>{b.guestName}</div><div style={{ fontSize: 12, color: '#9ca3af' }}>{b.roomType?.name} × {b.rooms} · {b.code}</div></div>
          <div style={{ textAlign: 'right' }}><Badge status={b.status} /><div style={{ fontSize: 12, fontWeight: 700, marginTop: 3 }}>{money(b.totalAmount - b.amountPaid)} due</div></div>
        </div>)) : <Empty text={empty} />}
    </div>);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {hotel?.status !== 'ACTIVE' && (
        <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 12, padding: '14px 18px', fontSize: 14, color: '#92400e', display: 'flex', gap: 10 }}>
          <AlertTriangle size={18} style={{ flexShrink: 0 }} /> Your hotel is {hotel?.status === 'DRAFT' ? 'awaiting approval' : 'inactive'}. Guests can't find or book it until FirstChoice sets it ACTIVE.
        </div>)}
      {d.pendingRequests > 0 && (
        <div onClick={() => go('bookings', 'PENDING')} style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: '14px 18px', fontSize: 14, color: '#991b1b', fontWeight: 700, cursor: 'pointer' }}>
          🔔 {d.pendingRequests} booking request{d.pendingRequests > 1 ? 's' : ''} waiting for your response. Tap to review.
        </div>)}

      <div className="hd-grid">
        <Stat icon={<BedDouble size={18} />} label="Occupancy tonight" value={`${d.occupancyPercent}%`} sub={`${d.occupiedTonight} of ${d.totalRooms} rooms`} color="#8b5cf6" />
        <Stat icon={<LogIn size={18} />} label="Arrivals today" value={d.arrivalsToday.length} color="#3b82f6" />
        <Stat icon={<DoorOpen size={18} />} label="Departures today" value={d.departuresToday.length} color="#f59e0b" />
        <Stat icon={<BedSingle size={18} />} label="In house" value={d.inHouse.guests} sub={`${d.inHouse.rooms} room(s)`} color="#10b981" />
        <Stat icon={<Clock size={18} />} label="Awaiting response" value={d.pendingRequests} color="#ef4444" />
        <Stat icon={<TrendingUp size={18} />} label="Revenue this month" value={money(d.month.revenue)} sub={`${money(d.month.collected)} collected · ${d.month.stays} stays`} color="#16a34a" />
      </div>

      <div className="hd-two">{list('Arriving today', <LogIn size={13} />, d.arrivalsToday, 'No arrivals today')}{list('Departing today', <DoorOpen size={13} />, d.departuresToday, 'No departures today')}</div>

      <div className="hd-two">
        <div style={card}><h3 style={h3}>Occupancy forecast — next 7 days (%)</h3><Bars data={d.forecast.map(f => ({ label: wk(f.date), value: f.occupancyPercent }))} color="#8b5cf6" fmtVal={v => `${v}%`} /></div>
        <div style={card}><h3 style={h3}>Booking value — last 14 days (GHS)</h3><Bars data={d.trend.map(t => ({ label: t.date.slice(8), value: Math.round(t.value) }))} /></div>
      </div>
    </div>
  );
}

/* ───────── Shell ───────── */
export default function HotelDashboard() {
  const { user, logout, authFetch, loading: authLoading } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();
  const api = makeApi(authFetch);
  const [section, setSection] = useState('overview');
  const [focus, setFocus] = useState('');
  const [side, setSide] = useState(true);
  const [hotel, setHotel] = useState(null);
  const [dash, setDash] = useState(null);
  const [msg, setMsg] = useState('');
  const lastPending = useRef(null);

  const toast = m => { setMsg(m); setTimeout(() => setMsg(''), 3500); };
  const go = (s, status = '') => { setFocus(status); setSection(s); };

  useEffect(() => { if (!authLoading && (!user || user.role !== 'HOTEL')) navigate('/hotel/login'); }, [user, authLoading, navigate]);

  const loadDash = useCallback(async () => {
    try {
      const d = await api('/hotel-portal/dashboard');
      if (lastPending.current !== null && d.pendingRequests > lastPending.current) toast('🔔 New booking request!');
      lastPending.current = d.pendingRequests;
      setDash(d);
    } catch (e) { /* keep last data */ }
  }, [authFetch]); // eslint-disable-line

  useEffect(() => {
    if (!user || user.role !== 'HOTEL') return;
    api('/hotel-portal/me').then(setHotel).catch(e => toast(e.message));
    loadDash();
    const t = setInterval(loadDash, 45000); // live-ish refresh for new bookings
    return () => clearInterval(t);
  }, [user]); // eslint-disable-line

  if (authLoading || !user) return <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Spinner size={32} /></div>;

  const NAV = [
    ['overview', 'Overview', <LayoutDashboard size={18} />], ['bookings', 'Bookings', <CalendarCheck size={18} />, dash?.pendingRequests],
    ['calendar', 'Availability', <CalendarDays size={18} />], ['rooms', 'Rooms & rates', <BedDouble size={18} />],
    ['reviews', 'Reviews', <Star size={18} />], ['settings', 'Hotel settings', <Cog size={18} />],
  ];
  const titles = Object.fromEntries(NAV.map(n => [n[0], n[1]]));
  const green = theme?.green || '#16a34a';

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#f8faf8', fontFamily: "'DM Sans',system-ui,sans-serif" }}>
      <aside style={{ width: side ? 230 : 64, background: '#fff', borderRight: '1px solid #f0f0f0', display: 'flex', flexDirection: 'column', transition: 'width .25s', position: 'sticky', top: 0, height: '100vh', overflow: 'hidden', flexShrink: 0, zIndex: 100 }}>
        <div style={{ padding: 16, borderBottom: '1px solid #f0f0f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          {side && <div style={{ display: 'flex', gap: 10, alignItems: 'center', minWidth: 0 }}>
            <div style={{ width: 34, height: 34, borderRadius: 10, background: green, color: '#fff', fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{hotel?.name?.[0]?.toUpperCase() || 'H'}</div>
            <div style={{ minWidth: 0 }}><div style={{ fontWeight: 900, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{hotel?.name || 'Hotel'}</div>{hotel && <Badge status={hotel.status} />}</div>
          </div>}
          <button onClick={() => setSide(!side)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af' }}>{side ? <ChevronLeft size={16} /> : <Menu size={16} />}</button>
        </div>
        <nav style={{ flex: 1, padding: 8, display: 'flex', flexDirection: 'column', gap: 2 }}>
          {NAV.map(([id, label, icon, badge]) => (
            <button key={id} onClick={() => go(id)} title={label} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: side ? '9px 12px' : '9px 0', justifyContent: side ? 'flex-start' : 'center', borderRadius: 9, border: 'none', cursor: 'pointer', background: section === id ? green + '15' : 'transparent', color: section === id ? green : '#6b7280', fontWeight: 700, fontSize: 13, fontFamily: 'inherit' }}>
              {icon}{side && label}
              {badge > 0 && <span style={{ marginLeft: 'auto', background: '#dc2626', color: '#fff', fontSize: 10, borderRadius: 50, padding: '1px 6px' }}>{badge}</span>}
            </button>))}
        </nav>
        <button onClick={() => { logout(); navigate('/hotel/login'); }} style={{ margin: 10, padding: 9, border: 'none', background: 'none', color: '#9ca3af', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, fontFamily: 'inherit', fontSize: 13 }}><LogOut size={16} />{side && 'Logout'}</button>
      </aside>

      <main style={{ flex: 1, padding: '26px 24px', minWidth: 0 }}>
        <h2 style={{ fontSize: 22, fontWeight: 900, margin: '0 0 20px', color: '#000' }}>{titles[section]}</h2>
        {section === 'overview' && (dash ? <Overview d={dash} hotel={hotel} go={go} /> : <Spinner size={28} />)}
        {section === 'bookings' && <Bookings key={focus} authFetch={authFetch} toast={toast} onChanged={loadDash} focusStatus={focus} />}
        {section === 'calendar' && <CalendarSection authFetch={authFetch} toast={toast} />}
        {section === 'rooms' && <Rooms authFetch={authFetch} toast={toast} />}
        {section === 'reviews' && <ReviewsSection authFetch={authFetch} toast={toast} hotel={hotel} />}
        {section === 'settings' && <Settings hotel={hotel} authFetch={authFetch} onUpdate={setHotel} toast={toast} />}
      </main>

      {msg && <div style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', background: '#0f1117', color: '#fff', padding: '10px 20px', borderRadius: 10, fontSize: 13, zIndex: 500 }}>{msg}</div>}
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        .hd-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(200px,1fr)); gap:14px; }
        .hd-two  { display:grid; grid-template-columns:1fr 1fr; gap:16px; }
        @media (max-width:820px) { .hd-two { grid-template-columns:1fr; } main { padding:16px 12px !important; } }
      `}</style>
    </div>
  );
}