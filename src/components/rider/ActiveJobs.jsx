// 'use client';
// import { useState, useEffect, useCallback } from 'react';
// import { useNavigate } from 'react-router-dom';
// import {
//   LayoutDashboard, Truck, History, LogOut, Menu,
//   ChevronLeft, Loader2, RefreshCw, Navigation,
//   MapPin, Phone, CheckCircle, XCircle, Package,
//   DollarSign, Star, ToggleLeft, ToggleRight,
//   ChevronRight, AlertCircle, Clock,
// } from 'lucide-react';
// import { useAuth } from '../../context/AuthContext';
// import { useTheme } from '../../context/ThemeContext';
// import { RiderOverview } from '../../components/rider/Overview';

// export function RiderActiveJobs({ authFetch, theme }) {
//   const [jobs,    setJobs]    = useState({ activeOrders:[], activeDeliveries:[] });
//   const [loading, setLoading] = useState(true);
//   const [acting,  setActing]  = useState(null);

//   const load = useCallback(async () => {
//     setLoading(true);
//     try {
//       const res  = await authFetch('/riders/me/jobs');
//       const json = await res.json();
//       if (json.success) setJobs(json.data);
//     } catch {}
//     setLoading(false);
//   }, [authFetch]);

//   useEffect(() => { load(); }, [load]);

//   async function updateOrder(orderId, status) {
//     setActing(orderId);
//     try {
//       await authFetch(`/orders/${orderId}/status`, { method:'PATCH', body: JSON.stringify({ status }) });
//       load();
//     } catch {}
//     setActing(null);
//   }

//   async function updateDelivery(deliveryId, status) {
//     setActing(deliveryId);
//     try {
//       await authFetch(`/deliveries/${deliveryId}/status`, { method:'PATCH', body: JSON.stringify({ status }) });
//       load();
//     } catch {}
//     setActing(null);
//   }

//   const totalActive = jobs.activeOrders.length + jobs.activeDeliveries.length;

//   if (loading) return (
//     <div style={{ display:'flex', alignItems:'center', justifyContent:'center', padding:80, color:'#9ca3af', gap:10 }}>
//       <Loader2 size={20} style={{ animation:'spin 1s linear infinite' }}/> Loading...
//     </div>
//   );

//   return (
//     <div>
//       <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:20 }}>
//         <h2 style={{ fontSize:22, fontWeight:900, color:'#0f1117', margin:0 }}>Active Jobs
//           {totalActive > 0 && <span style={{ marginLeft:10, fontSize:14, fontWeight:700, padding:'2px 10px', borderRadius:50, background:`${theme.green}18`, color:theme.green }}>{totalActive}</span>}
//         </h2>
//         <button onClick={load} style={{ display:'flex', alignItems:'center', gap:6, padding:'7px 14px', borderRadius:8, border:'1px solid #e5e7eb', background:'#fff', cursor:'pointer', fontSize:13, fontWeight:600, color:'#374151' }}>
//           <RefreshCw size={13}/> Refresh
//         </button>
//       </div>

//       {totalActive === 0 && (
//         <div style={{ textAlign:'center', padding:'60px 20px', color:'#9ca3af' }}>
//           <Truck size={36} style={{ marginBottom:12, opacity:0.4 }}/>
//           <div style={{ fontSize:15, fontWeight:600 }}>No active jobs</div>
//           <div style={{ fontSize:13, marginTop:4 }}>Make sure you're online to receive assignments</div>
//         </div>
//       )}

//       {/* Order deliveries */}
//       {jobs.activeOrders.map(o => (
//         <div key={o.id} style={{ background:'#fff', borderRadius:14, border:'1px solid #f0f0f0', padding:'18px 22px', marginBottom:12, boxShadow:'0 2px 10px rgba(0,0,0,0.04)' }}>
//           <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:14 }}>
//             <div style={{ display:'flex', alignItems:'center', gap:8 }}>
//               <div style={{ width:34, height:34, borderRadius:9, background:'#ede9fe', display:'flex', alignItems:'center', justifyContent:'center', color:'#7c3aed' }}><Package size={16}/></div>
//               <div>
//                 <div style={{ fontWeight:800, fontSize:14, color:'#0f1117' }}>Order Delivery</div>
//                 <div style={{ fontSize:12, color:'#9ca3af', fontFamily:'monospace' }}>{o.id.slice(-8).toUpperCase()}</div>
//               </div>
//             </div>
//             <StatusBadge status={o.orderStatus}/>
//           </div>
//           <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10, marginBottom:14 }}>
//             <div style={{ background:'#f9fafb', borderRadius:9, padding:'10px 12px' }}>
//               <div style={{ fontSize:11, color:'#9ca3af', fontWeight:700, marginBottom:4 }}>PICK UP FROM</div>
//               <div style={{ fontWeight:700, fontSize:13, color:'#0f1117' }}>{o.vendor?.businessName}</div>
//               <div style={{ fontSize:12, color:'#6b7280' }}>{o.vendor?.address}</div>
//             </div>
//             <div style={{ background:'#f9fafb', borderRadius:9, padding:'10px 12px' }}>
//               <div style={{ fontSize:11, color:'#9ca3af', fontWeight:700, marginBottom:4 }}>DELIVER TO</div>
//               <div style={{ fontWeight:700, fontSize:13, color:'#0f1117' }}>{o.customer?.name}</div>
//               <div style={{ fontSize:12, color:'#6b7280' }}>{o.deliveryAddress}</div>
//             </div>
//           </div>
//           <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
//             <a href={`tel:${o.customer?.phone}`} style={{ display:'flex', alignItems:'center', gap:6, fontSize:13, color:'#3b82f6', textDecoration:'none', fontWeight:600 }}>
//               <Phone size={13}/> {o.customer?.phone}
//             </a>
//             <div style={{ display:'flex', gap:8 }}>
//               {o.orderStatus === 'RIDER_ASSIGNED' && (
//                 <button onClick={() => updateOrder(o.id, 'PICKED_UP')} disabled={acting===o.id}
//                   style={{ padding:'7px 16px', borderRadius:8, border:'none', background:theme.green, color:'#fff', fontWeight:700, fontSize:13, cursor:'pointer', fontFamily:'inherit', display:'flex', alignItems:'center', gap:6 }}>
//                   {acting===o.id ? <Loader2 size={13} style={{ animation:'spin 1s linear infinite' }}/> : <CheckCircle size={13}/>} Picked Up
//                 </button>
//               )}
//               {o.orderStatus === 'PICKED_UP' && (
//                 <button onClick={() => updateOrder(o.id, 'DELIVERED')} disabled={acting===o.id}
//                   style={{ padding:'7px 16px', borderRadius:8, border:'none', background:theme.green, color:'#fff', fontWeight:700, fontSize:13, cursor:'pointer', fontFamily:'inherit', display:'flex', alignItems:'center', gap:6 }}>
//                   {acting===o.id ? <Loader2 size={13} style={{ animation:'spin 1s linear infinite' }}/> : <CheckCircle size={13}/>} Delivered
//                 </button>
//               )}
//             </div>
//           </div>
//         </div>
//       ))}

