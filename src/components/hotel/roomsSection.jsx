import { useState, useEffect, useCallback } from 'react';
import { Plus, Pencil, Trash2, Tag, Ban, Coffee, Users } from 'lucide-react';
import { makeApi, money, day, today, addDays, csv, arr, card, h3, inputS, btn, Badge, Empty, Field, Modal, Spinner, ImagePicker } from './ui';

const ROOM_AMENITIES = ['Air conditioning', 'Fan', 'Wi-Fi', 'TV', 'Hot water', 'Private bathroom', 'Mini fridge', 'Balcony', 'Desk', 'Wardrobe'];
const STATUSES = ['CLEAN', 'DIRTY', 'OCCUPIED', 'MAINTENANCE'];

/* ───────── Room type form ───────── */
function TypeForm({ initial, api, toast, onClose, onSaved }) {
  const [f, setF] = useState(initial || { name: '', description: '', pricePerNight: '', capacity: 2, totalRooms: 1, bedType: '', sizeSqm: '', breakfastIncluded: false, available: true, images: [], amenities: [] });
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF(p => ({ ...p, [k]: v }));
  const toggleAm = a => set('amenities', f.amenities.includes(a) ? f.amenities.filter(x => x !== a) : [...f.amenities, a]);

  async function save() {
    setBusy(true);
    try {
      const body = { ...f, pricePerNight: Number(f.pricePerNight), capacity: Number(f.capacity), totalRooms: Number(f.totalRooms), sizeSqm: f.sizeSqm === '' || f.sizeSqm == null ? null : Number(f.sizeSqm) };
      delete body.id; delete body.hotelId; delete body._count; delete body.rooms;
      await api(initial?.id ? `/hotel-portal/room-types/${initial.id}` : '/hotel-portal/room-types', { method: initial?.id ? 'PATCH' : 'POST', body });
      toast('Room type saved ✓'); onSaved(); onClose();
    } catch (e) { toast(e.message); }
    setBusy(false);
  }
  return (
    <Modal title={initial?.id ? 'Edit room type' : 'New room type'} onClose={onClose} width={620}>
      <Field label="Name"><input style={inputS} value={f.name} onChange={e => set('name', e.target.value)} placeholder="Standard, Executive, Self-contained…" /></Field>
      <div style={{ display: 'flex', gap: 8 }}>
        <Field label="Price / night (GHS)" flex={1}><input type="number" style={inputS} value={f.pricePerNight} onChange={e => set('pricePerNight', e.target.value)} /></Field>
        <Field label="Sleeps (per room)" flex={1}><input type="number" min={1} style={inputS} value={f.capacity} onChange={e => set('capacity', e.target.value)} /></Field>
        <Field label="Rooms of this type" flex={1}><input type="number" min={1} style={inputS} value={f.totalRooms} onChange={e => set('totalRooms', e.target.value)} /></Field>
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <Field label="Bed type" flex={1}><input style={inputS} value={f.bedType || ''} onChange={e => set('bedType', e.target.value)} placeholder="1 King" /></Field>
        <Field label="Size (m²)" flex={1}><input type="number" style={inputS} value={f.sizeSqm ?? ''} onChange={e => set('sizeSqm', e.target.value)} /></Field>
      </div>
      <Field label="Description"><textarea rows={2} style={{ ...inputS, height: 'auto', padding: 10 }} value={f.description || ''} onChange={e => set('description', e.target.value)} /></Field>
      <Field label="Photos (first is the cover)"><ImagePicker value={f.images} onChange={v => set('images', v)} toast={toast} /></Field>
      <Field label="Amenities">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{ROOM_AMENITIES.map(a => <button key={a} type="button" onClick={() => toggleAm(a)} style={{ ...btn('#16a34a', !f.amenities.includes(a)), padding: '4px 10px', fontSize: 12 }}>{a}</button>)}</div>
      </Field>
      <div style={{ display: 'flex', gap: 18, margin: '4px 0 16px', fontSize: 13 }}>
        <label style={{ display: 'flex', gap: 6 }}><input type="checkbox" checked={f.breakfastIncluded} onChange={e => set('breakfastIncluded', e.target.checked)} /> Breakfast included</label>
        <label style={{ display: 'flex', gap: 6 }}><input type="checkbox" checked={f.available} onChange={e => set('available', e.target.checked)} /> On sale</label>
      </div>
      <button disabled={busy} style={{ ...btn(), width: '100%', justifyContent: 'center', padding: 12 }} onClick={save}>{busy ? 'Saving…' : 'Save room type'}</button>
    </Modal>
  );
}

