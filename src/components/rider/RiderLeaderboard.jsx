// src/components/rider/RiderLeaderboard.jsx
import { useState } from 'react';
import {
  Rocket, Bike, Footprints, Route, Medal, Compass, Trophy, Crown, Gem, Mountain,
  Sparkles, Star, ThumbsUp, ShieldCheck, Shield, Flame, Zap, Infinity as InfinityIcon,
  CalendarCheck, Calendar, Swords, Sunrise, Moon, MoonStar, Utensils, Sunset,
  PartyPopper, Target, Clock, Flag, HelpCircle, Award, Sprout,
  RefreshCw,
  CheckCircle2,
  Wallet,
  Minus,
  Check,
  Info,
  ChevronDown,
  TrendingDown,
} from 'lucide-react';

import { Btn, Spinner, Empty, usePolling, money } from './ui';

/* ───────────────────────── design tokens ───────────────────────── */
const INK = '#0f1117';
const INK_2 = '#4b5563';
const MUTED = '#9ca3af';
const LINE = '#eef0f3';
const SOFT = '#f8fafc';

const SURFACE = {
  background: '#fff',
  border: `1px solid ${LINE}`,
  borderRadius: 18,
  boxShadow: '0 1px 2px rgba(16,24,40,.04), 0 8px 24px rgba(16,24,40,.05)',
};

const BADGE_ICONS = {
  rocket: Rocket, motorcycle: Bike, footprints: Footprints, route: Route, medal: Medal,
  compass: Compass, trophy: Trophy, crown: Crown, gem: Gem, mountain: Mountain,
  sparkles: Sparkles, star: Star, 'thumbs-up': ThumbsUp, 'shield-check': ShieldCheck,
  shield: Shield, flame: Flame, bolt: Zap, infinity: InfinityIcon,
  'calendar-check': CalendarCheck, calendar: Calendar, swords: Swords, sunrise: Sunrise,
  moon: Moon, 'moon-star': MoonStar, utensils: Utensils, sunset: Sunset,
  'party-popper': PartyPopper, target: Target, clock: Clock, flag: Flag,
  podium: Medal, mystery: HelpCircle, award: Award, sprout: Sprout,
};

const TIER_COLORS = {
  bronze: '#c27c3e',
  silver: '#8b95a5',
  gold: '#e9a400',
  platinum: '#6366f1',
};

const MEDALS = {
  1: { ring: '#f59e0b', text: '#b45309', bg: 'linear-gradient(180deg,#fff7d6,#fde68a)', h: 128 },
  2: { ring: '#94a3b8', text: '#475569', bg: 'linear-gradient(180deg,#f8fafc,#e2e8f0)', h: 98 },
  3: { ring: '#d97706', text: '#9a3412', bg: 'linear-gradient(180deg,#fff1e2,#fdba74)', h: 78 },
};

const PERIODS = [['today', 'Today'], ['week', 'This week'], ['month', 'This month'], ['all', 'All time']];
const METRICS = [['score', 'Score'], ['deliveries', 'Deliveries'], ['rating', 'Rating'], ['reliability', 'Reliability']];

const fmtValue = (metric, v) => {
  if (metric === 'score') return `${Math.round(v)} pts`;
  if (metric === 'deliveries') return `${v} ${v === 1 ? 'job' : 'jobs'}`;
  if (metric === 'rating') return `${Number(v).toFixed(1)} ★`;
  return `${Number(v).toFixed(1)}%`;
};

const PALETTE = ['#16a34a', '#3b82f6', '#8b5cf6', '#f59e0b', '#ec4899', '#0ea5e9', '#ef4444', '#14b8a6'];
const colorFor = (name = '') => PALETTE[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % PALETTE.length];

/* ───────────────────────── small pieces ───────────────────────── */
function Avatar({ name, photo, size = 40, online, ring }) {
  const c = colorFor(name);
  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <div
        style={{
          width: size, height: size, borderRadius: '50%', overflow: 'hidden',
          background: `${c}1f`, color: c, fontWeight: 900, fontSize: size * 0.4,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: ring ? `0 0 0 3px #fff, 0 0 0 5px ${ring}` : 'none',
        }}
      >
        {photo
          ? <img src={photo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          : (name || '?')[0].toUpperCase()}
      </div>
      {online && (
        <span
          style={{
            position: 'absolute', right: 0, bottom: 0,
            width: size * 0.26, height: size * 0.26, borderRadius: '50%',
            background: '#22c55e', border: '2px solid #fff',
          }}
        />
      )}
    </div>
  );
}

