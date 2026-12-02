// src/components/rider/JobDetail.jsx
// One screen for both marketplace orders and package/errand deliveries.
// Web-native version: directions live inside the Route card, contacts always render
// (customer / recipient / sender), and field names are read defensively so it works
// whether the job was mapped with Flutter-style (pickupLatitude) or web-style (pickupLat) keys.
import { useEffect, useState } from 'react';
import {
  ArrowLeft, Navigation, Phone, MessageCircle, Repeat, X, Banknote, Smartphone, MapPin, Circle,
  ShoppingBag, Package, CheckCircle2, User, Hourglass, Copy, Check, Route as RouteIcon, ExternalLink,
} from 'lucide-react';
import { FLOWS, PRE_PICKUP } from '../../lib/riderApi';
import { Card, Btn, StatusBadge, ProgressTracker, money, shortId, fmtDateTime, waLink, card } from './ui';
import { HandoffModal } from './Handoffs';

// ── helpers ────────────────────────────────────────────────
const first = (...vals) => vals.find((v) => v !== undefined && v !== null && String(v).trim() !== '');
const num = (v) => (v === undefined || v === null || v === '' || Number.isNaN(Number(v)) ? null : Number(v));

function normalize(job) {
  const pickupLat = num(first(job.pickupLat, job.pickupLatitude));
  const pickupLng = num(first(job.pickupLng, job.pickupLongitude));
  const destLat = num(first(job.destLat, job.destinationLat, job.destinationLatitude, job.deliveryLat, job.deliveryLatitude));
  const destLng = num(first(job.destLng, job.destinationLng, job.destinationLongitude, job.deliveryLng, job.deliveryLongitude));
  return {
    pickupLat, pickupLng, destLat, destLng,
    pickupAddress: first(job.pickupAddress, job.vendorAddress),
    destinationAddress: first(job.destinationAddress, job.deliveryAddress),
    pickupName: first(job.pickupName, job.vendorName, job.storeName),
    pickupPhone: first(job.pickupPhone, job.vendorPhone, job.senderPhone),
    customerName: first(job.customerName),
    customerPhone: first(job.customerPhone),
    recipientName: first(job.recipientName),
    recipientPhone: first(job.recipientPhone),
    note: first(job.note, job.orderNote, job.itemDescription),
    imageUrl: first(job.imageUrl),
    errandItems: job.errandItems || [],
    itemsTotal: first(job.itemsTotal, job.itemsEstimatedTotal) ?? 0,
  };
}

function mapsUrl({ lat, lng, addr, originLat, originLng }) {
  const dest = lat != null && lng != null ? `${lat},${lng}` : addr ? encodeURIComponent(addr) : '';
  if (!dest) return null;
  const origin = originLat != null && originLng != null ? `&origin=${originLat},${originLng}` : '';
  return `https://www.google.com/maps/dir/?api=1${origin}&destination=${dest}&travelmode=driving`;
}

function CopyBtn({ text, theme }) {
  const [done, setDone] = useState(false);
  if (!text) return null;
  return (
    <button
      type="button"
      title="Copy"
      onClick={async () => {
        try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1500); } catch { /* clipboard blocked */ }
      }}
      style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 4, color: done ? theme.green : '#9ca3af', display: 'flex' }}
    >
      {done ? <Check size={14} /> : <Copy size={14} />}
    </button>
  );
}

function Contact({ title, name, phone, theme, fallbackName = 'Customer' }) {
  if (!name && !phone) return null;
  const wa = waLink(phone);
  const sq = { width: 40, height: 40, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', background: `${theme.green}15`, border: `1px solid ${theme.green}40`, color: theme.green, textDecoration: 'none' };
  const display = name || fallbackName;
  return (
    <Card title={title} icon={<User size={14} color={theme.green} />}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ width: 38, height: 38, borderRadius: '50%', background: `${theme.green}15`, color: theme.green, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          {display[0].toUpperCase()}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 700 }}>{display}</div>
          {phone && (
            <div style={{ fontSize: 12, color: '#6b7280', display: 'flex', alignItems: 'center', gap: 2 }}>
              <span style={{ userSelect: 'text' }}>{phone}</span>
              <CopyBtn text={phone} theme={theme} />
            </div>
          )}
        </div>
        {phone && <a href={`tel:${phone}`} style={sq} title="Call"><Phone size={18} /></a>}
        {wa && <a href={wa} target="_blank" rel="noreferrer" style={{ ...sq, color: '#16a34a', background: '#16a34a15', borderColor: '#16a34a40' }} title="WhatsApp"><MessageCircle size={18} /></a>}
      </div>
    </Card>
  );
}