/* ───────── Rates & blocks ───────── */
function RatesBlocks({ type, api, toast, onClose }) {
  const [rates, setRates] = useState([]);
  const [blocks, setBlocks] = useState([]);
  const [r, setR] = useState({ label: '', startDate: today(), endDate: addDays(today(), 2), price: '' });
  const [b, setB] = useState({ startDate: today(), endDate: addDays(today(), 2), quantity: 1, reason: '' });

  const load = useCallback(async () => {
    try { const [a, c] = await Promise.all([api(`/hotel-portal/room-types/${type.id}/rates`), api(`/hotel-portal/room-types/${type.id}/blocks`)]); setRates(a); setBlocks(c); } catch (e) { toast(e.message); }
  }, [type.id]); // eslint-disable-line
  useEffect(() => { load(); }, [load]);

  const act = (fn, msg) => async () => { try { await fn(); toast(msg); load(); } catch (e) { toast(e.message); } };
  const mini = { ...inputS, height: 36 };

  return (
    <Modal title={`${type.name} — rates & availability`} onClose={onClose} width={640}>
      <h3 style={h3}><Tag size={13} /> Special prices (weekends, holidays, peak season)</h3>
      <div style={{ fontSize: 12, color: '#9ca3af', marginBottom: 8 }}>Base price is {money(type.pricePerNight)}. Dates are inclusive; the newest rule wins when they overlap.</div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
        <input style={{ ...mini, flex: 1, minWidth: 110 }} placeholder="Label" value={r.label} onChange={e => setR({ ...r, label: e.target.value })} />
        <input type="date" style={{ ...mini, width: 140 }} value={r.startDate} onChange={e => setR({ ...r, startDate: e.target.value })} />
        <input type="date" style={{ ...mini, width: 140 }} value={r.endDate} onChange={e => setR({ ...r, endDate: e.target.value })} />
        <input type="number" style={{ ...mini, width: 100 }} placeholder="GHS" value={r.price} onChange={e => setR({ ...r, price: e.target.value })} />
        <button style={btn()} onClick={act(() => api(`/hotel-portal/room-types/${type.id}/rates`, { method: 'POST', body: { ...r, price: Number(r.price) } }), 'Rate added')}>Add</button>
      </div>
      {rates.length ? rates.map(x => (
        <div key={x.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderTop: '1px solid #f5f5f5', fontSize: 13 }}>
          <span><b>{money(x.price)}</b> · {x.label || 'Special rate'} · {day(x.startDate)} – {day(x.endDate)}</span>
          <button style={{ ...btn('#dc2626', true), padding: '3px 8px' }} onClick={act(() => api(`/hotel-portal/rates/${x.id}`, { method: 'DELETE' }), 'Rate removed')}><Trash2 size={12} /></button>
        </div>)) : <Empty text="No special prices" />}

      <h3 style={{ ...h3, marginTop: 22 }}><Ban size={13} /> Close rooms for sale</h3>
      <div style={{ fontSize: 12, color: '#9ca3af', marginBottom: 8 }}>Use for renovation, maintenance or rooms you've sold offline.</div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
        <input type="date" style={{ ...mini, width: 140 }} value={b.startDate} onChange={e => setB({ ...b, startDate: e.target.value })} />
        <input type="date" style={{ ...mini, width: 140 }} value={b.endDate} onChange={e => setB({ ...b, endDate: e.target.value })} />
        <input type="number" min={1} max={type.totalRooms} style={{ ...mini, width: 80 }} value={b.quantity} onChange={e => setB({ ...b, quantity: e.target.value })} title="Rooms" />
        <input style={{ ...mini, flex: 1, minWidth: 110 }} placeholder="Reason" value={b.reason} onChange={e => setB({ ...b, reason: e.target.value })} />
        <button style={btn('#dc2626')} onClick={act(() => api(`/hotel-portal/room-types/${type.id}/blocks`, { method: 'POST', body: { ...b, quantity: Number(b.quantity) } }), 'Rooms closed')}>Close</button>
      </div>
      {blocks.length ? blocks.map(x => (
        <div key={x.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderTop: '1px solid #f5f5f5', fontSize: 13 }}>
          <span><b>{x.quantity} room{x.quantity > 1 ? 's' : ''}</b> · {x.reason || 'Closed'} · {day(x.startDate)} – {day(x.endDate)}</span>
          <button style={{ ...btn('#dc2626', true), padding: '3px 8px' }} onClick={act(() => api(`/hotel-portal/blocks/${x.id}`, { method: 'DELETE' }), 'Reopened')}><Trash2 size={12} /></button>
        </div>)) : <Empty text="Nothing closed" />}
    </Modal>
  );
}

