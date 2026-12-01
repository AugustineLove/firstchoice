import { useState, useEffect, useCallback } from 'react';
import { Search, Phone, Plus, X, StickyNote, User, BedDouble, Wallet } from 'lucide-react';
import { makeApi, money, day, today, addDays, card, h3, inputS, btn, Badge, Empty, Field, Modal, Spinner } from './ui';

const TABS = [['', 'All'], ['PENDING', 'Needs response'], ['CONFIRMED', 'Upcoming'], ['CHECKED_IN', 'In house'], ['COMPLETED', 'Completed'], ['CANCELLED', 'Cancelled']];
const short = c => c;

function Row({ k, v }) {
  return v || v === 0 ? <div style={{ display: 'flex', gap: 10, padding: '4px 0', fontSize: 13 }}><span style={{ width: 100, color: '#9ca3af', flexShrink: 0 }}>{k}</span><span style={{ fontWeight: 600, wordBreak: 'break-word' }}>{v}</span></div> : null;
}

/* ───────── Booking drawer ───────── */
function Drawer({ id, authFetch, onClose, onChanged, toast }) {
  const api = makeApi(authFetch);
  const [b, setB] = useState(null);
  const [busy, setBusy] = useState(false);
  const [modal, setModal] = useState(null); // 'checkin' | 'reason:REJECTED' | 'reason:CANCELLED' | 'pay'
  const [rooms, setRooms] = useState([]);
  const [picked, setPicked] = useState([]);
  const [reason, setReason] = useState('');
  const [amount, setAmount] = useState('');
  const [markPaid, setMarkPaid] = useState(true);
  const [notes, setNotes] = useState('');

  const load = useCallback(async () => {
    try { const d = await api(`/hotel-portal/bookings/${id}`); setB(d); setNotes(d.notes || ''); } catch (e) { toast(e.message); onClose(); }
  }, [id]); // eslint-disable-line
  useEffect(() => { load(); }, [load]);

  async function run(fn, okMsg) {
    setBusy(true);
    try { await fn(); toast(okMsg); setModal(null); setReason(''); setAmount(''); await load(); onChanged(); }
    catch (e) { toast(e.message); }
    setBusy(false);
  }
  const setStatus = (status, extra = {}, msg) => run(() => api(`/hotel-portal/bookings/${id}/status`, { method: 'PATCH', body: { status, ...extra } }), msg || `Booking ${status.replace(/_/g, ' ').toLowerCase()}`);

  async function openCheckIn() {
    setModal('checkin'); setPicked([]);
    try { const all = await api('/hotel-portal/rooms'); setRooms(all.filter(r => r.roomTypeId === b.roomTypeId && r.status === 'CLEAN')); } catch (e) { toast(e.message); }
  }

  if (!b) return <Shell onClose={onClose}><div style={{ padding: 40, textAlign: 'center' }}><Spinner size={24} /></div></Shell>;
  const balance = b.totalAmount - b.amountPaid;
  const sec = { ...card, padding: 16, marginBottom: 12 };

  return (
    <Shell onClose={onClose}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <div><div style={{ fontSize: 18, fontWeight: 900 }}>{b.code}</div><div style={{ fontSize: 12, color: '#9ca3af' }}>{b.source.replace('_', '-')} · booked {day(b.createdAt)}</div></div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Badge status={b.status} /><button onClick={onClose} style={{ border: 'none', background: '#f3f4f6', borderRadius: 8, padding: 6, cursor: 'pointer' }}><X size={16} /></button></div>
      </div>

      <div style={sec}>
        <h3 style={h3}><User size={13} /> Guest</h3>
        <Row k="Name" v={b.guestName} />
        <Row k="Phone" v={<a href={`tel:${b.guestPhone}`} style={{ color: '#16a34a' }}>{b.guestPhone}</a>} />
        <Row k="Email" v={b.guestEmail} />
        <Row k="Guests" v={b.guests} />
        {b.specialRequests && <div style={{ marginTop: 8, fontSize: 13, background: '#fffbeb', color: '#92400e', padding: 10, borderRadius: 8 }}><StickyNote size={12} /> {b.specialRequests}</div>}
      </div>

      <div style={sec}>
        <h3 style={h3}><BedDouble size={13} /> Stay</h3>
        <Row k="Room type" v={`${b.roomType?.name} × ${b.rooms}`} />
        <Row k="Check-in" v={day(b.checkIn)} />
        <Row k="Check-out" v={day(b.checkOut)} />
        <Row k="Nights" v={b.nights} />
        <Row k="Rooms" v={b.assignedRooms?.length ? b.assignedRooms.map(r => r.number).join(', ') : null} />
        {b.cancelReason && <Row k="Reason" v={`${b.cancelReason} (${b.cancelledBy?.toLowerCase()})${b.lateCancellation ? ' · late cancellation' : ''}`} />}
      </div>

      <div style={sec}>
        <h3 style={h3}><Wallet size={13} /> Payment</h3>
        {(b.priceBreakdown || []).map(p => <Row key={p.date} k={day(p.date)} v={`${money(p.price)}${p.label ? ` · ${p.label}` : ''}`} />)}
        <div style={{ borderTop: '1px dashed #e5e7eb', margin: '8px 0' }} />
        <Row k="Rooms total" v={money(b.subtotal)} />
        {b.serviceCharge > 0 && <Row k="Service charge" v={money(b.serviceCharge)} />}
        {b.taxAmount > 0 && <Row k="Tax" v={money(b.taxAmount)} />}
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16, fontWeight: 900, marginTop: 6 }}><span>Total</span><span style={{ color: '#16a34a' }}>{money(b.totalAmount)}</span></div>
        <Row k="Paid" v={money(b.amountPaid)} />
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 6 }}>
          <Badge status={b.paymentStatus === 'PAID' ? 'PAID' : 'PENDING'} /><span style={{ fontSize: 12, color: '#6b7280' }}>{b.paymentMethod} · balance {money(balance)}</span>
          {balance > 0 && !['CANCELLED', 'REJECTED', 'NO_SHOW'].includes(b.status) && <button style={{ ...btn('#16a34a', true), marginLeft: 'auto', padding: '4px 10px', fontSize: 12 }} onClick={() => { setAmount(String(balance)); setModal('pay'); }}>Record payment</button>}
        </div>
      </div>

      <div style={sec}>
        <h3 style={h3}>Internal notes</h3>
        <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} placeholder="Only visible to hotel staff" style={{ ...inputS, height: 'auto', padding: 10, resize: 'vertical' }} />
        {notes !== (b.notes || '') && <button disabled={busy} style={{ ...btn('#16a34a', true), marginTop: 8 }} onClick={() => run(() => api(`/hotel-portal/bookings/${id}/notes`, { method: 'PATCH', body: { notes } }), 'Saved')}>Save note</button>}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {b.status === 'PENDING' && <><button disabled={busy} style={{ ...btn(), padding: 12 }} onClick={() => setStatus('CONFIRMED', {}, 'Booking confirmed')}>Confirm booking</button>
          <button disabled={busy} style={{ ...btn('#dc2626', true), padding: 12 }} onClick={() => setModal('reason:REJECTED')}>Reject</button></>}
        {b.status === 'CONFIRMED' && <><button disabled={busy} style={{ ...btn(), padding: 12 }} onClick={openCheckIn}>Check in guest</button>
          <div style={{ display: 'flex', gap: 8 }}>
            <button disabled={busy} style={{ ...btn('#9a3412', true), flex: 1, justifyContent: 'center' }} onClick={() => window.confirm('Mark as no-show? Rooms are released.') && setStatus('NO_SHOW')}>No-show</button>
            <button disabled={busy} style={{ ...btn('#dc2626', true), flex: 1, justifyContent: 'center' }} onClick={() => setModal('reason:CANCELLED')}>Cancel</button>
          </div></>}
        {b.status === 'CHECKED_IN' && <button disabled={busy} style={{ ...btn(), padding: 12 }} onClick={() => setModal('checkout')}>Check out guest</button>}
      </div>

      {modal === 'checkin' && (
        <Modal title="Check in" onClose={() => setModal(null)} width={440}>
          <div style={{ fontSize: 13, color: '#6b7280', marginBottom: 10 }}>Assign {b.rooms} clean {b.roomType?.name} room{b.rooms > 1 ? 's' : ''}, or skip to check in without assigning.</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
            {rooms.length ? rooms.map(r => {
              const on = picked.includes(r.id);
              return <button key={r.id} onClick={() => setPicked(p => on ? p.filter(x => x !== r.id) : [...p, r.id])} style={{ ...btn('#16a34a', !on), minWidth: 56, justifyContent: 'center' }}>{r.number}</button>;
            }) : <Empty text="No clean rooms of this type (add rooms under Rooms & rates)" />}
          </div>
          <button disabled={busy || (picked.length > 0 && picked.length !== b.rooms)} style={{ ...btn(), width: '100%', justifyContent: 'center', padding: 12 }} onClick={() => setStatus('CHECKED_IN', { roomIds: picked }, 'Guest checked in')}>
            {picked.length ? `Check in to ${picked.length} room(s)` : 'Check in without assigning'}
          </button>
          {picked.length > 0 && picked.length !== b.rooms && <div style={{ fontSize: 12, color: '#dc2626', marginTop: 6 }}>Pick exactly {b.rooms}.</div>}
        </Modal>
      )}
      {modal === 'checkout' && (
        <Modal title="Check out" onClose={() => setModal(null)} width={420}>
          <div style={{ fontSize: 14, marginBottom: 10 }}>Balance due: <b>{money(balance)}</b></div>
          {balance > 0 && <label style={{ display: 'flex', gap: 8, fontSize: 13, marginBottom: 14 }}><input type="checkbox" checked={markPaid} onChange={e => setMarkPaid(e.target.checked)} /> Guest has paid the full balance</label>}
          <button disabled={busy} style={{ ...btn(), width: '100%', justifyContent: 'center', padding: 12 }} onClick={() => setStatus('COMPLETED', { markPaid }, 'Guest checked out')}>Complete check-out</button>
          <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 8 }}>Assigned rooms are set to Dirty for housekeeping.</div>
        </Modal>
      )}
      {modal?.startsWith('reason:') && (
        <Modal title={modal === 'reason:REJECTED' ? 'Reject booking' : 'Cancel booking'} onClose={() => setModal(null)} width={420}>
          <Field label="Reason (the guest will see this)"><textarea value={reason} onChange={e => setReason(e.target.value)} rows={3} style={{ ...inputS, height: 'auto', padding: 10 }} placeholder="e.g. No rooms available for those dates" /></Field>
          <button disabled={busy || !reason.trim()} style={{ ...btn('#dc2626'), width: '100%', justifyContent: 'center', padding: 12 }} onClick={() => setStatus(modal.split(':')[1], { reason })}>Confirm</button>
        </Modal>
      )}
      {modal === 'pay' && (
        <Modal title="Record payment" onClose={() => setModal(null)} width={380}>
          <Field label="Amount (GHS)"><input type="number" style={inputS} value={amount} onChange={e => setAmount(e.target.value)} /></Field>
          <button disabled={busy} style={{ ...btn(), width: '100%', justifyContent: 'center', padding: 12 }} onClick={() => run(() => api(`/hotel-portal/bookings/${id}/payments`, { method: 'POST', body: { amount: Number(amount) } }), 'Payment recorded')}>Save payment</button>
        </Modal>
      )}
    </Shell>
  );
}

