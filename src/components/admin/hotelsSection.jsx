import { useState, useEffect, useCallback, useMemo } from 'react';
import { Hotel, Plus, Search, Star, Copy, KeyRound, Crosshair, CheckCircle, PauseCircle, X, Mail, Phone, MapPin, MessageCircle } from 'lucide-react';
import { makeApi, money, day, card, h3, inputS, btn, Badge, Stat, Empty, Field, Modal, Spinner } from '../hotel/ui';

const TABS = [['', 'All'], ['DRAFT', 'Awaiting approval'], ['ACTIVE', 'Live'], ['INACTIVE', 'Hidden']];
const BOOKING_TABS = [['', 'All'], ['PENDING', 'Pending'], ['CONFIRMED', 'Confirmed'], ['CHECKED_IN', 'In house'], ['COMPLETED', 'Completed'], ['CANCELLED', 'Cancelled']];

const genPassword = () => {
  const c = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint32Array(10));
  return Array.from(bytes, b => c[b % c.length]).join('');
};
const copy = async (t, toast) => { try { await navigator.clipboard.writeText(t); toast('Copied'); } catch { toast('Copy failed'); } };

/* ───────── Login details card shown after create / reset ───────── */
function Credentials({ hotelName, email, password, onClose, toast }) {
  const text = `Your ${hotelName} account on FirstChoice Hotels is ready.\n\nSign in: ${window.location.origin}/hotel/login\nEmail: ${email}\nPassword: ${password}\n\nPlease change your password after first sign in.`;
  return (
    <Modal title="Hotel login ready" onClose={onClose} width={460}>
      <div style={{ fontSize: 13, color: '#6b7280', marginBottom: 12 }}>This password is shown only once. Send it to the hotel now.</div>
      <pre style={{ background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: 10, padding: 14, fontSize: 13, whiteSpace: 'pre-wrap', margin: '0 0 14px', fontFamily: 'inherit' }}>{text}</pre>
      <div style={{ display: 'flex', gap: 8 }}>
        <button style={{ ...btn(), flex: 1, justifyContent: 'center' }} onClick={() => copy(text, toast)}><Copy size={13} /> Copy</button>
        <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer" style={{ ...btn('#25d366'), flex: 1, justifyContent: 'center', textDecoration: 'none' }}><MessageCircle size={13} /> WhatsApp</a>
      </div>
    </Modal>
  );
}

