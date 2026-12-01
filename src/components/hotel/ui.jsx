import { useRef, useState } from 'react';
import { X, Loader2, ImagePlus } from 'lucide-react';

/* ───────── formatting ───────── */
export const money = n => `GHS ${Number(n || 0).toFixed(2)}`;
export const day = d => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
export const isoDay = d => new Date(d).toISOString().slice(0, 10);
export const today = () => new Date().toISOString().slice(0, 10);
export const addDays = (s, n) => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const arr = v => (Array.isArray(v) ? v : []);
export const csv = s => String(s || '').split(',').map(x => x.trim()).filter(Boolean);

/* ───────── styles ───────── */
export const card = { background: '#fff', borderRadius: 14, border: '1px solid #f0f0f0', padding: 20 };
export const h3 = { fontSize: 14, fontWeight: 800, color: '#0f1117', margin: '0 0 14px' };
export const inputS = { width: '100%', height: 40, padding: '0 12px', border: '1.5px solid #e5e7eb', borderRadius: 10, fontSize: 14, outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box', background: '#fff' };
export const btn = (c = '#16a34a', ghost) => ({ padding: '8px 16px', borderRadius: 8, border: `1px solid ${c}`, background: ghost ? '#fff' : c, color: ghost ? c : '#fff', fontWeight: 700, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit', display: 'inline-flex', alignItems: 'center', gap: 6 });

export const COLORS = {
  PENDING: ['#92400e', '#fef3c7'], CONFIRMED: ['#1e40af', '#dbeafe'], CHECKED_IN: ['#065f46', '#d1fae5'],
  COMPLETED: ['#374151', '#f3f4f6'], CANCELLED: ['#991b1b', '#fee2e2'], REJECTED: ['#991b1b', '#fee2e2'],
  NO_SHOW: ['#9a3412', '#ffedd5'], ACTIVE: ['#065f46', '#d1fae5'], DRAFT: ['#92400e', '#fef3c7'], INACTIVE: ['#374151', '#f3f4f6'],
  CLEAN: ['#065f46', '#d1fae5'], DIRTY: ['#92400e', '#fef3c7'], OCCUPIED: ['#1e40af', '#dbeafe'], MAINTENANCE: ['#991b1b', '#fee2e2'],
  PAID: ['#065f46', '#d1fae5'],
};

export function Badge({ status }) {
  const [c, bg] = COLORS[status] || ['#374151', '#f3f4f6'];
  return <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 50, background: bg, color: c, whiteSpace: 'nowrap' }}>{status?.replace(/_/g, ' ')}</span>;
}

export function Stat({ icon, label, value, sub, color }) {
  return (
    <div style={card}>
      <div style={{ width: 38, height: 38, borderRadius: 10, background: color + '18', color, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>{icon}</div>
      <div style={{ fontSize: 24, fontWeight: 900, color: '#0f1117', letterSpacing: '-1px' }}>{value ?? '—'}</div>
      <div style={{ fontSize: 13, color: '#6b7280', fontWeight: 600, marginTop: 2 }}>{label}</div>
      {sub && <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>{sub}</div>}
    </div>
  );
}

export function Bars({ data, color = '#16a34a', fmtVal = v => v, height = 130 }) {
  const max = Math.max(1, ...data.map(d => d.value));
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: height + 40 }}>
      {data.map(d => (
        <div key={d.label} title={`${d.label}: ${fmtVal(d.value)}`} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, minWidth: 0 }}>
          <div style={{ fontSize: 10, color: '#6b7280', fontWeight: 700 }}>{d.value ? fmtVal(d.value) : ''}</div>
          <div style={{ width: '100%', maxWidth: 34, height: `${(d.value / max) * height}px`, minHeight: 3, background: d.value ? color : '#e5e7eb', borderRadius: 6 }} />
          <div style={{ fontSize: 10, color: '#9ca3af', whiteSpace: 'nowrap' }}>{d.label}</div>
        </div>
      ))}
    </div>
  );
}