//       {/* Standalone deliveries */}
//       {jobs.activeDeliveries.map(d => (
//         <div key={d.id} style={{ background:'#fff', borderRadius:14, border:'1px solid #f0f0f0', padding:'18px 22px', marginBottom:12, boxShadow:'0 2px 10px rgba(0,0,0,0.04)' }}>
//           <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:14 }}>
//             <div style={{ display:'flex', alignItems:'center', gap:8 }}>
//               <div style={{ width:34, height:34, borderRadius:9, background:'#dbeafe', display:'flex', alignItems:'center', justifyContent:'center', color:'#1d4ed8' }}><Truck size={16}/></div>
//               <div>
//                 <div style={{ fontWeight:800, fontSize:14, color:'#0f1117' }}>Package Delivery</div>
//                 <div style={{ fontSize:12, color:'#9ca3af', fontFamily:'monospace' }}>{d.id.slice(-8).toUpperCase()}</div>
//               </div>
//             </div>
//             <StatusBadge status={d.status}/>
//           </div>
//           <div style={{ background:'#f9fafb', borderRadius:9, padding:'10px 12px', marginBottom:12 }}>
//             <div style={{ fontSize:12, color:'#6b7280', marginBottom:6 }}>📦 {d.itemDescription}</div>
//             <div style={{ display:'flex', gap:16, fontSize:13 }}>
//               <span><span style={{ color:'#9ca3af' }}>From: </span><strong>{d.pickupAddress}</strong></span>
//               <span><span style={{ color:'#9ca3af' }}>To: </span><strong>{d.destinationAddress}</strong></span>
//             </div>
//           </div>
//           <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
//             <div>
//               <span style={{ fontSize:13, fontWeight:700, color:'#10b981' }}>GHS {d.estimatedFee}</span>
//               <a href={`tel:${d.customer?.phone}`} style={{ marginLeft:16, display:'inline-flex', alignItems:'center', gap:5, fontSize:13, color:'#3b82f6', textDecoration:'none', fontWeight:600 }}>
//                 <Phone size={13}/> {d.customer?.phone}
//               </a>
//             </div>
//             <div style={{ display:'flex', gap:8 }}>
//               {d.status === 'ACCEPTED' && (
//                 <button onClick={() => updateDelivery(d.id, 'PICKED_UP')} disabled={acting===d.id}
//                   style={{ padding:'7px 16px', borderRadius:8, border:'none', background:theme.green, color:'#fff', fontWeight:700, fontSize:13, cursor:'pointer', fontFamily:'inherit' }}>
//                   Picked Up
//                 </button>
//               )}
//               {d.status === 'PICKED_UP' && (
//                 <button onClick={() => updateDelivery(d.id, 'IN_TRANSIT')} disabled={acting===d.id}
//                   style={{ padding:'7px 16px', borderRadius:8, border:'none', background:'#3b82f6', color:'#fff', fontWeight:700, fontSize:13, cursor:'pointer', fontFamily:'inherit' }}>
//                   In Transit
//                 </button>
//               )}
//               {d.status === 'IN_TRANSIT' && (
//                 <button onClick={() => updateDelivery(d.id, 'DELIVERED')} disabled={acting===d.id}
//                   style={{ padding:'7px 16px', borderRadius:8, border:'none', background:theme.green, color:'#fff', fontWeight:700, fontSize:13, cursor:'pointer', fontFamily:'inherit' }}>
//                   {acting===d.id ? <Loader2 size={13} style={{ animation:'spin 1s linear infinite' }}/> : null} Delivered
//                 </button>
//               )}
//             </div>
//           </div>
//         </div>
//       ))}
//     </div>
//   );
// }