/* ───────── Create hotel ───────── */
function CreateHotel({ api, toast, onClose, onCreated }) {
  const [f, setF] = useState({ name: '', phone: '', address: '', area: '', description: '', ownerName: '', ownerEmail: '', ownerPhone: '', ownerPassword: genPassword(), status: 'DRAFT', latitude: '', longitude: '' });
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF(p => ({ ...p, [k]: v }));
  const gps = () => navigator.geolocation?.getCurrentPosition(p => { set('latitude', String(p.coords.latitude)); set('longitude', String(p.coords.longitude)); }, () => toast('Could not get location'));

  async function save() {
    setBusy(true);
    try {
      const body = { ...f, latitude: f.latitude || undefined, longitude: f.longitude || undefined, ownerPhone: f.ownerPhone || undefined };
      const hotel = await api('/admin/hotels', { method: 'POST', body });
      onCreated(hotel, f.ownerEmail.trim().toLowerCase(), f.ownerPassword);
    } catch (e) { toast(e.message); }
    setBusy(false);
  }
  return (
    <Modal title="Add a hotel" onClose={onClose} width={620}>
      <h3 style={h3}>Hotel</h3>
      <Field label="Hotel name"><input style={inputS} value={f.name} onChange={e => set('name', e.target.value)} /></Field>
      <div style={{ display: 'flex', gap: 8 }}>
        <Field label="Hotel phone" flex={1}><input style={inputS} value={f.phone} onChange={e => set('phone', e.target.value)} /></Field>
        <Field label="Area / town" flex={1}><input style={inputS} value={f.area} onChange={e => set('area', e.target.value)} /></Field>
      </div>
      <Field label="Address"><input style={inputS} value={f.address} onChange={e => set('address', e.target.value)} /></Field>
      <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
        <Field label="Latitude" flex={1}><input style={inputS} value={f.latitude} onChange={e => set('latitude', e.target.value)} /></Field>
        <Field label="Longitude" flex={1}><input style={inputS} value={f.longitude} onChange={e => set('longitude', e.target.value)} /></Field>
        <div style={{ marginBottom: 12 }}><button type="button" style={btn('#16a34a', true)} onClick={gps}><Crosshair size={12} /> GPS</button></div>
      </div>

      <h3 style={{ ...h3, marginTop: 10 }}>Login account (email + password)</h3>
      <Field label="Owner / manager name"><input style={inputS} value={f.ownerName} onChange={e => set('ownerName', e.target.value)} placeholder="Defaults to hotel name" /></Field>
      <div style={{ display: 'flex', gap: 8 }}>
        <Field label="Login email" flex={1}><input type="email" style={inputS} value={f.ownerEmail} onChange={e => set('ownerEmail', e.target.value)} /></Field>
        <Field label="Account phone (optional)" flex={1}><input style={inputS} value={f.ownerPhone} onChange={e => set('ownerPhone', e.target.value)} placeholder="Defaults to hotel phone" /></Field>
      </div>
      <Field label="Temporary password">
        <div style={{ display: 'flex', gap: 8 }}>
          <input style={{ ...inputS, fontFamily: 'monospace' }} value={f.ownerPassword} onChange={e => set('ownerPassword', e.target.value)} />
          <button type="button" style={btn('#6b7280', true)} onClick={() => set('ownerPassword', genPassword())}>New</button>
        </div>
      </Field>
      <Field label="Start as">
        <select style={inputS} value={f.status} onChange={e => set('status', e.target.value)}>
          <option value="DRAFT">Draft (hidden until you approve)</option>
          <option value="ACTIVE">Live now</option>
        </select>
      </Field>
      <div style={{ fontSize: 11, color: '#9ca3af', marginBottom: 12 }}>The hotel adds its rooms, prices and photos after signing in. A hotel can only go live once it has at least one room type on sale.</div>
      <button disabled={busy} style={{ ...btn(), width: '100%', justifyContent: 'center', padding: 12 }} onClick={save}>{busy ? 'Creating…' : 'Create hotel & login'}</button>
    </Modal>
  );
}