export const Empty = ({ text }) => <div style={{ color: '#9ca3af', fontSize: 13, padding: '18px 0', textAlign: 'center' }}>{text}</div>;

export const Field = ({ label, children, flex }) => (
  <div style={{ marginBottom: 12, flex }}>
    <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#374151', marginBottom: 5 }}>{label}</label>
    {children}
  </div>
);

export function Modal({ title, onClose, children, width = 560 }) {
  return (
    <>
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.4)', zIndex: 400 }} />
      <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: `min(${width}px, 94vw)`, maxHeight: '90vh', overflowY: 'auto', background: '#fff', borderRadius: 16, padding: 22, zIndex: 401 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ fontSize: 17, fontWeight: 900 }}>{title}</div>
          <button onClick={onClose} style={{ border: 'none', background: '#f3f4f6', borderRadius: 8, padding: 6, cursor: 'pointer' }}><X size={16} /></button>
        </div>
        {children}
      </div>
    </>
  );
}

export function Spinner({ size = 16 }) { return <Loader2 size={size} style={{ animation: 'spin 1s linear infinite' }} />; }

/* ───────── API helper: unwraps { success, data } and throws on failure ───────── */
export const makeApi = authFetch => async (path, opts = {}) => {
  const { body, ...rest } = opts;
  const r = await authFetch(path, { ...rest, ...(body !== undefined && { body: JSON.stringify(body) }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.success === false) throw new Error(j.message || 'Request failed');
  return j.data;
};

/* ───────── Cloudinary unsigned upload (same preset as the vendor app) ───────── */
export async function uploadImage(file) {
  const cloud = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME; // set this in .env
  const fd = new FormData();
  fd.append('file', file);
  fd.append('upload_preset', 'firstchoice_unsigned');
  fd.append('folder', 'firstchoice/hotels');
  const r = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: 'POST', body: fd });
  const j = await r.json();
  if (!j.secure_url) throw new Error(j.error?.message || 'Upload failed');
  return j.secure_url;
}

/** Image gallery editor: thumbnails + upload + remove. value = string[] */
export function ImagePicker({ value, onChange, toast, max = 8 }) {
  const ref = useRef();
  const [busy, setBusy] = useState(false);
  const imgs = arr(value);
  async function onFiles(e) {
    const files = [...e.target.files].slice(0, max - imgs.length);
    if (!files.length) return;
    setBusy(true);
    try {
      const urls = [];
      for (const f of files) urls.push(await uploadImage(f));
      onChange([...imgs, ...urls]);
    } catch (err) { toast?.(err.message); }
    setBusy(false);
    e.target.value = '';
  }
  return (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      {imgs.map((u, i) => (
        <div key={u} style={{ position: 'relative', width: 72, height: 72, borderRadius: 10, overflow: 'hidden', border: '1.5px solid #e5e7eb' }}>
          <img src={u} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          {i === 0 && <span style={{ position: 'absolute', left: 3, bottom: 3, background: '#16a34a', color: '#fff', fontSize: 9, fontWeight: 800, padding: '1px 5px', borderRadius: 4 }}>COVER</span>}
          <button type="button" onClick={() => onChange(imgs.filter(x => x !== u))} style={{ position: 'absolute', top: 2, right: 2, background: 'rgba(0,0,0,.6)', color: '#fff', border: 'none', borderRadius: 50, width: 18, height: 18, cursor: 'pointer', fontSize: 11, lineHeight: 1 }}>×</button>
        </div>
      ))}
      {imgs.length < max && (
        <button type="button" onClick={() => ref.current.click()} disabled={busy} style={{ width: 72, height: 72, borderRadius: 10, border: '1.5px dashed #d1d5db', background: '#f9fafb', color: '#9ca3af', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {busy ? <Spinner size={18} /> : <ImagePlus size={20} />}
        </button>
      )}
      <input ref={ref} type="file" accept="image/*" multiple hidden onChange={onFiles} />
    </div>
  );
}