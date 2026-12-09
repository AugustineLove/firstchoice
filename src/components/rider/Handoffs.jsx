// src/components/rider/Handoffs.jsx
import { useEffect, useState } from 'react';
import { Repeat, X, Star, Clock, Users, AlertTriangle, Send } from 'lucide-react';
import { Btn, Card, Empty, Spinner, usePolling, money, minsLeft, card } from './ui';

const REASONS = ['Bike / vehicle problem', 'Emergency', 'Too far for me', 'Running out of time', 'Ataya', 'Masa take am', 'Person for chop', 'This customer dey vex me', 'Other'];

/* ── Modal opened from the job detail screen ── */
export function HandoffModal({ api, job, theme, onClose, onDone, notify }) {
  const riders = usePolling(() => api.handoffRiders(), 0);
  const [target, setTarget] = useState('');            // '' = any online rider
  const [reason, setReason] = useState(REASONS[0]);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const pickedUp = job.status === 'PICKED_UP';

  async function submit() {
    setBusy(true);
    try {
      await api.createHandoff({
        kind: job.kind.toUpperCase(), jobId: job.id, toRiderId: target || undefined,
        reason: note.trim() ? `${reason} — ${note.trim()}` : reason,
      });
      notify('Hand-over request sent. You keep the job until someone accepts.');
      onDone();
    } catch (e) { notify(e.message, 'err'); setBusy(false); }
  }

  const opt = (on) => ({ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 10, cursor: 'pointer', border: `1.5px solid ${on ? theme.green : '#e5e7eb'}`, background: on ? `${theme.green}0d` : '#fff', marginBottom: 8 });

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(15,17,23,.5)', zIndex: 300, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
      <div onClick={(e) => e.stopPropagation()}
        style={{ background: '#fff', width: '100%', maxWidth: 520, maxHeight: '90vh', overflowY: 'auto', borderRadius: '18px 18px 0 0', padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900, display: 'flex', gap: 8, alignItems: 'center' }}><Repeat size={18} color="#7c3aed" /> Hand over this job</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af' }}><X size={18} /></button>
        </div>
        <p style={{ fontSize: 12.5, color: '#6b7280', margin: '0 0 14px' }}>
          You stay responsible for this job until another rider accepts. The request expires in 15 minutes.
        </p>

        {pickedUp && (
          <div style={{ display: 'flex', gap: 8, background: '#fffbeb', border: '1px solid #fde68a', color: '#92400e', borderRadius: 10, padding: 10, fontSize: 12.5, marginBottom: 14 }}>
            <AlertTriangle size={16} style={{ flexShrink: 0 }} />
            <span>You've already picked this up. Hand the item to the next rider in person (call them to meet) after they accept.</span>
          </div>
        )}

        <div style={{ fontSize: 12, fontWeight: 800, color: '#6b7280', marginBottom: 8 }}>WHO SHOULD TAKE IT?</div>
        <div onClick={() => setTarget('')} style={opt(target === '')}>
          <Users size={16} color={theme.green} />
          <div style={{ flex: 1 }}><div style={{ fontSize: 13.5, fontWeight: 700 }}>Any online rider</div><div style={{ fontSize: 11.5, color: '#9ca3af' }}>Broadcast to everyone who's online</div></div>
        </div>
        {riders.loading ? <Spinner pad={14} /> : (riders.data || []).map((r) => (
          <div key={r.id} onClick={() => setTarget(r.id)} style={opt(target === r.id)}>
            <div style={{ width: 30, height: 30, borderRadius: 8, background: `${theme.green}20`, color: theme.green, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{r.name?.[0]?.toUpperCase()}</div>
            <div style={{ flex: 1, fontSize: 13.5, fontWeight: 700 }}>{r.name}</div>
            {r.rating > 0 && <span style={{ fontSize: 12, color: '#f59e0b', display: 'flex', alignItems: 'center', gap: 3 }}><Star size={12} fill="#f59e0b" />{Number(r.rating).toFixed(1)}</span>}
          </div>
        ))}
        {!riders.loading && !(riders.data || []).length && <div style={{ fontSize: 12, color: '#9ca3af', marginBottom: 8 }}>No other riders are online right now — the request will still be visible when they come online.</div>}

        <div style={{ fontSize: 12, fontWeight: 800, color: '#6b7280', margin: '12px 0 8px' }}>WHY?</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
          {REASONS.map((r) => (
            <button key={r} onClick={() => setReason(r)}
              style={{ padding: '7px 12px', borderRadius: 50, fontSize: 12.5, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', border: `1px solid ${reason === r ? '#7c3aed' : '#e5e7eb'}`, background: reason === r ? '#f5f3ff' : '#fff', color: reason === r ? '#7c3aed' : '#6b7280' }}>{r}</button>
          ))}
        </div>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={150} rows={2} placeholder="Add a note for the next rider (optional)"
          style={{ width: '100%', boxSizing: 'border-box', borderRadius: 10, border: '1px solid #e5e7eb', padding: 10, fontFamily: 'inherit', fontSize: 13, resize: 'none' }} />

        <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
          <Btn ghost color="#6b7280" onClick={onClose} style={{ flex: 1 }}>Keep the job</Btn>
          <Btn color="#7c3aed" loading={busy} icon={<Send size={14} />} onClick={submit} style={{ flex: 2 }}>Send hand-over request</Btn>
        </div>
      </div>
    </div>
  );
}

/* ── Hand-overs page ── */
export function RiderHandoffs({ api, theme, handoffs, loading, reload, onAccepted, notify }) {
  const [busyId, setBusyId] = useState(null);
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 30000); return () => clearInterval(t); }, []);

  const incoming = handoffs?.incoming || [];
  const mine = handoffs?.mine || [];

  async function accept(h) {
    setBusyId(h.id);
    try { await api.acceptHandoff(h.id); notify('✅ Job is yours — head to pickup'); await reload(); onAccepted(); }
    catch (e) { notify(e.message, 'err'); reload(); }
    setBusyId(null);
  }
  async function cancel(h) {
    setBusyId(h.id);
    try { await api.cancelHandoff(h.id); notify('Hand-over cancelled — the job is yours again'); await reload(); }
    catch (e) { notify(e.message, 'err'); }
    setBusyId(null);
  }

  const JobBlock = ({ j }) => (
    <div style={{ background: '#f9fafb', borderRadius: 9, padding: '10px 12px', margin: '10px 0', fontSize: 12.5 }}>
      <div style={{ fontWeight: 800, color: '#0f1117', marginBottom: 4 }}>{j.title}</div>
      <div style={{ color: '#6b7280' }}>📍 {j.pickupAddress || '—'}</div>
      <div style={{ color: '#6b7280' }}>🏁 {j.destinationAddress || '—'}</div>
      <div style={{ marginTop: 6, fontWeight: 800, color: theme.green }}>{money(j.fee)} <span style={{ fontWeight: 600, color: '#9ca3af' }}>· {j.paymentMethod === 'MOMO' ? 'MoMo' : 'Cash'} · {String(j.status).replace(/_/g, ' ')}</span></div>
    </div>
  );
  const Expiry = ({ h }) => <span style={{ fontSize: 11.5, color: '#9ca3af', display: 'flex', alignItems: 'center', gap: 4 }}><Clock size={12} /> {minsLeft(h.expiresAt)} min left</span>;

  return (
    <div style={{ maxWidth: 760 }}>
      <h2 style={{ fontSize: 22, fontWeight: 900, margin: '0 0 4px' }}>Hand-overs</h2>
      <p style={{ color: '#6b7280', fontSize: 13, margin: '0 0 18px' }}>Take over jobs other riders can't finish, and track the ones you've offered.</p>

      {loading && !handoffs ? <Spinner /> : (
        <>
          <div style={{ fontSize: 12, fontWeight: 800, color: '#6b7280', marginBottom: 8 }}>AVAILABLE TO TAKE OVER ({incoming.length})</div>
          {!incoming.length ? <Card style={{ marginBottom: 20 }}><Empty icon={<Repeat size={30} />} title="Nothing handed over right now" sub="When a rider offers a job it shows up here instantly" /></Card> : (
            <div style={{ display: 'grid', gap: 12, marginBottom: 20 }}>
              {incoming.map((h) => (
                <div key={h.id} style={{ ...card, border: '1px solid #ddd6fe' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                    <div style={{ fontSize: 13, fontWeight: 800 }}>From {h.fromRider?.name || 'a rider'}
                      {h.direct && <span style={{ marginLeft: 8, fontSize: 10.5, fontWeight: 800, padding: '2px 8px', borderRadius: 50, background: '#ede9fe', color: '#5b21b6' }}>SENT TO YOU</span>}
                    </div>
                    <Expiry h={h} />
                  </div>
                  {h.reason && <div style={{ fontSize: 12, color: '#7c3aed', marginTop: 4 }}>“{h.reason}”</div>}
                  <JobBlock j={h.job} />
                  {h.job.status === 'PICKED_UP' && <div style={{ fontSize: 12, color: '#92400e', marginBottom: 8 }}>⚠️ Already picked up — you'll need to meet {h.fromRider?.name || 'the rider'} to collect the item.</div>}
                  <Btn color={theme.green} loading={busyId === h.id} onClick={() => accept(h)} style={{ width: '100%' }}>Take over this job</Btn>
                </div>
              ))}
            </div>
          )}

          <div style={{ fontSize: 12, fontWeight: 800, color: '#6b7280', marginBottom: 8 }}>YOUR OPEN REQUESTS ({mine.length})</div>
          {!mine.length ? <div style={{ fontSize: 13, color: '#9ca3af' }}>You haven't offered any jobs. Open an active job and tap “Hand over”.</div> : (
            <div style={{ display: 'grid', gap: 12 }}>
              {mine.map((h) => (
                <div key={h.id} style={card}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ fontSize: 13, fontWeight: 800 }}>{h.direct ? 'Sent to one rider' : 'Open to all online riders'}</div>
                    <Expiry h={h} />
                  </div>
                  <JobBlock j={h.job} />
                  <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 10 }}>Waiting for someone to accept. You still own this job until then.</div>
                  <Btn ghost small color="#dc2626" loading={busyId === h.id} onClick={() => cancel(h)}>Cancel request</Btn>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}