/* ───────── Detail drawer ───────── */
function Detail({ id, api, toast, onClose, onChanged }) {
  const [h, setH] = useState(null);
  const [busy, setBusy] = useState(false);
  const [creds, setCreds] = useState(null);
  const [pw, setPw] = useState(null);

  const load = useCallback(async () => { try { setH(await api(`/admin/hotels/${id}`)); } catch (e) { toast(e.message); onClose(); } }, [id]); // eslint-disable-line
  useEffect(() => { load(); }, [load]);

  async function patch(body, msg) {
    setBusy(true);
    try { await api(`/admin/hotels/${id}`, { method: 'PATCH', body }); toast(msg); await load(); onChanged(); } catch (e) { toast(e.message); }
    setBusy(false);
  }
  async function reset() {
    setBusy(true);
    try { await api(`/admin/hotels/${id}/reset-password`, { method: 'POST', body: { password: pw } }); setCreds({ email: h.owner.email, password: pw }); setPw(null); } catch (e) { toast(e.message); }
    setBusy(false);
  }

  const Row = ({ icon, v }) => v ? <div style={{ display: 'flex', gap: 8, fontSize: 13, padding: '3px 0', alignItems: 'center' }}><span style={{ color: '#9ca3af' }}>{icon}</span>{v}</div> : null;
  const sec = { ...card, padding: 16, marginBottom: 12 };

  return (<>
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.35)', zIndex: 200 }} />
    <div style={{ position: 'fixed', top: 0, right: 0, bottom: 0, width: 'min(500px,100vw)', background: '#f8faf8', zIndex: 201, overflowY: 'auto', padding: 20 }}>
      {!h ? <div style={{ padding: 40, textAlign: 'center' }}><Spinner size={24} /></div> : <>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div><div style={{ fontSize: 18, fontWeight: 900 }}>{h.name}</div><div style={{ fontSize: 12, color: '#9ca3af' }}>Added {day(h.createdAt)}</div></div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Badge status={h.status} /><button onClick={onClose} style={{ border: 'none', background: '#f3f4f6', borderRadius: 8, padding: 6, cursor: 'pointer' }}><X size={16} /></button></div>
        </div>

        {h.status === 'DRAFT' && !h.roomTypes.some(r => r.available) && (
          <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 12, padding: 12, fontSize: 13, color: '#92400e', marginBottom: 12 }}>No room types yet. The hotel must add at least one before it can go live.</div>)}

        <div style={sec}>
          <h3 style={h3}>Contact</h3>
          <Row icon={<Phone size={13} />} v={<a href={`tel:${h.phone}`} style={{ color: '#16a34a' }}>{h.phone}</a>} />
          <Row icon={<MapPin size={13} />} v={[h.address, h.area].filter(Boolean).join(', ')} />
          <Row icon={<Mail size={13} />} v={h.owner?.email} />
          <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 6 }}>Login owner: {h.owner?.name} · {h.owner?.phone}</div>
        </div>

        <div className="hd-grid" style={{ marginBottom: 12 }}>
          <Stat icon={<Hotel size={16} />} label="Bookings" value={Object.values(h.bookingsByStatus).reduce((a, b) => a + b, 0)} sub={`${h.bookingsByStatus.PENDING || 0} pending`} color="#3b82f6" />
          <Stat icon={<CheckCircle size={16} />} label="Revenue (stays)" value={money(h.revenue)} color="#16a34a" />
          <Stat icon={<Star size={16} />} label="Rating" value={Number(h.rating).toFixed(1)} sub={`${h.reviewCount} reviews`} color="#f59e0b" />
        </div>

        <div style={sec}>
          <h3 style={h3}>Room types ({h.roomTypes.length}) · {h._count.rooms} physical rooms</h3>
          {h.roomTypes.length ? h.roomTypes.map(r => (
            <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderTop: '1px solid #f5f5f5', fontSize: 13, opacity: r.available ? 1 : 0.5 }}>
              <span><b>{r.name}</b> · sleeps {r.capacity} · {r.totalRooms} room{r.totalRooms > 1 ? 's' : ''}</span><b>{money(r.pricePerNight)}</b>
            </div>)) : <Empty text="None yet" />}
        </div>

        <div style={sec}>
          <h3 style={h3}>Controls</h3>
          <label style={{ display: 'flex', gap: 8, fontSize: 13, marginBottom: 8 }}><input type="checkbox" checked={h.isFeatured} disabled={busy} onChange={e => patch({ isFeatured: e.target.checked }, e.target.checked ? 'Hotel featured' : 'Removed from featured')} /> Featured (shown first in search)</label>
          <label style={{ display: 'flex', gap: 8, fontSize: 13 }}><input type="checkbox" checked={h.instantBooking} disabled={busy} onChange={e => patch({ instantBooking: e.target.checked }, 'Updated')} /> Instant booking (auto-confirm app bookings)</label>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {h.status !== 'ACTIVE' && <button disabled={busy} style={{ ...btn(), padding: 12, justifyContent: 'center' }} onClick={() => patch({ status: 'ACTIVE' }, 'Hotel is now live')}><CheckCircle size={14} /> {h.status === 'DRAFT' ? 'Approve & go live' : 'Reactivate'}</button>}
          {h.status === 'ACTIVE' && <button disabled={busy} style={{ ...btn('#dc2626', true), padding: 12, justifyContent: 'center' }} onClick={() => window.confirm('Hide this hotel from guests? Existing bookings are not affected.') && patch({ status: 'INACTIVE' }, 'Hotel hidden')}><PauseCircle size={14} /> Hide from guests</button>}
          <button disabled={busy} style={{ ...btn('#6b7280', true), padding: 12, justifyContent: 'center' }} onClick={() => setPw(genPassword())}><KeyRound size={14} /> Reset login password</button>
        </div>
      </>}

      {pw && (
        <Modal title="Reset password" onClose={() => setPw(null)} width={400}>
          <Field label="New password (min 8 characters)"><input style={{ ...inputS, fontFamily: 'monospace' }} value={pw} onChange={e => setPw(e.target.value)} /></Field>
          <button disabled={busy || pw.length < 8} style={{ ...btn(), width: '100%', justifyContent: 'center', padding: 12 }} onClick={reset}>Set password</button>
        </Modal>)}
      {creds && <Credentials hotelName={h.name} {...creds} toast={toast} onClose={() => setCreds(null)} />}
    </div>
  </>);
}

