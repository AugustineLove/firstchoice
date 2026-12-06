// src/lib/riderApi.js
// One place for every endpoint, job shape and status flow the rider dashboard uses.
// Mirrors the Flutter rider app (DeliveryModel + the two detail screens).

export const EP = {
  profile:      '/riders/me/profile',
  availability: '/riders/me/availability',
  location:     '/riders/me/location',
  earnings:     '/riders/me/earnings',
  jobs:         '/riders/me/jobs',
  myOrders:     '/orders?role=rider',
  myDeliveries: '/deliveries?role=rider',
  orderStatus:    (id) => `/orders/${id}/status`,
  deliveryStatus: (id) => `/deliveries/${id}/status`,

  availableOrders:     '/orders',
  availableDeliveries: '/deliveries',
  acceptOrder:    (id) => `/orders/${id}/rider-accept`,
  acceptDelivery: (id) => `/deliveries/${id}/accept`,

  handoffs: '/riders/me/handoffs',
};

// ── Status flows (copied from the Flutter screens) ──────────
export const PRE_PICKUP = ['PENDING', 'ACCEPTED', 'RIDER_ASSIGNED'];

export const FLOWS = {
  order: {
    steps: ['RIDER_ASSIGNED', 'PICKED_UP', 'IN_TRANSIT', 'ARRIVED', 'DELIVERED'],
    labels: { RIDER_ASSIGNED: 'Assigned', PICKED_UP: 'Picked Up', IN_TRANSIT: 'On The Way', ARRIVED: 'Arrived', DELIVERED: 'Delivered' },
    next: {
      PENDING:        { to: 'RIDER_ASSIGNED', label: 'Accept Order',      sub: 'Tap to claim this order',                         color: '#e96c1f', accept: true },
      RIDER_ASSIGNED: { to: 'PICKED_UP',      label: 'Confirm Pickup',    sub: "Tap when you've collected the order",             color: '#3b82f6' },
      PICKED_UP:      { to: 'IN_TRANSIT',     label: 'On your way',       sub: 'Tap when the order is on the way to the customer', color: '#0959a9' },
      IN_TRANSIT:     { to: 'ARRIVED',        label: 'Arrived',           sub: "Tap when you've arrived at the location",         color: '#0a9405' },
      ARRIVED:        { to: 'DELIVERED',      label: 'Mark as Delivered', sub: 'Tap when order is handed to customer',            color: '#16a34a' },
    },
    cancellable: ['RIDER_ASSIGNED', 'PICKED_UP'],
  },
  delivery: {
    steps: ['PENDING', 'ACCEPTED', 'PICKED_UP', 'IN_TRANSIT', 'DELIVERED'],
    labels: { PENDING: 'Requested', ACCEPTED: 'Accepted', PICKED_UP: 'Picked Up', IN_TRANSIT: 'In Transit', DELIVERED: 'Delivered' },
    next: {
      PENDING:    { to: 'ACCEPTED',   label: 'Accept This Delivery', sub: 'Tap to claim this delivery',          color: '#16a34a', accept: true },
      ACCEPTED:   { to: 'PICKED_UP',  label: 'Confirm Pickup',       sub: "Tap when you've picked up the item", color: '#3b82f6' },
      PICKED_UP:  { to: 'IN_TRANSIT', label: 'Start Transit',        sub: "Tap when you're on your way",        color: '#f59e0b' },
      IN_TRANSIT: { to: 'DELIVERED',  label: 'Mark as Delivered',    sub: 'Tap when item is handed over',       color: '#16a34a' },
    },
    cancellable: ['ACCEPTED', 'PICKED_UP'],
  },
};

