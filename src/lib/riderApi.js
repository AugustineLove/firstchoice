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

  // ⚠️ VERIFY these four against your backend — I couldn't see the rider routes.
  // They're what the Flutter providers (incoming/accept) most likely call.
  availableOrders:     '/orders',
  availableDeliveries: '/deliveries/riders/jobs',
  acceptOrder:    (id) => `/orders/${id}/accept`,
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
export function normOrder(o) {
  const fee = Number(o.deliveryFee) > 0 ? Number(o.deliveryFee) : Number(o.estimatedFee || 0);
  return {
    kind: 'order', id: o.id, status: o.orderStatus,
    title: o.notes || 'Marketplace order',
    pickupName: o.vendor?.businessName || '',
    pickupAddress: o.vendor?.address || o.vendorAddress || '',
    destinationAddress: o.deliveryAddress || '',
    fee, payment: o.paymentMethod, createdAt: o.createdAt,
    customerName: o.customer?.name, customerPhone: o.customer?.phone,
    recipientName: o.recipientName, recipientPhone: o.recipientPhone,
    pickupLat: o.pickupLatitude, pickupLng: o.pickupLongitude,
    destLat: o.deliveryLatitude, destLng: o.deliveryLongitude,
    imageUrl: o.imageUrl || null, note: o.notes || '',
    riderName:  o.rider?.user?.name,   // use d.rider?.user?.name in normDelivery
    riderPhone: o.rider?.user?.phone, 
    errandItems: [], itemsTotal: 0, amount: Number(o.totalAmount || 0),
  };
}

export function normDelivery(d) {
  return {
    kind: 'delivery', id: d.id, status: d.status,
    title: d.itemDescription || (d.type === 'ERRAND' ? 'Errand' : 'Package delivery'),
    pickupName: '', pickupAddress: d.pickupAddress || '',
    destinationAddress: d.destinationAddress || '',
    fee: Number(d.estimatedFee || 0), payment: d.paymentMethod, createdAt: d.createdAt,
    customerName: d.customer?.name, customerPhone: d.customer?.phone,
    recipientName: d.recipientName, recipientPhone: d.recipientPhone,
    pickupLat: d.pickupLatitude, pickupLng: d.pickupLongitude,
    destLat: d.destinationLatitude, destLng: d.destinationLongitude,
    imageUrl: d.imageUrl || null, note: d.itemDescription || '',
    isErrand: d.type === 'ERRAND',
    errandItems: Array.isArray(d.errandItems) ? d.errandItems : [],
    itemsTotal: Number(d.itemsEstimatedTotal || 0), amount: Number(d.estimatedFee || 0),
    riderName:  d.rider?.user?.name,   // use d.rider?.user?.name in normDelivery
    riderPhone: d.rider?.user?.phone, 
  };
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

    acceptJob: (job) => call(job.kind === 'order' ? EP.acceptOrder(job.id) : EP.acceptDelivery(job.id), send('PATCH')),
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