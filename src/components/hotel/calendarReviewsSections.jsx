import { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight, Star, MessageSquare } from 'lucide-react';
import { makeApi, money, day, today, addDays, card, inputS, btn, Empty, Spinner } from './ui';

/* ───────── Availability calendar ───────── */
export function CalendarSection({ authFetch, toast }) {
  const api = makeApi(authFetch);
  const [start, setStart] = useState(today());
  const [span, setSpan] = useState(14);
  const [rows, setRows] = useState(null);

  const load = useCallback(async () => {
    setRows(null);
    try { setRows(await api(`/hotel-portal/calendar?from=${start}&to=${addDays(start, span - 1)}`)); } catch (e) { toast(e.message); setRows([]); }
  }, [start, span]); // eslint-disable-line
  useEffect(() => { load(); }, [load]);

  const cell = (left, total) => {
    if (left === 0) return ['#fee2e2', '#991b1b'];
    if (left <= Math.max(1, Math.floor(total * 0.3))) return ['#fef3c7', '#92400e'];
    return ['#d1fae5', '#065f46'];
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <button style={btn('#6b7280', true)} onClick={() => setStart(addDays(start, -span))}><ChevronLeft size={14} /></button>
        <input type="date" style={{ ...inputS, width: 160 }} value={start} onChange={e => e.target.value && setStart(e.target.value)} />
        <button style={btn('#6b7280', true)} onClick={() => setStart(addDays(start, span))}><ChevronRight size={14} /></button>
        <button style={btn('#6b7280', true)} onClick={() => setStart(today())}>Today</button>
        <select style={{ ...inputS, width: 120, marginLeft: 'auto' }} value={span} onChange={e => setSpan(Number(e.target.value))}>{[7, 14, 21, 30].map(n => <option key={n} value={n}>{n} days</option>)}</select>
      </div>
      <div style={{ display: 'flex', gap: 14, fontSize: 12, color: '#6b7280' }}>
        <span><b style={{ color: '#065f46' }}>■</b> Available</span><span><b style={{ color: '#92400e' }}>■</b> Filling up</span><span><b style={{ color: '#991b1b' }}>■</b> Sold out / closed</span>
        <span style={{ marginLeft: 'auto' }}>Number = rooms left · small = price</span>
      </div>
      <div style={{ ...card, padding: 0, overflowX: 'auto' }}>
        {!rows ? <div style={{ padding: 30, textAlign: 'center' }}><Spinner size={22} /></div> : !rows.length ? <Empty text="Add room types to see availability" /> :
          <table style={{ borderCollapse: 'separate', borderSpacing: 3, fontSize: 12, minWidth: 'max-content' }}>
            <thead><tr><th style={{ textAlign: 'left', padding: '10px 12px', position: 'sticky', left: 0, background: '#fff', minWidth: 140 }}>Room type</th>
              {rows[0].days.map(d => { const dt = new Date(d.date + 'T00:00:00Z'); const wk = [0, 6].includes(dt.getUTCDay()); return <th key={d.date} style={{ padding: '6px 4px', minWidth: 54, color: wk ? '#16a34a' : '#6b7280', fontWeight: 700 }}>{dt.toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' })}<div style={{ fontWeight: 600, color: '#9ca3af' }}>{dt.getUTCDate()}/{dt.getUTCMonth() + 1}</div></th>; })}
            </tr></thead>
            <tbody>{rows.map(r => (
              <tr key={r.roomTypeId}>
                <td style={{ padding: '8px 12px', fontWeight: 800, position: 'sticky', left: 0, background: '#fff' }}>{r.name}<div style={{ fontSize: 11, color: '#9ca3af', fontWeight: 600 }}>{r.totalRooms} rooms{!r.available && ' · off sale'}</div></td>
                {r.days.map(d => { const [bg, c] = cell(d.roomsLeft, r.totalRooms); return (
                  <td key={d.date} title={`${day(d.date)}: ${d.roomsLeft} left · ${money(d.price)}${d.rateLabel ? ` (${d.rateLabel})` : ''}`} style={{ background: bg, color: c, textAlign: 'center', borderRadius: 8, padding: '6px 2px' }}>
                    <div style={{ fontWeight: 900, fontSize: 14 }}>{d.roomsLeft}</div>
                    <div style={{ fontSize: 9, opacity: 0.8 }}>{Math.round(d.price)}{d.rateLabel ? '*' : ''}</div>
                  </td>); })}
              </tr>))}</tbody>
          </table>}
      </div>
      <div style={{ fontSize: 11, color: '#9ca3af' }}>* special rate applies. Manage prices and closures from Rooms & rates → Rates.</div>
    </div>
  );
}

/* ───────── Reviews ───────── */
export function ReviewsSection({ authFetch, toast, hotel }) {
  const api = makeApi(authFetch);
  const [list, setList] = useState(null);
  const [replying, setReplying] = useState(null);
  const [text, setText] = useState('');

  const load = useCallback(async () => { try { setList(await api('/hotel-portal/reviews')); } catch (e) { toast(e.message); setList([]); } }, []); // eslint-disable-line
  useEffect(() => { load(); }, [load]);

  async function send(id) {
    try { await api(`/hotel-portal/reviews/${id}/reply`, { method: 'POST', body: { reply: text } }); toast('Reply posted'); setReplying(null); setText(''); load(); } catch (e) { toast(e.message); }
  }
  const stars = n => [1, 2, 3, 4, 5].map(i => <Star key={i} size={13} fill={i <= n ? '#f59e0b' : 'none'} color={i <= n ? '#f59e0b' : '#d1d5db'} />);

  if (!list) return <Spinner size={22} />;
  const dist = [5, 4, 3, 2, 1].map(s => [s, list.filter(r => r.rating === s).length]);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ ...card, display: 'flex', gap: 28, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 40, fontWeight: 900 }}>{Number(hotel?.rating || 0).toFixed(1)}</div>
          <div style={{ display: 'flex', gap: 2, justifyContent: 'center' }}>{stars(Math.round(hotel?.rating || 0))}</div>
          <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 4 }}>{hotel?.reviewCount || 0} review{hotel?.reviewCount === 1 ? '' : 's'}</div>
        </div>
        <div style={{ flex: 1, minWidth: 200 }}>{dist.map(([s, n]) => (
          <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, marginBottom: 3 }}>
            <span style={{ width: 10 }}>{s}</span><div style={{ flex: 1, height: 8, background: '#f3f4f6', borderRadius: 6 }}><div style={{ width: `${list.length ? (n / list.length) * 100 : 0}%`, height: '100%', background: '#f59e0b', borderRadius: 6 }} /></div><span style={{ width: 20, color: '#9ca3af' }}>{n}</span>
          </div>))}</div>
      </div>
      {!list.length ? <div style={card}><Empty text="No reviews yet. Guests can review after check-out." /></div> : list.map(r => (
        <div key={r.id} style={card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
            <div><b>{(r.customer?.name || 'Guest').split(' ')[0]}</b> <span style={{ color: '#9ca3af', fontSize: 12 }}>· {r.booking?.code} · {day(r.createdAt)}</span></div>
            <div style={{ display: 'flex', gap: 2 }}>{stars(r.rating)}</div>
          </div>
          {r.comment && <p style={{ fontSize: 14, margin: '8px 0 0', color: '#374151' }}>{r.comment}</p>}
          {r.reply ? <div style={{ marginTop: 10, background: '#f0fdf4', borderRadius: 10, padding: 10, fontSize: 13 }}><b style={{ color: '#16a34a' }}>Your reply</b><div>{r.reply}</div></div> :
            replying === r.id ? <div style={{ marginTop: 10 }}>
              <textarea rows={2} value={text} onChange={e => setText(e.target.value)} style={{ ...inputS, height: 'auto', padding: 10 }} placeholder="Thank the guest or address their feedback" />
              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}><button style={btn()} onClick={() => send(r.id)}>Post reply</button><button style={btn('#6b7280', true)} onClick={() => setReplying(null)}>Cancel</button></div>
            </div> : <button style={{ ...btn('#16a34a', true), marginTop: 10 }} onClick={() => { setReplying(r.id); setText(''); }}><MessageSquare size={12} /> Reply</button>}
        </div>))}
    </div>
  );
}