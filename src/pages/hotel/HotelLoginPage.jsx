import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock, ArrowRight, ArrowLeft, Loader2, Hotel, CalendarCheck, BedDouble, Star } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

export default function HotelLoginPage() {
  const { loginHotel } = useAuth(); // see the AuthContext patch at the bottom of this file
  const { theme } = useTheme();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      await loginHotel(email.trim(), password);
      navigate('/hotel/dashboard');
    } catch (err) { setError(err.message || 'Login failed. Please try again.'); }
    finally { setLoading(false); }
  }

  const inputBase = { width: '100%', height: 48, paddingLeft: 42, border: '1.5px solid #e5e7eb', borderRadius: 10, fontSize: 15, color: '#0f1117', background: '#fff', outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit', transition: 'border-color .2s' };
  const icon = { position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', background: '#f8faf8', fontFamily: "'DM Sans', system-ui, sans-serif" }}>
      <div className="hl-left" style={{ flex: '0 0 480px', background: `linear-gradient(145deg, ${theme.green} 0%, ${theme.greenMid} 100%)`, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '48px 52px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: -80, right: -80, width: 320, height: 320, borderRadius: '50%', background: 'rgba(255,255,255,0.06)' }} />
        <div style={{ position: 'absolute', bottom: -60, left: -60, width: 280, height: 280, borderRadius: '50%', background: 'rgba(255,255,255,0.06)' }} />
        <Link to="/" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 12, position: 'relative' }}>
          <div style={{ width: 48, height: 48, borderRadius: 14, background: 'rgba(255,255,255,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}><Hotel size={22} /></div>
          <span style={{ color: '#fff', fontSize: 22, fontWeight: 800, letterSpacing: '-0.5px' }}>FirstChoice Hotels</span>
        </Link>
        <div style={{ position: 'relative' }}>
          <h2 style={{ color: '#fff', fontSize: 36, fontWeight: 900, lineHeight: 1.15, marginBottom: 16, letterSpacing: '-1px' }}>Run your hotel,<br />fill your rooms</h2>
          <p style={{ color: 'rgba(255,255,255,0.72)', fontSize: 16, lineHeight: 1.7, maxWidth: 340 }}>Bookings, availability, room rates, housekeeping and guest reviews in one dashboard.</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 36 }}>
            {[[CalendarCheck, 'Confirm bookings in one tap'], [BedDouble, 'Live availability calendar'], [Star, 'Reply to guest reviews']].map(([I, t]) => (
              <div key={t} style={{ display: 'flex', gap: 12, alignItems: 'center', color: '#fff', fontSize: 14, fontWeight: 600 }}>
                <div style={{ width: 34, height: 34, borderRadius: 10, background: 'rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><I size={16} /></div>{t}
              </div>))}
          </div>
        </div>
        <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: 12, position: 'relative' }}>Want your hotel listed? Contact FirstChoice and we'll set up your account.</div>
      </div>

      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 24px' }}>
        <div style={{ width: '100%', maxWidth: 420 }}>
          <h1 style={{ fontSize: 30, fontWeight: 900, color: '#0f1117', letterSpacing: '-0.8px', marginBottom: 8 }}>Hotel sign in</h1>
          <p style={{ color: '#6b7280', fontSize: 15, marginBottom: 36 }}>Use the email and password your hotel account was created with.</p>

          <form onSubmit={handleSubmit}>
            {error && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '12px 16px', marginBottom: 20, color: '#dc2626', fontSize: 14, fontWeight: 500 }}>⚠️ {error}</div>}

            <div style={{ marginBottom: 18 }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 700, color: '#374151', marginBottom: 7 }}>Email</label>
              <div style={{ position: 'relative' }}>
                <Mail size={16} style={icon} />
                <input type="email" autoComplete="username" required placeholder="reception@yourhotel.com" value={email} onChange={e => setEmail(e.target.value)} style={{ ...inputBase, paddingRight: 16 }}
                  onFocus={e => (e.target.style.borderColor = theme.green)} onBlur={e => (e.target.style.borderColor = '#e5e7eb')} />
              </div>
            </div>

            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 700, color: '#374151', marginBottom: 7 }}>Password</label>
              <div style={{ position: 'relative' }}>
                <Lock size={16} style={icon} />
                <input type={showPw ? 'text' : 'password'} autoComplete="current-password" required placeholder="Enter your password" value={password} onChange={e => setPassword(e.target.value)} style={{ ...inputBase, paddingRight: 48 }}
                  onFocus={e => (e.target.style.borderColor = theme.green)} onBlur={e => (e.target.style.borderColor = '#e5e7eb')} />
                <button type="button" onClick={() => setShowPw(!showPw)} style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: 0 }}>{showPw ? <EyeOff size={16} /> : <Eye size={16} />}</button>
              </div>
            </div>

            <div style={{ textAlign: 'right', marginBottom: 20 }}>
              <Link to="/forgot-password" style={{ fontSize: 13, color: theme.green, fontWeight: 600, textDecoration: 'none' }}>Forgot your password?</Link>
            </div>

            <button type="submit" disabled={loading} style={{ width: '100%', height: 50, borderRadius: 10, border: 'none', background: loading ? '#9ca3af' : `linear-gradient(135deg, ${theme.green}, ${theme.greenMid})`, color: '#fff', fontSize: 15, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontFamily: 'inherit' }}>
              {loading ? <><Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> Signing in...</> : <>Sign In <ArrowRight size={16} /></>}
            </button>
          </form>

          <Link to="/login" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#6b7280', fontSize: 13, fontWeight: 600, textDecoration: 'none', marginTop: 28 }}><ArrowLeft size={15} /> Back to login</Link>
        </div>
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}} @media (max-width:820px){.hl-left{display:none!important}}`}</style>
    </div>
  );
}
