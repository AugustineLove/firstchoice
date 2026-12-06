'use client';
// src/pages/rider/RiderDashboard.jsx
// Web clone of the Flutter rider app + hand-over ("leave request") feature.
import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { LayoutDashboard, Truck, ListChecks, Repeat, History, LogOut, Menu, ChevronLeft, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { makeApi } from '../../lib/riderApi';
import { usePolling } from '../../components/rider/ui';
import { RiderOverview } from '../../components/rider/Overview';
import { RiderHandoffs } from '../../components/rider/Handoffs';
import { JobDetail } from '../../components/rider/JobDetails';
import { RiderActiveJobs, RiderAllJobs } from '../../components/rider/RiderJobs';
import { RiderJobHistory } from '../../components/rider/JobHistory';
import { RiderLeaderboard } from '../../components/rider/RiderLeaderboard';

const NAV = [
  { id: 'overview', label: 'Overview',    icon: <LayoutDashboard size={18} /> },
  { id: 'active',   label: 'Active Jobs', icon: <Truck size={18} /> },
  { id: 'all',      label: 'All Jobs',    icon: <ListChecks size={18} /> },
  { id: 'handoffs', label: 'Hand-overs',  icon: <Repeat size={18} /> },
  { id: 'history',  label: 'History',     icon: <History size={18} /> },
];

export default function RiderDashboard() {
  const { user, logout, authFetch, loading: authLoading } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();
  const api = useMemo(() => makeApi(authFetch), [authFetch]);

  const [view, setView] = useState({ section: 'overview', job: null });
  const [sideOpen, setSideOpen] = useState(true);
  const [rider, setRider] = useState(null);
  const [toast, setToast] = useState(null);

  const notify = useCallback((msg, type = 'ok') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3800);
  }, []);

  useEffect(() => {
    if (!authLoading && (!user || !['RIDER', 'ADMIN'].includes(user.role))) navigate('/login');
  }, [user, authLoading, navigate]);

  const loadRider = useCallback(() => {
    if (user) api.profile().then(setRider).catch(() => {});
  }, [user, api]);
  useEffect(() => { loadRider(); }, [loadRider]);

  // Shared polling: active jobs + hand-overs (badges, detail sync, overview banner)
  const jobs = usePolling(() => (user ? api.activeJobs() : Promise.resolve([])), 15000, [user?.id]);
  const handoffs = usePolling(() => (user ? api.handoffs() : Promise.resolve({ incoming: [], mine: [] })), 15000, [user?.id]);

  const isOnline = rider?.availability === 'ONLINE';
  const hasActive = (jobs.data || []).length > 0;

  // Auto-share location while online (every 30s on a job, 2 min otherwise)
  useEffect(() => {
    if (!isOnline || !navigator.geolocation) return undefined;
    const push = () => navigator.geolocation.getCurrentPosition(
      (p) => api.setLocation(p.coords.latitude, p.coords.longitude).catch(() => {}),
      () => {}, { enableHighAccuracy: true, timeout: 10000 },
    );
    push();
    const t = setInterval(push, hasActive ? 30000 : 120000);
    return () => clearInterval(t);
  }, [isOnline, hasActive, api]);

  const go = (section) => setView({ section, job: null });
  const openJob = (job) => setView({ section: 'detail', job });
  const refreshAll = () => { jobs.reload(); handoffs.reload(); loadRider(); };

  if (authLoading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Loader2 size={32} style={{ animation: 'spin 1s linear infinite', color: theme.green }} />
    </div>
  );
  if (!user) return null;

  const badge = { active: jobs.data?.length || 0, handoffs: handoffs.data?.incoming?.length || 0 };
  const current = view.section === 'detail' ? 'active' : view.section;

  let content;
  switch (view.section) {
    case 'overview':
      content = <RiderOverview api={api} theme={theme} rider={rider} reloadRider={loadRider} activeJobs={jobs.data}
        handoffCount={badge.handoffs} openJob={openJob} go={go} notify={notify} />; break;
    case 'active':
      content = <RiderActiveJobs jobs={jobs.data} loading={jobs.loading} reload={jobs.reload} openJob={openJob} theme={theme} />; break;
    case 'all':
      content = <RiderAllJobs api={api} openJob={openJob} theme={theme} />; break;
    case 'handoffs':
      content = <RiderHandoffs api={api} theme={theme} handoffs={handoffs.data} loading={handoffs.loading}
        reload={handoffs.reload} notify={notify} onAccepted={() => { refreshAll(); go('active'); }} />; break;

    case 'leaderboard':
      content = <RiderLeaderboard api={api} theme={theme} rider={rider} reloadRider={loadRider} activeJobs={jobs.data}
        handoffCount={badge.handoffs} openJob={openJob} go={go} notify={notify} showLeaderboard />; break;
    case 'history':
      content = <RiderJobHistory api={api} openJob={openJob} theme={theme} />; break;
    case 'detail':
      content = <JobDetail key={view.job.kind + view.job.id} api={api} theme={theme} job={view.job}
        liveJobs={jobs.data} handoffs={handoffs.data} notify={notify}
        onBack={() => go('active')} onChanged={refreshAll} />; break;
    default: content = null;
  }

  const NavBtn = ({ item, compact }) => {
    const on = current === item.id;
    const n = badge[item.id];
    return (
      <button onClick={() => go(item.id)} title={item.label}
        style={{
          position: 'relative', display: 'flex', alignItems: 'center', gap: 10, border: 'none', cursor: 'pointer', fontFamily: 'inherit',
          flexDirection: compact ? 'column' : 'row', justifyContent: compact ? 'center' : (sideOpen ? 'flex-start' : 'center'),
          padding: compact ? '8px 4px' : (sideOpen ? '9px 12px' : '9px 0'), borderRadius: 9, width: compact ? 'auto' : '100%', flex: compact ? 1 : 'none',
          background: on ? `${theme.green}15` : 'transparent', color: on ? theme.green : '#6b7280', fontWeight: on ? 700 : 600, fontSize: compact ? 10 : 13,
        }}>
        <span style={{ position: 'relative', display: 'flex' }}>
          {item.icon}
          {n > 0 && <span style={{ position: 'absolute', top: -6, right: -8, minWidth: 16, height: 16, borderRadius: 8, background: item.id === 'handoffs' ? '#7c3aed' : theme.green, color: '#fff', fontSize: 9.5, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 4px' }}>{n}</span>}
        </span>
        {(compact || sideOpen) && item.label}
      </button>
    );
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#f8faf8', fontFamily: "'DM Sans',system-ui,sans-serif" }}>
      {/* desktop sidebar */}
      <aside className="rd-side" style={{ width: sideOpen ? 230 : 64, background: '#fff', borderRight: '1px solid #f0f0f0', display: 'flex', flexDirection: 'column', transition: 'width .25s', overflow: 'hidden', flexShrink: 0, position: 'sticky', top: 0, height: '100vh', zIndex: 100 }}>
        <div style={{ padding: sideOpen ? '22px 18px 18px' : '22px 12px 18px', borderBottom: '1px solid #f0f0f0', display: 'flex', alignItems: 'center', justifyContent: sideOpen ? 'space-between' : 'center' }}>
          {sideOpen && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 32, height: 32, borderRadius: 9, background: `linear-gradient(135deg,${theme.green},${theme.greenMid})`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 900, fontSize: 14 }}>R</div>
              <div><div style={{ fontWeight: 900, fontSize: 13 }}>FirstChoice</div><div style={{ fontSize: 10, color: '#9ca3af', fontWeight: 600 }}>RIDER</div></div>
            </div>
          )}
          <button onClick={() => setSideOpen(!sideOpen)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: 4, display: 'flex' }}>
            {sideOpen ? <ChevronLeft size={15} /> : <Menu size={15} />}
          </button>
        </div>

        {sideOpen && (
          <div style={{ margin: '10px 10px 0', padding: '8px 12px', borderRadius: 9, background: isOnline ? '#f0fdf4' : '#f9fafb', border: `1px solid ${isOnline ? '#bbf7d0' : '#e5e7eb'}`, display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: isOnline ? '#16a34a' : '#9ca3af' }} />
            <span style={{ fontSize: 12, fontWeight: 700, color: isOnline ? '#15803d' : '#9ca3af' }}>{isOnline ? 'Online' : 'Offline'}</span>
          </div>
        )}

        <nav style={{ flex: 1, padding: '10px 8px', display: 'flex', flexDirection: 'column', gap: 2 }}>
          {NAV.map((item) => <NavBtn key={item.id} item={item} />)}
        </nav>

        <div style={{ padding: sideOpen ? '14px 12px' : '14px 8px', borderTop: '1px solid #f0f0f0' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: sideOpen ? 'flex-start' : 'center' }}>
            {sideOpen && (
              <>
                <div style={{ width: 32, height: 32, borderRadius: 9, background: `${theme.green}20`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: theme.green, fontWeight: 900, fontSize: 13 }}>{user.name?.charAt(0).toUpperCase()}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 12, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.name}</div>
                  <div style={{ fontSize: 10, color: '#9ca3af' }}>Rider</div>
                </div>
              </>
            )}
            <button onClick={() => { logout(); navigate('/login'); }} title="Logout" style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: 4 }}><LogOut size={15} /></button>
          </div>
        </div>
      </aside>

      <main className="rd-main" style={{ flex: 1, padding: '30px 26px', overflowY: 'auto', minWidth: 0 }}>{content}</main>

      {/* mobile bottom bar */}
      <nav className="rd-bottom" style={{ position: 'fixed', left: 0, right: 0, bottom: 0, background: '#fff', borderTop: '1px solid #f0f0f0', padding: '4px 6px', zIndex: 200 }}>
        {NAV.map((item) => <NavBtn key={item.id} item={item} compact />)}
      </nav>

      {toast && (
        <div style={{ position: 'fixed', top: 18, left: '50%', transform: 'translateX(-50%)', zIndex: 500, background: toast.type === 'err' ? '#dc2626' : '#0f1117', color: '#fff', padding: '11px 18px', borderRadius: 12, fontSize: 13.5, fontWeight: 600, boxShadow: '0 8px 24px rgba(0,0,0,.25)', maxWidth: '90vw' }}>{toast.msg}</div>
      )}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        .rd-bottom { display: none; }
        .rd-cta { position: sticky; bottom: 0; }
        @media (max-width: 768px) {
          .rd-side { display: none !important; }
          .rd-bottom { display: flex !important; }
          .rd-main { padding: 18px 14px 90px !important; }
          .rd-cta { bottom: 58px; margin: 16px -14px 0 !important; padding: 12px 14px !important; }
        }
      `}</style>
    </div>
  );
}