function Shell({ children, onClose }) {
  return (<>
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.35)', zIndex: 200 }} />
    <div style={{ position: 'fixed', top: 0, right: 0, bottom: 0, width: 'min(500px,100vw)', background: '#f8faf8', zIndex: 201, overflowY: 'auto', padding: 20 }}>{children}</div>
  </>);
}

/* ───────── Walk-in / phone booking ───────── */
function WalkIn({ authFetch, onClose, onDone, toast }) {
  const api = makeApi(authFetch);
  const [types, setTypes] = useState([]);
  const [f, setF] = useState({ roomTypeId: '', checkIn: today(), checkOut: addDays(today(), 1), guests: 1, rooms: 1, guestName: '', guestPhone: '', specialRequests: '', source: 'WALK_IN' });
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF(p => ({ ...p, [k]: v }));
  useEffect(() => { api('/hotel-portal/room-types').then(t => { const a = t.filter(x => x.available); setTypes(a); if (a[0]) set('roomTypeId', a[0].id); }).catch(e => toast(e.message)); }, []); // eslint-disable-line

  async function save() {
    setBusy(true);
    try { const b = await api('/hotel-portal/bookings/walk-in', { method: 'POST', body: { ...f, guests: Number(f.guests), rooms: Number(f.rooms) } }); toast(`Booked ${b.code} · ${money(b.totalAmount)}`); onDone(); onClose(); }
    catch (e) { toast(e.message); }
    setBusy(false);
  }
  return (
    <Modal title="New booking" onClose={onClose}>
      <Field label="Booking type"><select style={inputS} value={f.source} onChange={e => set('source', e.target.value)}><option value="WALK_IN">Walk-in</option><option value="PHONE">Phone</option></select></Field>
      <Field label="Room type"><select style={inputS} value={f.roomTypeId} onChange={e => set('roomTypeId', e.target.value)}>{types.map(t => <option key={t.id} value={t.id}>{t.name} · {money(t.pricePerNight)}</option>)}</select></Field>
      <div style={{ display: 'flex', gap: 8 }}>
        <Field label="Check-in" flex={1}><input type="date" min={today()} style={inputS} value={f.checkIn} onChange={e => { set('checkIn', e.target.value); if (e.target.value >= f.checkOut) set('checkOut', addDays(e.target.value, 1)); }} /></Field>
        <Field label="Check-out" flex={1}><input type="date" min={addDays(f.checkIn, 1)} style={inputS} value={f.checkOut} onChange={e => set('checkOut', e.target.value)} /></Field>
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <Field label="Rooms" flex={1}><input type="number" min={1} style={inputS} value={f.rooms} onChange={e => set('rooms', e.target.value)} /></Field>
        <Field label="Guests" flex={1}><input type="number" min={1} style={inputS} value={f.guests} onChange={e => set('guests', e.target.value)} /></Field>
      </div>
      <Field label="Guest name"><input style={inputS} value={f.guestName} onChange={e => set('guestName', e.target.value)} /></Field>
      <Field label="Guest phone"><input style={inputS} value={f.guestPhone} onChange={e => set('guestPhone', e.target.value)} /></Field>
      <Field label="Special requests"><input style={inputS} value={f.specialRequests} onChange={e => set('specialRequests', e.target.value)} /></Field>
      <div style={{ fontSize: 11, color: '#9ca3af', marginBottom: 10 }}>Price, tax and availability are checked automatically. Walk-in and phone bookings are confirmed immediately.</div>
      <button disabled={busy || !f.roomTypeId} style={{ ...btn(), width: '100%', justifyContent: 'center', padding: 12 }} onClick={save}>{busy ? 'Booking…' : 'Create booking'}</button>
    </Modal>
  );
}