/* ───────── Hotels list ───────── */
export function AdminHotels({ authFetch, toast }) {
  const api = makeApi(authFetch);
  const [list, setList] = useState(null);
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [openId, setOpenId] = useState(null);
  const [create, setCreate] = useState(false);
  const [creds, setCreds] = useState(null);

  const load = useCallback(async () => { try { setList(await api('/admin/hotels')); } catch (e) { toast(e.message); setList([]); } }, []); // eslint-disable-line
  useEffect(() => { load(); }, [load]);

  const shown = useMemo(() => (list || []).filter(h => (!status || h.status === status) && (!q || `${h.name} ${h.area || ''} ${h.owner?.email || ''}`.toLowerCase().includes(q.toLowerCase()))), [list, status, q]);
  const count = s => (list || []).filter(h => h.status === s).length;

  if (!list) return <Spinner size={26} />;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="hd-grid">
        <Stat icon={<Hotel size={18} />} label="Hotels" value={list.length} color="#3b82f6" />
        <Stat icon={<CheckCircle size={18} />} label="Live" value={count('ACTIVE')} color="#16a34a" />
        <Stat icon={<PauseCircle size={18} />} label="Awaiting approval" value={count('DRAFT')} color="#f59e0b" />
        <Stat icon={<Star size={18} />} label="Total bookings" value={list.reduce((s, h) => s + h._count.bookings, 0)} color="#8b5cf6" />
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        {TABS.map(([id, label]) => <button key={id} onClick={() => setStatus(id)} style={btn('#16a34a', status !== id)}>{label}{id ? ` (${count(id)})` : ''}</button>)}
        <div style={{ position: 'relative', marginLeft: 'auto', width: 240 }}>
          <Search size={14} style={{ position: 'absolute', left: 12, top: 13, color: '#9ca3af' }} />
          <input style={{ ...inputS, paddingLeft: 34 }} placeholder="Search hotels" value={q} onChange={e => setQ(e.target.value)} />
        </div>
        <button style={btn()} onClick={() => setCreate(true)}><Plus size={14} /> Add hotel</button>
      </div>

      <div style={{ ...card, padding: 0, overflowX: 'auto' }}>
        {!shown.length ? <Empty text={list.length ? 'No hotels match' : 'No hotels yet. Add your first one.'} /> :
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, minWidth: 720 }}>
            <thead><tr style={{ textAlign: 'left', color: '#9ca3af', fontSize: 11, textTransform: 'uppercase' }}>{['Hotel', 'Login email', 'Rooms', 'Bookings', 'Rating', 'Status'].map(t => <th key={t} style={{ padding: '12px 14px' }}>{t}</th>)}</tr></thead>
            <tbody>{shown.map(h => (
              <tr key={h.id} onClick={() => setOpenId(h.id)} style={{ borderTop: '1px solid #f5f5f5', cursor: 'pointer' }}>
                <td style={{ padding: '12px 14px' }}><div style={{ fontWeight: 800 }}>{h.isFeatured && <Star size={12} fill="#f59e0b" color="#f59e0b" />} {h.name}</div><div style={{ fontSize: 11, color: '#9ca3af' }}>{h.area || h.address}</div></td>
                <td style={{ padding: '12px 14px' }}>{h.owner?.email}</td>
                <td style={{ padding: '12px 14px' }}>{h._count.roomTypes} type{h._count.roomTypes === 1 ? '' : 's'}</td>
                <td style={{ padding: '12px 14px', fontWeight: 700 }}>{h._count.bookings}</td>
                <td style={{ padding: '12px 14px' }}>{h.reviewCount ? `${Number(h.rating).toFixed(1)} (${h.reviewCount})` : '—'}</td>
                <td style={{ padding: '12px 14px' }}><Badge status={h.status} /></td>
              </tr>))}</tbody>
          </table>}
      </div>

      {openId && <Detail id={openId} api={api} toast={toast} onClose={() => setOpenId(null)} onChanged={load} />}
      {create && <CreateHotel api={api} toast={toast} onClose={() => setCreate(false)} onCreated={(hotel, email, password) => { setCreate(false); setCreds({ hotelName: hotel.name, email, password }); load(); }} />}
      {creds && <Credentials {...creds} toast={toast} onClose={() => setCreds(null)} />}
    </div>
  );
}