function Stop({ icon, color, label, name, address, coords, onNavigate, theme }) {
  return (
    <div style={{ display: 'flex', gap: 12 }}>
      <div style={{ marginTop: 2 }}>{icon}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 9.5, fontWeight: 800, color, letterSpacing: 1 }}>{label}</div>
        {name && <div style={{ fontSize: 13, fontWeight: 800 }}>{name}</div>}
        <div style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.4, userSelect: 'text' }}>{address || '—'}</div>
        {coords && <div style={{ fontSize: 10, color: '#9ca3af', fontFamily: 'monospace', marginTop: 3 }}>{coords}</div>}
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-start' }}>
        <CopyBtn text={address} theme={theme} />
        {onNavigate && (
          <a href={onNavigate} target="_blank" rel="noreferrer" title="Open in Maps" style={{ padding: 4, color: '#9ca3af', display: 'flex' }}>
            <ExternalLink size={14} />
          </a>
        )}
      </div>
    </div>
  );
}

// ── screen ─────────────────────────────────────────────────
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

  const n = normalize(job);
  const isOrder = job.kind === 'order';
  const heading = PRE_PICKUP.includes(status);

  // directions: current leg (primary) + full pickup → drop-off route (secondary)
  const legUrl = heading
    ? mapsUrl({ lat: n.pickupLat, lng: n.pickupLng, addr: n.pickupAddress })
    : mapsUrl({ lat: n.destLat, lng: n.destLng, addr: n.destinationAddress });
  const legLabel = heading ? 'Navigate to pickup' : 'Navigate to drop-off';
  const fullUrl = mapsUrl({
    lat: n.destLat, lng: n.destLng, addr: n.destinationAddress,
    originLat: n.pickupLat, originLng: n.pickupLng,
  });
  const pickupNav = mapsUrl({ lat: n.pickupLat, lng: n.pickupLng, addr: n.pickupAddress });
  const destNav = mapsUrl({ lat: n.destLat, lng: n.destLng, addr: n.destinationAddress });
  const fmtCoords = (a, b) => (a != null && b != null ? `${a.toFixed(4)}, ${b.toFixed(4)}` : null);

  // contacts (same rules as the app)
  const friend = !!n.recipientName && (n.recipientName !== n.customerName || n.recipientPhone !== n.customerPhone);
  const primaryName = n.customerName || n.recipientName;
  const primaryPhone = n.customerPhone || n.recipientPhone;
  const primaryTitle = isOrder ? 'Customer' : friend ? 'Customer' : 'Recipient';

  const PayIcon = job.payment === 'MOMO' ? Smartphone : Banknote;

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

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', paddingBottom: !isComplete && step ? 24 : 0 }}>
      {/* header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
        <button onClick={onBack} style={{ width: 38, height: 38, borderRadius: 10, border: '1px solid #e5e7eb', background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ArrowLeft size={18} /></button>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 17, fontWeight: 900 }}>{isOrder ? 'Marketplace Order' : job.isErrand ? 'Errand Request' : 'Delivery Request'}</div>
          <div style={{ fontSize: 11, color: '#9ca3af' }}><span style={{ fontFamily: 'monospace' }}>#{shortId(job.id)}</span> · {fmtDateTime(job.createdAt)}</div>
          {job.riderName && <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>Rider: {job.riderName}</div>}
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

        {/* route + directions */}
        <Card title="Route" icon={<RouteIcon size={14} color={theme.green} />}>
          <div style={{ display: 'grid', gap: 14 }}>
            <Stop
              theme={theme}
              icon={<Circle size={16} color={theme.green} />}
              color={theme.green}
              label={isOrder ? 'PICKUP FROM VENDOR' : 'PICKUP'}
              name={n.pickupName}
              address={n.pickupAddress}
              coords={fmtCoords(n.pickupLat, n.pickupLng)}
              onNavigate={pickupNav}
            />
            <Stop
              theme={theme}
              icon={<MapPin size={16} color="#dc2626" />}
              color="#dc2626"
              label={isOrder ? 'DELIVER TO CUSTOMER' : 'DROP OFF'}
              address={n.destinationAddress}
              coords={fmtCoords(n.destLat, n.destLng)}
              onNavigate={destNav}
            />
          </div>

          {!isComplete && (legUrl || fullUrl) && (
            <div style={{ display: 'flex', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
              {legUrl && (
                <a href={legUrl} target="_blank" rel="noreferrer"
                  style={{ flex: '1 1 220px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '12px 16px', borderRadius: 12, background: theme.green, color: '#fff', fontWeight: 700, fontSize: 15, textDecoration: 'none', boxShadow: `0 4px 12px ${theme.green}40` }}>
                  <Navigation size={18} /> {legLabel}
                </a>
              )}
              {fullUrl && n.pickupLat != null && n.destLat != null && (
                <a href={fullUrl} target="_blank" rel="noreferrer"
                  style={{ flex: '1 1 160px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '12px 16px', borderRadius: 12, background: `${theme.green}12`, border: `1px solid ${theme.green}40`, color: theme.green, fontWeight: 700, fontSize: 14, textDecoration: 'none' }}>
                  <RouteIcon size={16} /> Full route
                </a>
              )}
            </div>
          )}
          {!isComplete && !legUrl && (
            <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 12 }}>No location available for directions.</div>
          )}
        </Card>

        {/* items */}
        <Card title={job.isErrand ? `Errand List (${n.errandItems.length})` : isOrder ? 'Order Items' : 'Item Details'} icon={job.isErrand || isOrder ? <ShoppingBag size={14} color={theme.green} /> : <Package size={14} color={theme.green} />}>
          {n.imageUrl && <img src={n.imageUrl} alt="" style={{ width: '100%', maxHeight: 300, objectFit: 'cover', borderRadius: 10, marginBottom: 10 }} />}
          {job.isErrand ? (
            <>
              {n.errandItems.map((it, i) => (
                <div key={i} style={{ display: 'flex', gap: 8, padding: '4px 0', fontSize: 13 }}>
                  <span style={{ color: theme.green }}>•</span><span style={{ flex: 1, userSelect: 'text' }}>{it.text}</span>
                  <span style={{ fontWeight: 700, color: '#6b7280', fontSize: 12 }}>{money(it.estimatedPrice)}</span>
                </div>
              ))}
              <div style={{ borderTop: '1px solid #f3f4f6', marginTop: 8, paddingTop: 8, display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 800 }}>
                <span>Estimated items cost</span><span style={{ color: theme.green }}>{money(n.itemsTotal)}</span>
              </div>
            </>
          ) : <div style={{ fontSize: 14, lineHeight: 1.5, userSelect: 'text', whiteSpace: 'pre-wrap' }}>{n.note || '—'}</div>}
        </Card>

        {/* contacts */}
        {n.pickupPhone && <Contact title={isOrder ? 'Vendor' : 'Sender'} name={n.pickupName} phone={n.pickupPhone} theme={theme} fallbackName={isOrder ? 'Vendor' : 'Sender'} />}
        <Contact title={primaryTitle} name={primaryName} phone={primaryPhone} theme={theme} />
        {friend && <Contact title="Recipient" name={n.recipientName} phone={n.recipientPhone} theme={theme} fallbackName="Recipient" />}
        {!primaryName && !primaryPhone && !n.recipientName && (
          <Card title="Customer" icon={<User size={14} color={theme.green} />}>
            <div style={{ fontSize: 13, color: '#9ca3af' }}>No contact details on this job.</div>
          </Card>
        )}

        <Card title="Payment" icon={<PayIcon size={14} color={theme.green} />}>
          <div style={{ fontSize: 14, fontWeight: 600 }}>{job.payment === 'MOMO' ? 'Mobile Money (MoMo)' : 'Cash on Delivery'}</div>
        </Card>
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