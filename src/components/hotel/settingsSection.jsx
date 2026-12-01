import { useState, useEffect } from 'react';
import { Save, Crosshair, AlertTriangle } from 'lucide-react';
import { makeApi, card, h3, inputS, btn, Field, Badge, ImagePicker, Spinner } from './ui';

const AMENITIES = ['Free Wi-Fi', 'Air conditioning', 'Parking', 'Restaurant', 'Bar', 'Swimming pool', 'Generator / backup power', 'Water tank', 'CCTV / security', 'Laundry', 'Conference room', 'Airport pickup', 'Breakfast', 'Gym'];

export function Settings({ hotel, authFetch, onUpdate, toast }) {
  const api = makeApi(authFetch);
  const [f, setF] = useState(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (hotel) setF({ ...hotel, latitude: hotel.latitude ?? '', longitude: hotel.longitude ?? '' }); }, [hotel]);
  if (!f) return <Spinner size={22} />;
  const set = (k, v) => setF(p => ({ ...p, [k]: v }));
  const toggle = a => set('amenities', f.amenities.includes(a) ? f.amenities.filter(x => x !== a) : [...f.amenities, a]);
  const gps = () => navigator.geolocation?.getCurrentPosition(p => { set('latitude', String(p.coords.latitude)); set('longitude', String(p.coords.longitude)); }, () => toast('Could not get location'));

  async function save() {
    setSaving(true);
    try {
      const body = {
        name: f.name, description: f.description, address: f.address, area: f.area, phone: f.phone, whatsapp: f.whatsapp, email: f.email,
        images: f.images, amenities: f.amenities, policies: f.policies, instantBooking: f.instantBooking,
        checkInTime: f.checkInTime, checkOutTime: f.checkOutTime, freeCancellationHours: Number(f.freeCancellationHours),
        serviceChargePercent: Number(f.serviceChargePercent), taxPercent: Number(f.taxPercent),
        latitude: f.latitude === '' ? null : Number(f.latitude), longitude: f.longitude === '' ? null : Number(f.longitude),
      };
      onUpdate(await api('/hotel-portal/me', { method: 'PATCH', body }));
      toast('Hotel profile saved ✓');
    } catch (e) { toast(e.message); }
    setSaving(false);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {f.status !== 'ACTIVE' && (
        <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 12, padding: '14px 18px', fontSize: 14, color: '#92400e', display: 'flex', gap: 10 }}>
          <AlertTriangle size={18} style={{ flexShrink: 0 }} /> {f.status === 'DRAFT' ? 'Your hotel is awaiting FirstChoice approval. Finish your profile, photos and room types so it can go live.' : 'Your hotel is currently hidden from guests.'}
        </div>)}
      <div className="hd-two">
        <div style={card}>
          <h3 style={h3}>Hotel details <Badge status={f.status} /></h3>
          <Field label="Photos (first is the cover)"><ImagePicker value={f.images} onChange={v => set('images', v)} toast={toast} max={10} /></Field>
          <Field label="Hotel name"><input style={inputS} value={f.name} onChange={e => set('name', e.target.value)} /></Field>
          <Field label="Description"><textarea rows={4} style={{ ...inputS, height: 'auto', padding: 10 }} value={f.description || ''} onChange={e => set('description', e.target.value)} /></Field>
          <div style={{ display: 'flex', gap: 8 }}>
            <Field label="Phone" flex={1}><input style={inputS} value={f.phone} onChange={e => set('phone', e.target.value)} /></Field>
            <Field label="WhatsApp" flex={1}><input style={inputS} value={f.whatsapp || ''} onChange={e => set('whatsapp', e.target.value)} /></Field>
          </div>
          <Field label="Email"><input style={inputS} value={f.email || ''} onChange={e => set('email', e.target.value)} /></Field>
          <div style={{ display: 'flex', gap: 8 }}>
            <Field label="Address" flex={2}><input style={inputS} value={f.address} onChange={e => set('address', e.target.value)} /></Field>
            <Field label="Area / town" flex={1}><input style={inputS} value={f.area || ''} onChange={e => set('area', e.target.value)} /></Field>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <Field label="Latitude" flex={1}><input style={inputS} value={f.latitude} onChange={e => set('latitude', e.target.value)} /></Field>
            <Field label="Longitude" flex={1}><input style={inputS} value={f.longitude} onChange={e => set('longitude', e.target.value)} /></Field>
          </div>
          <button style={btn('#16a34a', true)} onClick={gps}><Crosshair size={12} /> Use my current location</button>
          <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 6 }}>Open this page while standing at the hotel for accurate directions.</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={card}>
            <h3 style={h3}>Booking rules</h3>
            <div style={{ display: 'flex', gap: 8 }}>
              <Field label="Check-in from" flex={1}><input type="time" style={inputS} value={f.checkInTime} onChange={e => set('checkInTime', e.target.value)} /></Field>
              <Field label="Check-out by" flex={1}><input type="time" style={inputS} value={f.checkOutTime} onChange={e => set('checkOutTime', e.target.value)} /></Field>
            </div>
            <Field label="Free cancellation up to (hours before arrival)"><input type="number" min={0} style={inputS} value={f.freeCancellationHours} onChange={e => set('freeCancellationHours', e.target.value)} /></Field>
            <div style={{ display: 'flex', gap: 8 }}>
              <Field label="Service charge %" flex={1}><input type="number" min={0} max={100} style={inputS} value={f.serviceChargePercent} onChange={e => set('serviceChargePercent', e.target.value)} /></Field>
              <Field label="Tax %" flex={1}><input type="number" min={0} max={100} style={inputS} value={f.taxPercent} onChange={e => set('taxPercent', e.target.value)} /></Field>
            </div>
            <label style={{ display: 'flex', gap: 8, fontSize: 13, margin: '4px 0 12px', alignItems: 'flex-start' }}>
              <input type="checkbox" checked={f.instantBooking} onChange={e => set('instantBooking', e.target.checked)} style={{ marginTop: 3 }} />
              <span><b>Instant booking</b><br /><span style={{ color: '#9ca3af' }}>Confirm app bookings automatically. Otherwise you approve each one (unanswered requests expire after 6 hours).</span></span>
            </label>
            <Field label="House rules & policies"><textarea rows={3} style={{ ...inputS, height: 'auto', padding: 10 }} value={f.policies || ''} onChange={e => set('policies', e.target.value)} placeholder="ID required at check-in, no smoking, pets…" /></Field>
          </div>
          <div style={card}>
            <h3 style={h3}>Hotel amenities</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{AMENITIES.map(a => <button key={a} type="button" onClick={() => toggle(a)} style={{ ...btn('#16a34a', !f.amenities.includes(a)), padding: '4px 10px', fontSize: 12 }}>{a}</button>)}</div>
          </div>
        </div>
      </div>
      <div><button disabled={saving} style={{ ...btn(), padding: '12px 28px', fontSize: 14 }} onClick={save}>{saving ? <Spinner size={14} /> : <Save size={14} />} {saving ? 'Saving…' : 'Save changes'}</button></div>
    </div>
  );
}