
'use client';
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Truck, History, LogOut, Menu,
  ChevronLeft, Loader2, RefreshCw, Navigation,
  MapPin, Phone, CheckCircle, XCircle, Package,
  DollarSign, Star, ToggleLeft, ToggleRight,
  ChevronRight, AlertCircle, Clock,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { RiderOverview } from '../../components/rider/Overview';
import { RiderActiveJobs } from '../../components/rider/ActiveJobs';

export function RiderJobHistory({ authFetch, theme }) {
  const [orders,    setOrders]    = useState([]);
  const [deliveries,setDeliveries]= useState([]);
  const [loading,   setLoading]   = useState(true);
  const [tab,       setTab]       = useState('orders');

  useEffect(() => {
    setLoading(true);
    Promise.all([
      authFetch('/orders?role=rider').then(r => r.json()),
      authFetch('/deliveries?role=rider').then(r => r.json()),
    ]).then(([o, d]) => {
      if (o.success) setOrders(o.data.orders.filter(x => x.orderStatus === 'DELIVERED'));
      if (d.success) setDeliveries(d.data.deliveries.filter(x => x.status === 'DELIVERED'));
    }).catch(() => {}).finally(() => setLoading(false));
  }, [authFetch]);

  const data = tab === 'orders' ? orders : deliveries;

  return (
    <div>
      <h2 style={{ fontSize:22, fontWeight:900, color:'#0f1117', margin:'0 0 20px' }}>Job History</h2>
      <div style={{ display:'flex', gap:2, background:'#f3f4f6', borderRadius:10, padding:4, marginBottom:20, width:'fit-content' }}>
        {[['orders','Order Deliveries'],['deliveries','Package Deliveries']].map(([key,label]) => (
          <button key={key} onClick={() => setTab(key)}
            style={{ padding:'7px 18px', borderRadius:8, border:'none', background:tab===key?'#fff':'transparent', fontWeight:tab===key?700:600, fontSize:13, color:tab===key?'#0f1117':'#9ca3af', cursor:'pointer', fontFamily:'inherit', transition:'all 0.15s', boxShadow:tab===key?'0 1px 4px rgba(0,0,0,0.08)':'none' }}>
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ display:'flex', alignItems:'center', justifyContent:'center', padding:60, color:'#9ca3af', gap:10 }}>
          <Loader2 size={20} style={{ animation:'spin 1s linear infinite' }}/> Loading...
        </div>
      ) : !data.length ? (
        <div style={{ textAlign:'center', padding:60, color:'#9ca3af', fontSize:14 }}>No completed {tab} yet</div>
      ) : (
        <div style={{ background:'#fff', borderRadius:14, border:'1px solid #f0f0f0', overflow:'hidden' }}>
          <table style={{ width:'100%', borderCollapse:'collapse', fontSize:13 }}>
            <thead>
              <tr style={{ borderBottom:'2px solid #f3f4f6' }}>
                {tab === 'orders'
                  ? ['ID','Customer','Vendor','Amount','Date'].map(h => <th key={h} style={{ padding:'10px 16px', textAlign:'left', fontWeight:700, color:'#6b7280', fontSize:11, textTransform:'uppercase', letterSpacing:'0.05em' }}>{h}</th>)
                  : ['ID','Customer','From','To','Fee','Date'].map(h => <th key={h} style={{ padding:'10px 16px', textAlign:'left', fontWeight:700, color:'#6b7280', fontSize:11, textTransform:'uppercase', letterSpacing:'0.05em' }}>{h}</th>)
                }
              </tr>
            </thead>
            <tbody>
              {data.map((r, i) => (
                <tr key={i} style={{ borderBottom:'1px solid #f9fafb' }}
                  onMouseEnter={e => e.currentTarget.style.background='#fafafa'}
                  onMouseLeave={e => e.currentTarget.style.background='transparent'}>
                  {tab === 'orders' ? <>
                    <td style={{ padding:'12px 16px', fontFamily:'monospace', fontSize:12, color:'#6b7280' }}>{r.id.slice(-8).toUpperCase()}</td>
                    <td style={{ padding:'12px 16px', fontWeight:600, color:'#0f1117' }}>{r.customer?.name}</td>
                    <td style={{ padding:'12px 16px', color:'#6b7280' }}>{r.vendor?.businessName}</td>
                    <td style={{ padding:'12px 16px', fontWeight:700, color:'#10b981' }}>GHS {Number(r.totalAmount).toFixed(2)}</td>
                    <td style={{ padding:'12px 16px', color:'#9ca3af' }}>{new Date(r.createdAt).toLocaleDateString()}</td>
                  </> : <>
                    <td style={{ padding:'12px 16px', fontFamily:'monospace', fontSize:12, color:'#6b7280' }}>{r.id.slice(-8).toUpperCase()}</td>
                    <td style={{ padding:'12px 16px', fontWeight:600, color:'#0f1117' }}>{r.customer?.name}</td>
                    <td style={{ padding:'12px 16px', color:'#6b7280', fontSize:12 }}>{r.pickupAddress}</td>
                    <td style={{ padding:'12px 16px', color:'#6b7280', fontSize:12 }}>{r.destinationAddress}</td>
                    <td style={{ padding:'12px 16px', fontWeight:700, color:'#10b981' }}>GHS {r.estimatedFee}</td>
                    <td style={{ padding:'12px 16px', color:'#9ca3af' }}>{new Date(r.createdAt).toLocaleDateString()}</td>
                  </>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}