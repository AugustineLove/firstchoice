// src/components/rider/JobDetail.jsx
// One screen for both marketplace orders and package/errand deliveries
// (replaces the Flutter OrderDetailScreen + DeliveryDetailScreen).
import { useEffect, useState } from 'react';
import { ArrowLeft, Navigation, Phone, MessageCircle, Repeat, X, Banknote, Smartphone, MapPin, Circle, ShoppingBag, Package, CheckCircle2, User, Hourglass } from 'lucide-react';
import { FLOWS, PRE_PICKUP } from '../../lib/riderApi';
import { Card, Btn, StatusBadge, ProgressTracker, money, shortId, fmtDateTime, waLink, card } from './ui';
import { HandoffModal } from './Handoffs';

function Contact({ title, name, phone, theme }) {
  if (!name && !phone) return null;
  const wa = waLink(phone);
  const sq = { width: 38, height: 38, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', background: `${theme.green}15`, border: `1px solid ${theme.green}40`, color: theme.green };
  return (
    <Card title={title} icon={<User size={14} color={theme.green} />}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ width: 38, height: 38, borderRadius: '50%', background: `${theme.green}15`, color: theme.green, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{(name || '?')[0].toUpperCase()}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 700 }}>{name || 'Customer'}</div>
          {phone && <div style={{ fontSize: 12, color: '#6b7280' }}>{phone}</div>}
        </div>
        {phone && <a href={`tel:${phone}`} style={sq} title="Call"><Phone size={17} /></a>}
        {wa && <a href={wa} target="_blank" rel="noreferrer" style={{ ...sq, color: '#16a34a' }} title="WhatsApp"><MessageCircle size={17} /></a>}
      </div>
    </Card>
  );
}