/* ───────── Physical rooms / housekeeping ───────── */
function RoomsBoard({ types, api, toast }) {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [add, setAdd] = useState(false);
  const [nf, setNf] = useState({ roomTypeId: '', numbers: '', floor: '' });
  const load = useCallback(async () => { try { setRooms(await api('/hotel-portal/rooms')); } catch (e) { toast(e.message); } setLoading(false); }, []); // eslint-disable-line
  useEffect(() => { load(); }, [load]);

  // "101-110" expands to 101..110, plus comma-separated singles
  function expand(s) {
    return csv(s).flatMap(p => {
      const m = p.match(/^(\d+)\s*-\s*(\d+)$/);
      if (!m) return [p];
      const [a, z] = [Number(m[1]), Number(m[2])];
      return z >= a && z - a < 200 ? Array.from({ length: z - a + 1 }, (_, i) => String(a + i)) : [p];
    });
  }
  async function create() {
    try { const r = await api('/hotel-portal/rooms', { method: 'POST', body: { roomTypeId: nf.roomTypeId || types[0]?.id, numbers: expand(nf.numbers), floor: nf.floor } }); toast(`${r.created} room(s) added${r.skipped ? `, ${r.skipped} already existed` : ''}`); setAdd(false); setNf({ roomTypeId: '', numbers: '', floor: '' }); load(); }
    catch (e) { toast(e.message); }
  }
  const setStatus = async (id, status) => { try { await api(`/hotel-portal/rooms/${id}`, { method: 'PATCH', body: { status } }); setRooms(rs => rs.map(r => r.id === id ? { ...r, status } : r)); } catch (e) { toast(e.message); } };
  const del = async id => { if (!window.confirm('Delete this room?')) return; try { await api(`/hotel-portal/rooms/${id}`, { method: 'DELETE' }); load(); } catch (e) { toast(e.message); } };

  const counts = STATUSES.map(s => [s, rooms.filter(r => r.status === s).length]);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        {counts.map(([s, n]) => <span key={s} style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13 }}><Badge status={s} /> <b>{n}</b></span>)}
        <button style={{ ...btn(), marginLeft: 'auto' }} onClick={() => setAdd(true)} disabled={!types.length}><Plus size={14} /> Add rooms</button>
      </div>
      {loading ? <Spinner size={22} /> : !rooms.length ? <div style={card}><Empty text={types.length ? 'No rooms yet. Add room numbers to assign guests and track housekeeping.' : 'Create a room type first.'} /></div> :
        types.map(t => {
          const list = rooms.filter(r => r.roomTypeId === t.id);
          if (!list.length) return null;
          return (
            <div key={t.id} style={card}>
              <h3 style={h3}>{t.name} <span style={{ color: '#9ca3af', fontWeight: 600 }}>· {list.length} room{list.length > 1 ? 's' : ''}</span></h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(150px,1fr))', gap: 10 }}>
                {list.map(r => (
                  <div key={r.id} style={{ border: '1.5px solid #f0f0f0', borderRadius: 12, padding: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <b style={{ fontSize: 16 }}>{r.number}</b>
                      <button onClick={() => del(r.id)} style={{ border: 'none', background: 'none', color: '#d1d5db', cursor: 'pointer' }}><Trash2 size={13} /></button>
                    </div>
                    {r.floor && <div style={{ fontSize: 11, color: '#9ca3af', marginBottom: 4 }}>Floor {r.floor}</div>}
                    <select value={r.status} onChange={e => setStatus(r.id, e.target.value)} style={{ ...inputS, height: 32, fontSize: 12 }}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select>
                  </div>))}
              </div>
            </div>);
        })}
      {add && (
        <Modal title="Add rooms" onClose={() => setAdd(false)} width={440}>
          <Field label="Room type"><select style={inputS} value={nf.roomTypeId || types[0]?.id} onChange={e => setNf({ ...nf, roomTypeId: e.target.value })}>{types.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></Field>
          <Field label="Room numbers"><input style={inputS} value={nf.numbers} onChange={e => setNf({ ...nf, numbers: e.target.value })} placeholder="101-110, 205, 206" /></Field>
          <Field label="Floor (optional)"><input style={inputS} value={nf.floor} onChange={e => setNf({ ...nf, floor: e.target.value })} /></Field>
          <button style={{ ...btn(), width: '100%', justifyContent: 'center', padding: 12 }} onClick={create}>Add rooms</button>
        </Modal>)}
    </div>
  );
}