// ── Normalizers → one job shape for the whole UI ────────────
// Tolerant on purpose: the Flutter DeliveryModel accepts flat AND nested keys,
// so we do too (customerName ?? customer.name, vendorAddress ?? vendor.address…).
const first = (...v) => v.find((x) => x !== undefined && x !== null && String(x).trim() !== '');
const num = (v) => {
  if (v === undefined || v === null || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

export function normOrder(o) {
  const fee = Number(o.deliveryFee) > 0 ? Number(o.deliveryFee) : Number(o.estimatedFee || 0);
  return {
    kind: 'order', id: o.id, status: first(o.orderStatus, o.status),
    title: first(o.orderNote, o.notes, 'Marketplace order'),
    pickupName: first(o.vendorName, o.vendor?.businessName, ''),
    pickupAddress: first(o.vendorAddress, o.vendor?.address, o.pickupAddress, ''),
    destinationAddress: first(o.deliveryAddress, o.destinationAddress, ''),
    fee, payment: o.paymentMethod, createdAt: o.createdAt,
    customerName: first(o.customerName, o.customer?.name),
    customerPhone: first(o.customerPhone, o.customer?.phone),
    recipientName: first(o.recipientName),
    recipientPhone: first(o.recipientPhone),
    riderName: first(o.riderName, o.rider?.user?.name),
    riderPhone: first(o.riderPhone, o.rider?.user?.phone),
    pickupLat: num(first(o.pickupLatitude, o.vendor?.latitude)),
    pickupLng: num(first(o.pickupLongitude, o.vendor?.longitude)),
    destLat: num(first(o.deliveryLatitude, o.destinationLatitude)),
    destLng: num(first(o.deliveryLongitude, o.destinationLongitude)),
    imageUrl: first(o.imageUrl) || null,
    note: first(o.orderNote, o.notes, ''),
    errandItems: [], itemsTotal: 0, amount: Number(o.totalAmount || 0),
  };
}

export function normDelivery(d) {
  return {
    kind: 'delivery', id: d.id, status: d.status,
    title: first(d.itemDescription, d.type === 'ERRAND' ? 'Errand' : 'Package delivery'),
    pickupName: '', pickupAddress: first(d.pickupAddress, ''),
    destinationAddress: first(d.destinationAddress, ''),
    fee: Number(d.estimatedFee || 0), payment: d.paymentMethod, createdAt: d.createdAt,
    customerName: first(d.customerName, d.customer?.name),
    customerPhone: first(d.customerPhone, d.customer?.phone),
    recipientName: first(d.recipientName),
    recipientPhone: first(d.recipientPhone),
    riderName: first(d.riderName, d.rider?.user?.name),
    riderPhone: first(d.riderPhone, d.rider?.user?.phone),
    pickupLat: num(d.pickupLatitude), pickupLng: num(d.pickupLongitude),
    destLat: num(d.destinationLatitude), destLng: num(d.destinationLongitude),
    imageUrl: first(d.imageUrl) || null, note: first(d.itemDescription, ''),
    isErrand: d.type === 'ERRAND' || d.isErrand === true,
    errandItems: Array.isArray(d.errandItems) ? d.errandItems : [],
    itemsTotal: Number(d.itemsEstimatedTotal || 0), amount: Number(d.estimatedFee || 0),
  };
}

/** Merge b into a, but never let empty values from b wipe out what a already has. */
export function mergeJob(a, b) {
  const out = { ...a };
  Object.entries(b || {}).forEach(([k, v]) => {
    const empty = v === null || v === undefined || v === '' || (Array.isArray(v) && !v.length);
    if (!empty) out[k] = v;
  });
  return out;
}

const pick = (d, key) => (Array.isArray(d) ? d : d?.[key] || []);

// ── API factory ─────────────────────────────────────────────
export function makeApi(authFetch) {
  const call = async (path, opts) => {
    const res = await authFetch(path, opts);
    let j = {};
    try { j = await res.json(); } catch { /* empty body */ }
    if (!res.ok || j.success === false) throw new Error(j.message || 'Request failed');
    return j.data;
  };
  const send = (method, data) => ({ method, body: JSON.stringify(data ?? {}) });

  const incoming = async () => {
    const [o, d] = await Promise.all([
      call(EP.availableOrders).catch(() => []),
      call(EP.availableDeliveries).catch(() => []),
    ]);
    return [...pick(o, 'orders').map(normOrder), ...pick(d, 'deliveries').map(normDelivery)]
      .filter((j) => j.status === 'PENDING')
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  };

  const qs = (o = {}) => Object.entries(o)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');

  return {
    profile:  () => call(EP.profile),
    earnings: () => call(EP.earnings),
    setAvailability: (availability) => call(EP.availability, send('PATCH', { availability })),
    setLocation: (latitude, longitude) => call(EP.location, send('PATCH', { latitude, longitude })),

    incoming,
    activeJobs: async () => {
      const d = await call(EP.jobs);
      return [...(d.activeOrders || []).map(normOrder), ...(d.activeDeliveries || []).map(normDelivery)];
    },
    // everything this rider owns + what's currently up for grabs
    allJobs: async () => {
      const [o, d, pending] = await Promise.all([
        call(EP.myOrders).catch(() => ({})),
        call(EP.myDeliveries).catch(() => ({})),
        incoming().catch(() => []),
      ]);
      const mine = [...pick(o, 'orders').map(normOrder), ...pick(d, 'deliveries').map(normDelivery)];
      const seen = new Set(mine.map((j) => j.kind + j.id));
      return [...mine, ...pending.filter((j) => !seen.has(j.kind + j.id))]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    },
    
    leaderboard: (p) => call(`/riders/me/leaderboard?${qs(p)}`),

    // ── History (rider-scoped, paginated server-side) ──
    historySummary: (p) => call(`/riders/me/history/summary?${qs(p)}`),
    history: async (p) => {
      const d = await call(`/riders/me/history?${qs(p)}`);
      return {
        ...d,
        items: d.items.map((r) => ({
          ...(r.kind === 'order' ? normOrder(r) : normDelivery(r)),
          finishedAt: r.finishedAt, isErrandType: r.type === 'ERRAND',
        })),
      };
    },
    exportHistory: async (p) => {
      const res = await authFetch(`/riders/me/history/export?${qs(p)}`);
      if (!res.ok) throw new Error('Export failed');
      return res.blob();
    },

    // Full record for the detail screen (list endpoints often skip customer / coords).
    // ⚠️ verify: GET /orders/:id and /deliveries/:id for the rider. Failure is harmless.
    getJob: async (job) => {
      const d = await call(job.kind === 'order' ? `/orders/${job.id}` : `/deliveries/${job.id}`);
      const raw = d?.order || d?.delivery || d;
      return job.kind === 'order' ? normOrder(raw) : normDelivery(raw);
    },

    acceptJob: (job) => call(job.kind === 'order' ? EP.acceptOrder(job.id) : EP.acceptDelivery(job.id), send('POST')),
    setStatus: (job, status) =>
      call(job.kind === 'order' ? EP.orderStatus(job.id) : EP.deliveryStatus(job.id), send('PATCH', { status })),

    // hand-over ("leave request")
    handoffs:        () => call(EP.handoffs),
    handoffRiders:   () => call(`${EP.handoffs}/riders`),
    createHandoff:   (body) => call(EP.handoffs, send('POST', body)),
    acceptHandoff:   (id) => call(`${EP.handoffs}/${id}/accept`, send('POST')),
    cancelHandoff:   (id) => call(`${EP.handoffs}/${id}`, { method: 'DELETE' }),
  };
}