/* ───────── All hotel bookings (read-only oversight) ───────── */
export function AdminHotelBookings({ authFetch, toast }) {
  const api = makeApi(authFetch);
  const [hotels, setHotels] = useState([]);
  const [hotelId, setHotelId] = useState('');
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);

  useEffect(() => { api('/admin/hotels').then(setHotels).catch(() => {}); }, []); // eslint-disable-line
  const load = useCallback(async () => {
    const p = new URLSearchParams({ page, limit: 25, ...(hotelId && { hotelId }), ...(status && { status }), ...(q && { q }) });
    try { setData(await api(`/admin/hotel-bookings?${p}`)); } catch (e) { toast(e.message); }
  }, [hotelId, status, q, page]); // eslint-disable-line
  useEffect(() => { const t = setTimeout(load, q ? 350 : 0); return () => clearTimeout(t); }, [load]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {BOOKING_TABS.map(([id, label]) => <button key={id} onClick={() => { setStatus(id); setPage(1); }} style={btn('#16a34a', status !== id)}>{label}</button>)}
      </div>
      <div style={{ ...card, padding: 14, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <select style={{ ...inputS, width: 220 }} value={hotelId} onChange={e => { setHotelId(e.target.value); setPage(1); }}><option value="">All hotels</option>{hotels.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}</select>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <Search size={14} style={{ position: 'absolute', left: 12, top: 13, color: '#9ca3af' }} />
          <input style={{ ...inputS, paddingLeft: 34 }} placeholder="Code, guest name or phone" value={q} onChange={e => { setQ(e.target.value); setPage(1); }} />
        </div>
      </div>
      <div style={{ ...card, padding: 0, overflowX: 'auto' }}>
        {!data ? <div style={{ padding: 30, textAlign: 'center' }}><Spinner size={22} /></div> : !data.bookings.length ? <Empty text="No bookings" /> :
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, minWidth: 800 }}>
            <thead><tr style={{ textAlign: 'left', color: '#9ca3af', fontSize: 11, textTransform: 'uppercase' }}>{['Code', 'Hotel', 'Guest', 'Stay', 'Total', 'Source', 'Status'].map(t => <th key={t} style={{ padding: '12px 14px' }}>{t}</th>)}</tr></thead>
            <tbody>{data.bookings.map(b => (
              <tr key={b.id} style={{ borderTop: '1px solid #f5f5f5' }}>
                <td style={{ padding: '12px 14px', fontWeight: 800 }}>{b.code}<div style={{ fontSize: 11, color: '#9ca3af', fontWeight: 500 }}>{day(b.createdAt)}</div></td>
                <td style={{ padding: '12px 14px' }}>{b.hotel?.name}<div style={{ fontSize: 11, color: '#9ca3af' }}>{b.roomType?.name} × {b.rooms}</div></td>
                <td style={{ padding: '12px 14px' }}><b>{b.guestName}</b><div style={{ fontSize: 11, color: '#9ca3af' }}>{b.guestPhone}</div></td>
                <td style={{ padding: '12px 14px' }}>{day(b.checkIn)} → {day(b.checkOut)}</td>
                <td style={{ padding: '12px 14px', fontWeight: 800 }}>{money(b.totalAmount)}</td>
                <td style={{ padding: '12px 14px', color: '#6b7280' }}>{b.source.replace('_', '-')}</td>
                <td style={{ padding: '12px 14px' }}><Badge status={b.status} /></td>
              </tr>))}</tbody>
          </table>}
      </div>
      {data?.pagination.totalPages > 1 && (
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', alignItems: 'center', fontSize: 13 }}>
          <button disabled={page <= 1} style={btn('#6b7280', true)} onClick={() => setPage(p => p - 1)}>Prev</button>
          Page {page} of {data.pagination.totalPages}
          <button disabled={page >= data.pagination.totalPages} style={btn('#6b7280', true)} onClick={() => setPage(p => p + 1)}>Next</button>
        </div>)}
    </div>
  );
}

/* ═══════════ Wire into your admin dashboard ═══════════
   import { AdminHotels, AdminHotelBookings } from '../../components/admin/hotelsSection';
   nav:      ['hotels', 'Hotels', <Hotel size={18} />], ['hotel-bookings', 'Hotel bookings', <CalendarCheck size={18} />]
   render:   {section === 'hotels' && <AdminHotels authFetch={authFetch} toast={toast} />}
             {section === 'hotel-bookings' && <AdminHotelBookings authFetch={authFetch} toast={toast} />}
   The admin page also needs the .hd-grid CSS class (or swap it for your own grid):
     .hd-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(200px,1fr)); gap:14px; }
*/