/* ───────── Section ───────── */
export function Rooms({ authFetch, toast }) {
  const api = makeApi(authFetch);
  const [tab, setTab] = useState('types');
  const [types, setTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [edit, setEdit] = useState(null); // {} = new
  const [rb, setRb] = useState(null);

  const load = useCallback(async () => { try { setTypes(await api('/hotel-portal/room-types')); } catch (e) { toast(e.message); } setLoading(false); }, []); // eslint-disable-line
  useEffect(() => { load(); }, [load]);

  async function remove(t) {
    if (!window.confirm(`Delete "${t.name}"?`)) return;
    try { const r = await api(`/hotel-portal/room-types/${t.id}`, { method: 'DELETE' }); toast(r.message || 'Deleted'); load(); } catch (e) { toast(e.message); }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', gap: 8 }}>
        <button style={btn('#16a34a', tab !== 'types')} onClick={() => setTab('types')}>Room types & prices</button>
        <button style={btn('#16a34a', tab !== 'rooms')} onClick={() => setTab('rooms')}>Rooms & housekeeping</button>
        {tab === 'types' && <button style={{ ...btn(), marginLeft: 'auto' }} onClick={() => setEdit({})}><Plus size={14} /> New room type</button>}
      </div>

      {tab === 'rooms' ? <RoomsBoard types={types.filter(t => t.available)} api={api} toast={toast} /> :
        loading ? <Spinner size={22} /> : !types.length ? <div style={card}><Empty text="No room types yet. Add your first room type to start taking bookings." /></div> :
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: 14 }}>
            {types.map(t => (
              <div key={t.id} style={{ ...card, padding: 0, overflow: 'hidden', opacity: t.available ? 1 : 0.6 }}>
                <div style={{ height: 140, background: '#f3f4f6' }}>{arr(t.images)[0] && <img src={t.images[0]} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}</div>
                <div style={{ padding: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                    <div style={{ fontWeight: 900, fontSize: 16 }}>{t.name}</div>
                    <Badge status={t.available ? 'ACTIVE' : 'INACTIVE'} />
                  </div>
                  <div style={{ fontSize: 20, fontWeight: 900, color: '#16a34a', margin: '4px 0' }}>{money(t.pricePerNight)}<span style={{ fontSize: 12, color: '#9ca3af', fontWeight: 600 }}> / night</span></div>
                  <div style={{ fontSize: 12, color: '#6b7280', display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 12 }}>
                    <span><Users size={11} /> sleeps {t.capacity}</span><span>{t.totalRooms} room{t.totalRooms > 1 ? 's' : ''}</span>{t.bedType && <span>{t.bedType}</span>}{t.breakfastIncluded && <span><Coffee size={11} /> breakfast</span>}
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button style={btn('#16a34a', true)} onClick={() => setEdit(t)}><Pencil size={12} /> Edit</button>
                    <button style={btn('#3b82f6', true)} onClick={() => setRb(t)}><Tag size={12} /> Rates</button>
                    <button style={{ ...btn('#dc2626', true), marginLeft: 'auto' }} onClick={() => remove(t)}><Trash2 size={12} /></button>
                  </div>
                </div>
              </div>))}
          </div>}

      {edit && <TypeForm initial={edit.id ? edit : null} api={api} toast={toast} onClose={() => setEdit(null)} onSaved={load} />}
      {rb && <RatesBlocks type={rb} api={api} toast={toast} onClose={() => setRb(null)} />}
    </div>
  );
}