export function JobDetail({ api, theme, job: initial, liveJobs, handoffs, onBack, onChanged, notify }) {
  const [job, setJob] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [showHandoff, setShowHandoff] = useState(false);

  // keep in sync with the dashboard's polling
  useEffect(() => {
    const m = (liveJobs || []).find((j) => j.id === job.id && j.kind === job.kind);
    if (m) setJob((p) => ({ ...p, ...m }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveJobs]);

  const flow = FLOWS[job.kind];
  const { status } = job;
  const isComplete = status === 'DELIVERED' || status === 'CANCELLED';
  const step = flow.next[status];
  const canLeave = flow.cancellable.includes(status);
  const myHandoff = (handoffs?.mine || []).find((h) => h.kind === job.kind.toUpperCase() && h.jobId === job.id);
  const mine = status !== 'PENDING';
  const accent = step?.color || theme.green;

  const heading = PRE_PICKUP.includes(status);
  const target = heading
    ? { lat: job.pickupLat, lng: job.pickupLng, addr: job.pickupAddress, label: 'Navigate to pickup' }
    : { lat: job.destLat, lng: job.destLng, addr: job.destinationAddress, label: 'Navigate to drop-off' };
  const dest = target.lat != null && target.lng != null ? `${target.lat},${target.lng}` : encodeURIComponent(target.addr || '');
  const dirUrl = dest ? `https://www.google.com/maps/dir/?api=1&destination=${dest}&travelmode=driving` : null;

  async function advance() {
    if (!step) return;
    setBusy(true);
    try {
      if (step.accept) await api.acceptJob(job); else await api.setStatus(job, step.to);
      setJob((j) => ({ ...j, status: step.to }));
      onChanged();
      if (step.accept) notify('✓ Accepted! Head to pickup.');
      if (step.to === 'DELIVERED') { notify(`🎉 Delivered! ${money(job.fee)} earned`); setTimeout(onBack, 2000); }
    } catch (e) { notify(e.message, 'err'); }
    setBusy(false);
  }

  async function cancelJob() {
    if (!window.confirm('Cancel this job? This cannot be undone and the customer will be notified.\n\nTip: if you just cannot finish it, use "Hand over" instead.')) return;
    setBusy(true);
    try { await api.setStatus(job, 'CANCELLED'); onChanged(); onBack(); }
    catch (e) { notify(e.message, 'err'); setBusy(false); }
  }

  async function cancelHandoff() {
    try { await api.cancelHandoff(myHandoff.id); notify('Hand-over cancelled'); onChanged(); }
    catch (e) { notify(e.message, 'err'); }
  }

  const isOrder = job.kind === 'order';
  const friend = job.recipientName && (job.recipientName !== job.customerName || job.recipientPhone !== job.customerPhone);
  const PayIcon = job.payment === 'MOMO' ? Smartphone : Banknote;

  return (
    <div style={{ maxWidth: 720, margin: '0 auto' }}>
      {/* header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
        <button onClick={onBack} style={{ width: 38, height: 38, borderRadius: 10, border: '1px solid #e5e7eb', background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ArrowLeft size={18} /></button>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 17, fontWeight: 900 }}>{isOrder ? 'Marketplace Order' : job.isErrand ? 'Errand Request' : 'Delivery Request'}</div>
          <div style={{ fontSize: 11, color: '#6b7280', display: 'flex', alignItems: 'center', gap: 4, marginTop: 2, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>
            {job.riderName}
            </div>
          <div style={{ fontSize: 11, color: '#9ca3af' }}><span style={{ fontFamily: 'monospace' }}>#{shortId(job.id)}</span> · {fmtDateTime(job.createdAt)}</div>
        </div>
        <StatusBadge status={status} />
      </div>

      <div style={{ display: 'grid', gap: 12 }}>
        {status === 'CANCELLED' && <div style={{ ...card, background: '#fef2f2', borderColor: '#fecaca', color: '#dc2626', fontWeight: 700, textAlign: 'center' }}>This job was cancelled</div>}
        {status === 'DELIVERED' && (
          <div style={{ ...card, background: `${theme.green}10`, borderColor: `${theme.green}40`, textAlign: 'center', color: theme.green }}>
            <CheckCircle2 size={32} /><div style={{ fontSize: 16, fontWeight: 900, marginTop: 6 }}>Delivered! 🎉</div>
            <div style={{ fontSize: 13, color: '#6b7280' }}>{money(job.fee)} has been added to your earnings</div>
          </div>
        )}

        {myHandoff && (
          <div style={{ ...card, background: '#faf5ff', borderColor: '#ddd6fe', display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <Hourglass size={18} color="#7c3aed" />
            <div style={{ flex: 1, minWidth: 180 }}>
              <div style={{ fontSize: 13, fontWeight: 800, color: '#5b21b6' }}>Hand-over requested</div>
              <div style={{ fontSize: 12, color: '#7c3aed' }}>Waiting for another rider. You still own this job until they accept.</div>
            </div>
            <Btn small ghost color="#7c3aed" onClick={cancelHandoff}>Cancel request</Btn>
          </div>
        )}

        {!isComplete && mine && <ProgressTracker steps={flow.steps} labels={flow.labels} current={status} color={theme.green} />}

        {!isComplete && (
          <div style={{ background: `linear-gradient(135deg,${theme.green},${theme.greenMid})`, color: '#fff', borderRadius: 14, padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ flex: 1 }}><div style={{ fontSize: 11, opacity: 0.75, fontWeight: 600 }}>Your Earnings</div><div style={{ fontSize: 24, fontWeight: 900 }}>{money(job.fee)}</div></div>
            <span style={{ background: 'rgba(255,255,255,.2)', borderRadius: 50, padding: '5px 12px', fontSize: 12, fontWeight: 700 }}>{job.payment === 'MOMO' ? 'MoMo' : 'Cash'}</span>
          </div>
        )}

        {/* route */}
        <Card title="Route">
          <div style={{ display: 'flex', gap: 12, marginBottom: 14 }}>
            <Circle size={16} color={theme.green} style={{ marginTop: 2 }} />
            <div><div style={{ fontSize: 9.5, fontWeight: 800, color: theme.green, letterSpacing: 1 }}>{isOrder ? 'PICKUP FROM VENDOR' : 'PICKUP'}</div>
              {job.pickupName && <div style={{ fontSize: 13, fontWeight: 800 }}>{job.pickupName}</div>}
              <div style={{ fontSize: 13, fontWeight: 600 }}>{job.pickupAddress || '—'}</div></div>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <MapPin size={16} color="#dc2626" style={{ marginTop: 2 }} />
            <div><div style={{ fontSize: 9.5, fontWeight: 800, color: '#dc2626', letterSpacing: 1 }}>{isOrder ? 'DELIVER TO CUSTOMER' : 'DROP OFF'}</div>
              <div style={{ fontSize: 13, fontWeight: 600 }}>{job.destinationAddress || '—'}</div></div>
          </div>
        </Card>

        {/* items */}
        <Card title={job.isErrand ? `Errand List (${job.errandItems.length})` : isOrder ? 'Order Items' : 'Item Details'} icon={job.isErrand || isOrder ? <ShoppingBag size={14} color={theme.green} /> : <Package size={14} color={theme.green} />}>
          {job.imageUrl && <img src={job.imageUrl} alt="" style={{ width: '100%', maxHeight: 300, objectFit: 'cover', borderRadius: 10, marginBottom: 10 }} />}
          {job.isErrand ? (
            <>
              {job.errandItems.map((it, i) => (
                <div key={i} style={{ display: 'flex', gap: 8, padding: '4px 0', fontSize: 13 }}>
                  <span style={{ color: theme.green }}>•</span><span style={{ flex: 1 }}>{it.text}</span>
                  <span style={{ fontWeight: 700, color: '#6b7280', fontSize: 12 }}>{money(it.estimatedPrice)}</span>
                </div>
              ))}
              <div style={{ borderTop: '1px solid #f3f4f6', marginTop: 8, paddingTop: 8, display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 800 }}>
                <span>Estimated items cost</span><span style={{ color: theme.green }}>{money(job.itemsTotal)}</span>
              </div>
            </>
          ) : <div style={{ fontSize: 14, lineHeight: 1.5, userSelect: 'text', whiteSpace: 'pre-wrap' }}>{job.note || '—'}</div>}
        </Card>

        {job.customerName || job.customerPhone ? <Contact title={friend ? 'Customer' : 'Recipient'} name={job.customerName} phone={job.customerPhone} theme={theme} /> : null}
        {friend && <Contact title="Recipient" name={job.recipientName} phone={job.recipientPhone} theme={theme} />}

        <Card title="Payment" icon={<PayIcon size={14} color={theme.green} />}>
          <div style={{ fontSize: 14, fontWeight: 600 }}>{job.payment === 'MOMO' ? 'Mobile Money (MoMo)' : 'Cash on Delivery'}</div>
        </Card>

        {!isComplete && dirUrl && (
          <a href={dirUrl} target="_blank" rel="noreferrer"
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '12px 16px', borderRadius: 12, background: theme.green, color: '#fff', fontWeight: 700, fontSize: 15, textDecoration: 'none' }}>
            <Navigation size={18} /> {target.label}
          </a>
        )}
      </div>

      {/* sticky CTA */}
      {!isComplete && step && (
        <div className="rd-cta" style={{ background: '#fff', margin: '16px -26px 0', padding: '14px 26px', boxShadow: '0 -4px 20px rgba(0,0,0,.06)', zIndex: 50 }}>
          <button onClick={advance} disabled={busy}
            style={{ width: '100%', padding: '14px 0', borderRadius: 16, border: 'none', cursor: busy ? 'not-allowed' : 'pointer', fontFamily: 'inherit', color: '#fff', background: busy ? '#d1d5db' : `linear-gradient(135deg,${accent},${accent}d0)`, boxShadow: busy ? 'none' : `0 7px 18px ${accent}60` }}>
            <div style={{ fontSize: 16, fontWeight: 900 }}>{busy ? 'Updating…' : step.label}</div>
            <div style={{ fontSize: 11, opacity: 0.85, marginTop: 3 }}>{step.sub}</div>
          </button>
          {canLeave && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
              {!myHandoff && <Btn ghost small color="#7c3aed" icon={<Repeat size={14} />} onClick={() => setShowHandoff(true)}>Hand over to another rider</Btn>}
              <Btn ghost small color="#dc2626" icon={<X size={14} />} disabled={busy} onClick={cancelJob}>Cancel job</Btn>
            </div>
          )}
        </div>
      )}

      {showHandoff && (
        <HandoffModal api={api} job={job} theme={theme} notify={notify}
          onClose={() => setShowHandoff(false)} onDone={() => { setShowHandoff(false); onChanged(); }} />
      )}
    </div>
  );
}