/* ───────── Section ───────── */
export function Bookings({ authFetch, toast, onChanged, focusStatus }) {
  const api = makeApi(authFetch);
  const [status, setStatus] = useState(focusStatus || '');
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState(null);
  const [walk, setWalk] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const p = new URLSearchParams({ page, limit: 20, ...(status && { status }), ...(q && { q }), ...(from && { from }), ...(to && { to }) });
    try { setData(await api(`/hotel-portal/bookings?${p}`)); } catch (e) { toast(e.message); }
    setLoading(false);
  }, [status, q, from, to, page]); // eslint-disable-line
  useEffect(() => { const t = setTimeout(load, q ? 350 : 0); return () => clearTimeout(t); }, [load]); // eslint-disable-line

  const reload = () => { load(); onChanged?.(); };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        {TABS.map(([id, label]) => <button key={id} onClick={() => { setStatus(id); setPage(1); }} style={btn('#16a34a', status !== id)}>{label}</button>)}
        <button style={{ ...btn(), marginLeft: 'auto' }} onClick={() => setWalk(true)}><Plus size={14} /> New booking</button>
      </div>
      <div style={{ ...card, padding: 14, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <Search size={14} style={{ position: 'absolute', left: 12, top: 13, color: '#9ca3af' }} />
          <input style={{ ...inputS, paddingLeft: 34 }} placeholder="Search code, guest name or phone" value={q} onChange={e => { setQ(e.target.value); setPage(1); }} />
        </div>
        <input type="date" style={{ ...inputS, width: 150 }} value={from} onChange={e => { setFrom(e.target.value); setPage(1); }} title="Arrivals from" />
        <input type="date" style={{ ...inputS, width: 150 }} value={to} onChange={e => { setTo(e.target.value); setPage(1); }} title="Arrivals to" />
      </div>

      <div style={{ ...card, padding: 0, overflowX: 'auto' }}>
        {loading && !data ? <div style={{ padding: 30, textAlign: 'center' }}><Spinner size={22} /></div> :
          !data?.bookings.length ? <Empty text="No bookings match" /> :
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, minWidth: 720 }}>
              <thead><tr style={{ textAlign: 'left', color: '#9ca3af', fontSize: 11, textTransform: 'uppercase' }}>{['Code', 'Guest', 'Room', 'Stay', 'Total', 'Status'].map(h => <th key={h} style={{ padding: '12px 14px' }}>{h}</th>)}</tr></thead>
              <tbody>{data.bookings.map(b => (
                <tr key={b.id} onClick={() => setOpenId(b.id)} style={{ borderTop: '1px solid #f5f5f5', cursor: 'pointer' }}>
                  <td style={{ padding: '12px 14px', fontWeight: 800 }}>{short(b.code)}</td>
                  <td style={{ padding: '12px 14px' }}><div style={{ fontWeight: 700 }}>{b.guestName}</div><div style={{ fontSize: 11, color: '#9ca3af' }}><Phone size={10} /> {b.guestPhone}</div></td>
                  <td style={{ padding: '12px 14px' }}>{b.roomType?.name} × {b.rooms}</td>
                  <td style={{ padding: '12px 14px' }}>{day(b.checkIn)} → {day(b.checkOut)}<div style={{ fontSize: 11, color: '#9ca3af' }}>{b.nights} night{b.nights > 1 ? 's' : ''}</div></td>
                  <td style={{ padding: '12px 14px', fontWeight: 800 }}>{money(b.totalAmount)}<div style={{ fontSize: 11, color: b.paymentStatus === 'PAID' ? '#16a34a' : '#9ca3af' }}>{b.paymentStatus === 'PAID' ? 'Paid' : `Paid ${money(b.amountPaid)}`}</div></td>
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

      {openId && <Drawer id={openId} authFetch={authFetch} toast={toast} onClose={() => setOpenId(null)} onChanged={reload} />}
      {walk && <WalkIn authFetch={authFetch} toast={toast} onClose={() => setWalk(false)} onDone={reload} />}
    </div>
  );
}