function Change({ change }) {
  const base = {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 2,
    fontSize: 11, fontWeight: 800, minWidth: 40, padding: '3px 7px', borderRadius: 50,
  };
  if (change === null || change === undefined) return <span style={{ ...base, color: '#7c3aed', background: '#f5f3ff' }}>NEW</span>;
  if (change > 0) return <span style={{ ...base, color: '#16a34a', background: '#f0fdf4' }}><TrendingUp size={12} />{change}</span>;
  if (change < 0) return <span style={{ ...base, color: '#dc2626', background: '#fef2f2' }}><TrendingDown size={12} />{Math.abs(change)}</span>;
  return <span style={{ ...base, color: MUTED, background: '#f3f4f6' }}><Minus size={12} /></span>;
}

function SectionTitle({ icon, children, right }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '0 0 12px' }}>
      <h3 style={{ fontSize: 16, fontWeight: 900, margin: 0, display: 'flex', alignItems: 'center', gap: 8, color: INK }}>
        {icon}{children}
      </h3>
      {right}
    </div>
  );
}

/* ───────────────────────── podium ───────────────────────── */
function Podium({ top, metric, theme }) {
  if (!top.length) return null;
  const slots = [top[1], top[0], top[2]];
  return (
    <div
      style={{
        ...SURFACE, padding: '26px 12px 0', marginBottom: 16, overflow: 'hidden',
        display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: 12,
        background: 'radial-gradient(120% 90% at 50% 0%, #fffbeb 0%, #ffffff 60%)',
      }}
    >
      {slots.map((r, i) => {
        if (!r) return <div key={i} style={{ flex: 1, maxWidth: 170 }} />;
        const m = MEDALS[r.rank];
        return (
          <div key={r.rank} style={{ flex: 1, maxWidth: 170, display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 0 }}>
            {r.rank === 1 && <Crown size={22} color="#f59e0b" fill="#fde68a" style={{ marginBottom: 4 }} />}
            <Avatar name={r.name} photo={r.photo} size={r.rank === 1 ? 66 : 54} online={r.online} ring={m.ring} />
            <div
              style={{
                marginTop: 12, fontSize: 13, fontWeight: 800, maxWidth: '100%',
                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                color: r.isMe ? theme.green : INK,
              }}
            >
              {r.name}{r.isMe ? ' (You)' : ''}
            </div>
            <div style={{ fontSize: 12.5, fontWeight: 900, color: m.text }}>{fmtValue(metric, r.value)}</div>
            <div style={{ fontSize: 10.5, color: MUTED, marginBottom: 10 }}>{r.delivered} delivered</div>
            <div
              style={{
                width: '100%', height: m.h, background: m.bg, borderRadius: '12px 12px 0 0',
                display: 'flex', justifyContent: 'center', paddingTop: 10,
                fontSize: 28, fontWeight: 900, color: m.text, opacity: 0.9,
              }}
            >
              {r.rank}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ───────────────────────── ranked row ───────────────────────── */
function RankRow({ r, metric, theme }) {
  return (
    <div
      style={{
        display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px',
        background: r.isMe ? `${theme.green}0d` : '#fff',
        borderLeft: `3px solid ${r.isMe ? theme.green : 'transparent'}`,
        borderBottom: `1px solid ${LINE}`,
      }}
    >
      <div style={{ width: 26, textAlign: 'center', fontWeight: 900, fontSize: 15, color: '#6b7280' }}>{r.rank}</div>
      <Avatar name={r.name} photo={r.photo} size={40} online={r.online} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13.5, fontWeight: 800, display: 'flex', gap: 6, alignItems: 'center', color: INK }}>
          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.name}</span>
          {r.isMe && (
            <span style={{ fontSize: 10, fontWeight: 800, background: theme.green, color: '#fff', padding: '1px 7px', borderRadius: 50 }}>YOU</span>
          )}
        </div>
        <div style={{ fontSize: 11.5, color: MUTED, marginTop: 2 }}>
          {r.delivered} delivered · ★ {r.rating ? r.rating.toFixed(1) : '—'} · {r.completionRate}% completed
        </div>
      </div>
      <Change change={r.change} />
      <div style={{ textAlign: 'right', minWidth: 64 }}>
        <div style={{ fontSize: 15, fontWeight: 900, color: INK }}>{fmtValue(metric, r.value)}</div>
        {metric !== 'score' && <div style={{ fontSize: 10.5, color: MUTED }}>{Math.round(r.points)} pts</div>}
      </div>
    </div>
  );
}

/* ───────────────────────── my standing ───────────────────────── */
function Stat({ icon, label, value, tint }) {
  return (
    <div style={{ background: SOFT, border: `1px solid ${LINE}`, borderRadius: 14, padding: '10px 12px', flex: '1 1 130px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span
          style={{
            width: 24, height: 24, borderRadius: 8, background: `${tint}1a`, color: tint,
            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
          }}
        >
          {icon}
        </span>
        <span style={{ fontSize: 11, fontWeight: 700, color: '#6b7280' }}>{label}</span>
      </div>
      <div style={{ fontSize: 17, fontWeight: 900, marginTop: 6, color: INK }}>{value}</div>
    </div>
  );
}

function Hero({ me, meta, theme }) {
  const lvl = me.level;
  const st = me.streak;
  const streakOn = st.current > 0;

  return (
    <div style={{ ...SURFACE, position: 'relative', overflow: 'hidden', padding: 20, marginBottom: 16 }}>
      {/* soft accent glow, the only large splash of colour */}
      <div
        aria-hidden
        style={{
          position: 'absolute', top: -90, right: -70, width: 280, height: 280, borderRadius: '50%',
          background: `radial-gradient(circle, ${theme.green}22 0%, ${theme.green}00 70%)`,
          pointerEvents: 'none',
        }}
      />
      <div aria-hidden style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: `linear-gradient(90deg, ${theme.green}, ${theme.green}00)` }} />

      <div style={{ position: 'relative', display: 'flex', gap: 22, alignItems: 'center', flexWrap: 'wrap' }}>
        {/* rank */}
        <div style={{ textAlign: 'center', minWidth: 104 }}>
          <div style={{ fontSize: 10.5, fontWeight: 800, color: MUTED, letterSpacing: 1.2 }}>YOUR RANK</div>
          {me.ranked ? (
            <>
              <div style={{ fontSize: 50, fontWeight: 900, lineHeight: 1.05, color: INK }}>
                <span style={{ color: theme.green }}>#</span>{me.rank}
              </div>
              <div style={{ fontSize: 11.5, color: '#6b7280', marginTop: 2 }}>of {me.of}</div>
              <div style={{ display: 'flex', gap: 6, justifyContent: 'center', alignItems: 'center', marginTop: 6, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 10.5, fontWeight: 800, color: theme.green, background: `${theme.green}14`, padding: '3px 9px', borderRadius: 50 }}>
                  Top {me.topPercent}%
                </span>
                <Change change={me.change} />
              </div>
              <div style={{ fontSize: 10, color: MUTED, marginTop: 3 }}>since yesterday</div>
            </>
          ) : (
            <div style={{ fontSize: 32, fontWeight: 900, marginTop: 8, color: MUTED }}>—</div>
          )}
        </div>

        {/* message + level */}
        <div style={{ flex: 1, minWidth: 230 }}>
          {me.ranked ? (
            me.gapToNext ? (
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <span style={{ width: 30, height: 30, borderRadius: 10, background: `${theme.green}14`, color: theme.green, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Target size={16} />
                </span>
                <div style={{ fontSize: 14, fontWeight: 700, color: INK, lineHeight: 1.45 }}>
                  {fmtValue(meta.metric, me.gapToNext.by)} behind <b>{me.gapToNext.name}</b>
                  {me.gapToNext.jobs ? (
                    <span style={{ color: INK_2, fontWeight: 600 }}>
                      {' '}· about {me.gapToNext.jobs} more {me.gapToNext.jobs === 1 ? 'delivery' : 'deliveries'} to overtake
                    </span>
                  ) : null}
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <span style={{ width: 30, height: 30, borderRadius: 10, background: '#fef3c7', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Crown size={16} />
                </span>
                <div style={{ fontSize: 14, fontWeight: 800, color: INK }}>You're leading the board. Keep it up!</div>
              </div>
            )
          ) : (
            <div style={{ fontSize: 14, fontWeight: 700, color: INK_2 }}>{me.hint}</div>
          )}

          <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 14 }}>
            <span
              style={{
                width: 38, height: 38, borderRadius: 12, background: SOFT, border: `1px solid ${LINE}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0,
              }}
            >
              {lvl.icon}
            </span>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 11.5, fontWeight: 700, marginBottom: 6, color: INK }}>
                <span>{lvl.name} rider</span>
                <span style={{ color: MUTED, fontWeight: 600 }}>
                  {lvl.next ? `${lvl.delivered}/${lvl.next.at} to ${lvl.next.icon} ${lvl.next.name}` : 'Max level reached'}
                </span>
              </div>
              <div style={{ height: 8, borderRadius: 4, background: '#eef2f6' }}>
                <div
                  style={{
                    height: '100%', width: `${Math.max(0, Math.min(1, lvl.progress)) * 100}%`, borderRadius: 4,
                    background: `linear-gradient(90deg, ${theme.green}, ${theme.greenMid || theme.green})`,
                    transition: 'width .4s',
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* streak */}
        <div
          style={{
            textAlign: 'center', minWidth: 96, padding: '12px 14px', borderRadius: 16,
            background: streakOn ? '#fff7ed' : SOFT, border: `1px solid ${streakOn ? '#fed7aa' : LINE}`,
          }}
        >
          <Flame size={28} color={streakOn ? '#f97316' : '#cbd5e1'} fill={streakOn ? '#fdba74' : 'none'} />
          <div style={{ fontSize: 24, fontWeight: 900, lineHeight: 1.1, color: INK }}>{st.current}</div>
          <div style={{ fontSize: 11, color: '#6b7280', fontWeight: 600 }}>day streak</div>
          <div style={{ fontSize: 10.5, color: MUTED }}>Best {st.longest}</div>
        </div>
      </div>

      {st.atRisk && (
        <div
          style={{
            position: 'relative', marginTop: 14, display: 'flex', alignItems: 'center', gap: 8,
            background: '#fff7ed', border: '1px solid #fed7aa', color: '#9a3412',
            borderRadius: 12, padding: '9px 12px', fontSize: 12.5, fontWeight: 700,
          }}
        >
          <Flame size={15} color="#f97316" />
          Deliver today to keep your {st.current}-day streak alive!
        </div>
      )}

      <div style={{ position: 'relative', display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
        <Stat icon={<CheckCircle2 size={14} />} tint="#16a34a" label="Delivered" value={`${me.period.delivered}${meta.avgDelivered ? ` · avg ${meta.avgDelivered}` : ''}`} />
        <Stat icon={<Trophy size={14} />} tint="#f59e0b" label="Points" value={Math.round(me.period.points)} />
        <Stat icon={<Wallet size={14} />} tint="#3b82f6" label="Your earnings" value={money(me.period.earnings)} />
        <Stat icon={<ShieldCheck size={14} />} tint="#8b5cf6" label="All-time completion" value={`${me.allTime.completionRate}%`} />
      </div>
    </div>
  );
}

/* ───────────────────────── badges ───────────────────────── */
function BadgeIcon({ badge }) {
  const Icon = BADGE_ICONS[badge.iconKey] ?? Award; // unknown key -> generic icon
  const color = TIER_COLORS[badge.tier] ?? TIER_COLORS.bronze;
  return (
    <div
      aria-hidden
      style={{
        width: 48, height: 48, borderRadius: 14,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: badge.earned ? `linear-gradient(145deg, ${color}, ${color}cc)` : '#f3f4f6',
        color: badge.earned ? '#fff' : '#b6bcc6',
        boxShadow: badge.earned ? `0 6px 14px ${color}44` : 'none',
      }}
    >
      <Icon size={24} strokeWidth={2.2} />
    </div>
  );
}

function Badges({ badges, theme }) {
  const sorted = [...badges].sort((a, b) => Number(b.earned) - Number(a.earned));
  const got = badges.filter((b) => b.earned).length;
  return (
    <div style={{ marginTop: 24 }}>
      <SectionTitle
        icon={<Award size={18} color={theme.green} />}
        right={<span style={{ fontSize: 12.5, color: MUTED, fontWeight: 700 }}>{got}/{badges.length} earned</span>}
      >
        Badges
      </SectionTitle>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(160px,1fr))', gap: 10 }}>
        {sorted.map((b) => {
          const tierColor = TIER_COLORS[b.tier] ?? TIER_COLORS.bronze;
          return (
            <div
              key={b.id}
              style={{
                ...SURFACE, borderRadius: 16, padding: 14, position: 'relative',
                boxShadow: b.earned ? '0 1px 2px rgba(16,24,40,.04), 0 6px 16px rgba(16,24,40,.05)' : 'none',
                border: `1px solid ${b.earned ? `${tierColor}55` : LINE}`,
                background: b.earned ? `linear-gradient(180deg, ${tierColor}10, #fff 70%)` : '#fff',
              }}
            >
              {b.earned && (
                <span
                  style={{
                    position: 'absolute', top: 10, right: 10, width: 18, height: 18, borderRadius: '50%',
                    background: theme.green, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}
                >
                  <Check size={11} strokeWidth={3} />
                </span>
              )}
              <BadgeIcon badge={b} />
              <div style={{ fontSize: 13, fontWeight: 800, marginTop: 10, color: b.earned ? INK : '#6b7280' }}>{b.name}</div>
              <div style={{ fontSize: 11, color: MUTED, margin: '3px 0 8px', minHeight: 28 }}>{b.desc}</div>
              {!b.earned && (
                <>
                  <div style={{ height: 5, borderRadius: 3, background: '#f3f4f6' }}>
                    <div style={{ height: '100%', width: `${b.progress * 100}%`, background: tierColor, borderRadius: 3 }} />
                  </div>
                  <div style={{ fontSize: 10.5, color: MUTED, marginTop: 4 }}>{b.current}/{b.target}</div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ───────────────────────── how it works ───────────────────────── */
function HowItWorks({ scoring }) {
  const [open, setOpen] = useState(false);
  const line = { padding: '8px 0', borderTop: `1px solid ${LINE}` };
  return (
    <div style={{ ...SURFACE, marginTop: 24, padding: 0, boxShadow: 'none' }}>
      <button
        onClick={() => setOpen(!open)}
        style={{
          width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '14px 16px',
          background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit',
          fontSize: 14, fontWeight: 800, color: INK,
        }}
      >
        <Info size={16} color="#3b82f6" /> How scoring works
        <ChevronDown size={16} style={{ marginLeft: 'auto', transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} />
      </button>
      {open && (
        <div style={{ padding: '0 16px 16px', fontSize: 13, color: INK_2, lineHeight: 1.6 }}>
          <div style={line}><b>{scoring.perDelivery} points</b> for every completed delivery or order.</div>
          <div style={line}>
            <b>Rating bonus:</b> {scoring.ratingBonusPerStar} pts per delivery for each star above {scoring.ratingFloor.toFixed(1)} (a 5.0★ rider earns +{scoring.ratingBonusPerStar} on every job).
          </div>
          <div style={line}>
            <b>Reliability bonus:</b> +{scoring.reliabilityBonusPerDelivery} pts per delivery when {scoring.reliabilityThreshold}%+ of your finished jobs are completed (needs {scoring.minFinished}+ finished jobs).
          </div>
          <div style={line}>
            <b>Rating</b> and <b>Reliability</b> boards need at least {scoring.minFinished} jobs so one lucky delivery can't top the chart.
          </div>
          <div style={line}>Rank arrows show movement since yesterday. Ties are broken by points, then deliveries, then rating.</div>
          <div style={line}>Only first names and an initial are shown. Your earnings are visible to you alone.</div>
          <div style={{ ...line, color: MUTED }}>Standings refresh about once a minute.</div>
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── page ───────────────────────── */
export function RiderLeaderboard({ api, theme }) {
  const [period, setPeriod] = useState('week');
  const [metric, setMetric] = useState('score');
  const [limit, setLimit] = useState(25);

  const { data, loading, error, reload } = usePolling(
    () => api.leaderboard({ period, metric, limit }),
    60000,
    [period, metric, limit],
  );
  const me = data?.me;
  const meta = data?.meta;
  const top = data?.top || [];
  const podium = top.filter((r) => r.rank <= 3);
  const rest = top.filter((r) => r.rank > 3);
  const pinned = me?.ranked && me.rank > top.length ? me.row : null;

  const chip = (on) => ({
    padding: '7px 14px', borderRadius: 50, cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap',
    border: `1px solid ${on ? theme.green : '#e5e7eb'}`,
    background: on ? `${theme.green}14` : '#fff',
    color: on ? theme.green : '#6b7280',
    fontWeight: on ? 800 : 700, fontSize: 12.5,
  });
  const tab = (on) => ({
    flex: 1, padding: '8px 0', borderRadius: 9, border: 'none', cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap',
    background: on ? '#fff' : 'transparent',
    boxShadow: on ? '0 1px 4px rgba(16,24,40,.10)' : 'none',
    fontWeight: on ? 800 : 600, fontSize: 13, color: on ? INK : MUTED,
  });

  return (
    <div style={{ maxWidth: 820 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span
            style={{
              width: 42, height: 42, borderRadius: 13, background: '#fffbeb', border: '1px solid #fde68a',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            <Trophy size={22} color="#f59e0b" />
          </span>
          <div>
            <h2 style={{ fontSize: 22, fontWeight: 900, margin: 0, color: INK }}>Leaderboard</h2>
            <p style={{ margin: '2px 0 0', fontSize: 13, color: '#6b7280' }}>
              {meta ? `${meta.ranked} rider${meta.ranked === 1 ? '' : 's'} ranked` : 'See how you stack up against other riders'}
            </p>
          </div>
        </div>
        <Btn ghost small color="#374151" icon={<RefreshCw size={13} />} onClick={reload}>Refresh</Btn>
      </div>

      <div style={{ display: 'flex', gap: 2, background: '#f3f4f6', borderRadius: 12, padding: 4, marginBottom: 10 }}>
        {PERIODS.map(([k, l]) => (
          <button key={k} onClick={() => { setPeriod(k); setLimit(25); }} style={tab(period === k)}>{l}</button>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 6, marginBottom: 16 }}>
        {METRICS.map(([k, l]) => (
          <button key={k} onClick={() => { setMetric(k); setLimit(25); }} style={chip(metric === k)}>{l}</button>
        ))}
      </div>

      {loading && !data ? <Spinner /> : error && !data ? <Empty title="Couldn't load the leaderboard" sub={error} /> : (
        <div style={{ opacity: loading ? 0.6 : 1, transition: 'opacity .15s' }}>
          {me && <Hero me={me} meta={meta} theme={theme} />}

          {!top.length ? (
            <div style={SURFACE}>
              <Empty icon={<Trophy size={34} />} title="No one on the board yet" sub="Be the first. Complete a delivery to claim the top spot!" />
            </div>
          ) : (
            <>
              <Podium top={podium} metric={metric} theme={theme} />
              {(rest.length > 0 || pinned) && (
                <div style={{ ...SURFACE, padding: 0, overflow: 'hidden' }}>
                  {rest.map((r) => <RankRow key={r.rank} r={r} metric={metric} theme={theme} />)}
                  {pinned && (
                    <>
                      <div style={{ textAlign: 'center', color: MUTED, letterSpacing: 4, fontSize: 14, padding: '2px 0', background: SOFT }}>•••</div>
                      <RankRow r={pinned} metric={metric} theme={theme} />
                    </>
                  )}
                </div>
              )}
              {meta.ranked > top.length && limit < 100 && (
                <div style={{ textAlign: 'center', marginTop: 12 }}>
                  <Btn ghost small color={theme.green} onClick={() => setLimit((l) => Math.min(100, l + 25))}>Show more riders</Btn>
                </div>
              )}
            </>
          )}

          {me?.badges && <Badges badges={me.badges} theme={theme} />}
          {meta && <HowItWorks scoring={meta.scoring} />}
        </div>
      )}
    </div>
  );
}