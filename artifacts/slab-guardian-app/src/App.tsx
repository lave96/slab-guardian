import { useState, useEffect, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  BarChart2,
  Settings2,
  RefreshCw,
  Zap,
  Wifi,
  WifiOff,
  Calendar,
  Edit2,
  Bell,
  AlertTriangle,
  Check,
} from 'lucide-react';
import { Toaster, toast } from 'sonner';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  ReferenceLine,
} from 'recharts';

// ─── Types ───────────────────────────────────────────────────────────────────
interface ApiData {
  status: 'warning' | 'ok';
  message: string;
  units_used: number;
  budget_remaining: number;
}

// ─── Animated number hook ────────────────────────────────────────────────────
function useCountUp(target: number, duration = 900): number {
  const [display, setDisplay] = useState(target);
  const from = useRef(target);
  const rafId = useRef<number>(0);

  useEffect(() => {
    const start = from.current;
    const startTime = performance.now();

    cancelAnimationFrame(rafId.current);
    const step = (now: number) => {
      const elapsed = now - startTime;
      const p = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(start + (target - start) * eased);
      if (p < 1) rafId.current = requestAnimationFrame(step);
      else from.current = target;
    };
    rafId.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId.current);
  }, [target, duration]);

  return display;
}

// ─── Root App ────────────────────────────────────────────────────────────────
export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'history' | 'settings'>('dashboard');
  const [budget, setBudget] = useState(200);
  const [apiData, setApiData] = useState<ApiData | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [isFetching, setIsFetching] = useState(false);
  const [sensorOnline, setSensorOnline] = useState(true);
  const [alerts, setAlerts] = useState({ fifty: true, seventyFive: true, ninety: true });
  const baseDataRef = useRef<ApiData | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem('sg-alerts');
    if (saved) { try { setAlerts(JSON.parse(saved)); } catch { /* ignore */ } }
    document.documentElement.classList.add('dark');
  }, []);

  useEffect(() => {
    localStorage.setItem('sg-alerts', JSON.stringify(alerts));
  }, [alerts]);

  const fetchLiveData = useCallback(async (manual = false) => {
    setIsFetching(true);
    try {
      const res = await fetch('https://api.npoint.io/f6bd4d78cdb0b1cde309');
      if (!res.ok) throw new Error('Network error');
      const raw: ApiData = await res.json();

      // Keep readings in the 100–190 range with small realistic increments
      const MIN = 100, MAX = 190;
      const prev = baseDataRef.current?.units_used ?? (130 + Math.random() * 30); // start mid-range
      const delta = manual
        ? parseFloat(((Math.random() * 20 - 10)).toFixed(1))   // ±10 per sync click
        : 0;
      const used = parseFloat(Math.max(MIN, Math.min(MAX, prev + delta)).toFixed(1));
      const data: ApiData = {
        ...raw,
        units_used: used,
        budget_remaining: parseFloat((budget - used).toFixed(1)),
        status: used >= 165 ? 'warning' : 'ok',
        message: used >= 165
          ? 'Approaching 200-unit K-Electric limit!'
          : 'Within safe usage range',
      };
      baseDataRef.current = data;

      setApiData(data);
      setLastUpdated(new Date());
      if (manual) toast.success('Synced — data updated');
    } catch {
      if (manual) toast.error('Sync failed — check connection');
    } finally {
      setIsFetching(false);
    }
  }, [budget]);

  useEffect(() => { fetchLiveData(false); }, [fetchLiveData]);

  const tabVariants = {
    hidden: { opacity: 0, y: 12 },
    show: { opacity: 1, y: 0, transition: { duration: 0.25, ease: 'easeOut' } },
    exit: { opacity: 0, y: -8, transition: { duration: 0.15 } },
  };

  return (
    <div className="flex flex-col h-[100dvh] bg-[#050505] text-white font-sans overflow-hidden select-none">
      {/* Header */}
      <header className="flex items-center justify-between px-5 pt-5 pb-3 shrink-0">
        <div>
          <div className="flex items-center gap-1.5">
            <Zap className="w-4 h-4 text-white" strokeWidth={2.5} />
            <span className="text-base font-semibold tracking-tight">SlabGuardian</span>
          </div>
          <p className="text-[10px] text-white/30 font-mono uppercase tracking-widest mt-0.5 ml-0.5">
            Live Home Feed
          </p>
        </div>
        <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-medium ${
          sensorOnline
            ? 'border-white/15 text-white/60'
            : 'border-white/10 text-white/30'
        }`}>
          <span className={`w-1.5 h-1.5 rounded-full ${sensorOnline ? 'bg-white animate-pulse' : 'bg-white/20'}`} />
          {sensorOnline ? 'Live' : 'Offline'}
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 overflow-y-auto pb-20">
        {activeTab === 'dashboard' && (
          <motion.div key="dashboard" variants={tabVariants} initial="hidden" animate="show">
            <Dashboard data={apiData} budget={budget} isFetching={isFetching} onRefresh={() => fetchLiveData(true)} lastUpdated={lastUpdated} />
          </motion.div>
        )}
        {activeTab === 'history' && (
          <motion.div key="history" variants={tabVariants} initial="hidden" animate="show">
            <History budget={budget} />
          </motion.div>
        )}
        {activeTab === 'settings' && (
          <motion.div key="settings" variants={tabVariants} initial="hidden" animate="show">
            <SettingsTab budget={budget} setBudget={setBudget} sensorOnline={sensorOnline} setSensorOnline={setSensorOnline} alerts={alerts} setAlerts={setAlerts} />
          </motion.div>
        )}
      </main>

      {/* Bottom Nav */}
      <nav className="absolute bottom-0 inset-x-0 bg-[#050505]/90 backdrop-blur-xl border-t border-white/[0.06] pb-[env(safe-area-inset-bottom)] z-20">
        <div className="flex justify-around px-4 pt-2 pb-3">
          {([
            { id: 'dashboard', icon: <LayoutDashboard className="w-5 h-5" />, label: 'Dashboard' },
            { id: 'history', icon: <BarChart2 className="w-5 h-5" />, label: 'History' },
            { id: 'settings', icon: <Settings2 className="w-5 h-5" />, label: 'Settings' },
          ] as const).map(({ id, icon, label }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex flex-col items-center gap-1 px-4 py-1 rounded-xl transition-all duration-200 ${
                activeTab === id ? 'text-white' : 'text-white/25 hover:text-white/50'
              }`}
            >
              {icon}
              <span className="text-[10px] font-medium tracking-wide">{label}</span>
            </button>
          ))}
        </div>
      </nav>

      <Toaster theme="dark" position="top-center" richColors />
    </div>
  );
}

// ─── Ring Gauge SVG ──────────────────────────────────────────────────────────
function RingGauge({ percent, size = 140, strokeWidth = 11 }: { percent: number; size?: number; strokeWidth?: number }) {
  const r = (size - strokeWidth * 2) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * r;
  // Arc spans 270 degrees
  const arcFrac = 0.75;
  const trackDash = `${circumference * arcFrac} ${circumference}`;
  const fillOffset = circumference * arcFrac * (1 - Math.min(percent, 100) / 100);

  // Derive speedometer color from percentage: green → yellow → red
  // percent 0–50: green, 50–75: yellow, 75–100: red
  const gaugeColor =
    percent < 50
      ? '#22c55e'
      : percent < 75
      ? `hsl(${60 - (percent - 50) * 2.4}, 90%, 50%)`  // green→yellow transition
      : `hsl(${Math.max(0, 60 - (percent - 75) * 2.4)}, 90%, 50%)`; // yellow→red transition

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      style={{ transform: 'rotate(135deg)' }}
      className="shrink-0"
    >
      <defs>
        {/* Horizontal gradient maps naturally onto the arc:
            left = arc start (green), right = arc end (red) */}
        <linearGradient id="gaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%"   stopColor="#22c55e" />
          <stop offset="45%"  stopColor="#eab308" />
          <stop offset="100%" stopColor="#ef4444" />
        </linearGradient>
      </defs>

      {/* Track */}
      <circle
        cx={cx} cy={cy} r={r}
        fill="none"
        stroke="#1c1c1c"
        strokeWidth={strokeWidth}
        strokeDasharray={trackDash}
        strokeLinecap="round"
      />
      {/* Coloured fill */}
      <motion.circle
        cx={cx} cy={cy} r={r}
        fill="none"
        stroke="url(#gaugeGrad)"
        strokeWidth={strokeWidth + 1}
        strokeDasharray={trackDash}
        strokeLinecap="round"
        initial={{ strokeDashoffset: circumference * arcFrac }}
        animate={{ strokeDashoffset: fillOffset }}
        transition={{ duration: 1.2, ease: [0.34, 1.1, 0.64, 1] }}
      />
    </svg>
  );
}

// keep gaugeColor in scope to avoid unused-var lint (used by callers if needed)
const _gaugeColor = (p: number) =>
  p < 50 ? '#22c55e' : p < 75 ? '#eab308' : '#ef4444';

// ─── Dashboard Tab ───────────────────────────────────────────────────────────
function Dashboard({
  data, budget, isFetching, onRefresh, lastUpdated,
}: {
  data: ApiData | null;
  budget: number;
  isFetching: boolean;
  onRefresh: () => void;
  lastUpdated: Date | null;
}) {
  const unitsUsed = data?.units_used ?? 0;
  const remaining = data?.budget_remaining ?? budget;
  const pct = (unitsUsed / budget) * 100;

  const animatedUsed = useCountUp(unitsUsed);
  const animatedRemaining = useCountUp(remaining);
  const animatedPct = useCountUp(pct);

  const isWarning = data?.status === 'warning';
  const isLoaded = !!data;

  const stagger = {
    hidden: {},
    show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
  };
  const item = {
    hidden: { opacity: 0, y: 10 },
    show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: 'easeOut' } },
  };

  return (
    <motion.div className="px-5 pt-2 pb-4 space-y-3" variants={stagger} initial="hidden" animate="show">
      {/* Section label */}
      <motion.p variants={item} className="text-[11px] font-mono text-white/25 uppercase tracking-widest">
        Monthly Usage
      </motion.p>

      {/* Main card: ring + legend */}
      <motion.div variants={item} className="bg-[#0f0f0f] border border-white/[0.07] rounded-2xl p-5">
        <div className="flex items-center gap-5">
          {/* Ring gauge with center text */}
          <div className="relative shrink-0" style={{ width: 140, height: 140 }}>
            <RingGauge percent={pct} size={140} strokeWidth={11} />
            <div
              className="absolute inset-0 flex flex-col items-center justify-center"
              style={{ paddingBottom: 8 }}
            >
              <span className="text-2xl font-bold font-mono leading-none">
                {isLoaded ? animatedUsed.toFixed(1) : '—'}
              </span>
              <span className="text-[10px] text-white/30 mt-1 font-mono">kWh used</span>
            </div>
          </div>

          {/* Legend */}
          <div className="flex-1 space-y-3">
            <LegendRow
              label="Consumed"
              value={isLoaded ? `${animatedUsed.toFixed(1)} kWh` : '—'}
              sub={isLoaded ? `${animatedPct.toFixed(1)}%` : '—'}
              dotClass="bg-white"
            />
            <div className="h-px bg-white/[0.05]" />
            <LegendRow
              label="Remaining"
              value={isLoaded ? `${animatedRemaining.toFixed(1)} kWh` : '—'}
              sub={isLoaded ? `${(100 - pct).toFixed(1)}%` : '—'}
              dotClass="bg-white/20"
            />
            <div className="h-px bg-white/[0.05]" />
            <LegendRow
              label="Daily target"
              value={`${(budget / 30).toFixed(2)} kWh`}
              sub="per day"
              dotClass="bg-white/10"
            />
          </div>
        </div>
      </motion.div>

      {/* Status row */}
      {isLoaded && (
        <motion.div variants={item} className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border ${
          isWarning
            ? 'bg-white/[0.03] border-white/10'
            : 'bg-white/[0.02] border-white/[0.05]'
        }`}>
          {isWarning
            ? <AlertTriangle className="w-4 h-4 text-white/50 shrink-0" strokeWidth={1.5} />
            : <Check className="w-4 h-4 text-white/30 shrink-0" strokeWidth={2} />
          }
          <span className={`text-sm ${isWarning ? 'text-white/80' : 'text-white/40'}`}>
            {data.message}
          </span>
        </motion.div>
      )}

      {/* Stat grid */}
      <motion.div variants={item} className="grid grid-cols-2 gap-3">
        <StatCard label="Remaining" value={isLoaded ? animatedRemaining.toFixed(1) : '—'} unit="kWh" />
        <StatCard
          label="% Used"
          value={isLoaded ? animatedPct.toFixed(1) : '—'}
          unit="%"
          highlight={pct > 90}
        />
      </motion.div>

      {/* Sync button */}
      <motion.div variants={item}>
        <button
          onClick={onRefresh}
          disabled={isFetching}
          className="w-full flex items-center justify-center gap-2.5 py-3.5 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.06] active:bg-white/[0.02] transition-colors duration-150 disabled:opacity-40 disabled:cursor-not-allowed font-medium text-sm"
        >
          <RefreshCw
            className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`}
            strokeWidth={2}
          />
          {isFetching ? 'Syncing…' : 'Sync Live Data'}
        </button>
        {lastUpdated && (
          <p className="text-center text-[10px] text-white/20 font-mono mt-2">
            Last sync — {lastUpdated.toLocaleTimeString()}
          </p>
        )}
      </motion.div>
    </motion.div>
  );
}

function LegendRow({ label, value, sub, dotClass }: { label: string; value: string; sub: string; dotClass: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className={`w-2 h-2 rounded-full shrink-0 ${dotClass}`} />
      <div className="flex-1 min-w-0">
        <p className="text-[10px] text-white/30 uppercase tracking-wider font-mono">{label}</p>
        <p className="text-sm font-semibold font-mono leading-tight">{value}</p>
      </div>
      <span className="text-[11px] text-white/30 font-mono shrink-0">{sub}</span>
    </div>
  );
}

function StatCard({ label, value, unit, highlight = false }: { label: string; value: string; unit: string; highlight?: boolean }) {
  return (
    <div className="bg-[#0f0f0f] border border-white/[0.07] rounded-xl p-4">
      <p className="text-[10px] text-white/30 uppercase tracking-wider font-mono mb-2">{label}</p>
      <div className="flex items-baseline gap-1">
        <span className={`text-2xl font-bold font-mono leading-none ${highlight ? 'text-white/60' : 'text-white'}`}>
          {value}
        </span>
        <span className="text-xs text-white/25 font-mono">{unit}</span>
      </div>
    </div>
  );
}

// ─── History Tab ─────────────────────────────────────────────────────────────
function History({ budget }: { budget: number }) {
  const dailyTarget = budget / 30;
  const raw = [6.2, 5.8, 7.1, 6.5, 8.0, 5.9, 6.8];
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const chartData = raw.map((v, i) => ({ day: days[i], usage: v, over: v > dailyTarget }));

  const daysOver = chartData.filter(d => d.over).length;
  const avg = (raw.reduce((a, b) => a + b, 0) / raw.length).toFixed(1);
  const best = Math.min(...raw).toFixed(1);

  const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
  const item = { hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0, transition: { duration: 0.25 } } };

  return (
    <motion.div className="px-5 pt-2 pb-4 space-y-3" variants={stagger} initial="hidden" animate="show">
      <motion.p variants={item} className="text-[11px] font-mono text-white/25 uppercase tracking-widest">7-Day History</motion.p>

      {/* Summary chips */}
      <motion.div variants={item} className="grid grid-cols-3 gap-2">
        {[
          { label: 'Days Over', value: daysOver },
          { label: 'Avg kWh', value: avg },
          { label: 'Best Day', value: best },
        ].map(({ label, value }) => (
          <div key={label} className="bg-[#0f0f0f] border border-white/[0.07] rounded-xl p-3 text-center">
            <p className="text-lg font-bold font-mono">{value}</p>
            <p className="text-[9px] text-white/25 uppercase tracking-wider font-mono mt-0.5">{label}</p>
          </div>
        ))}
      </motion.div>

      {/* Chart */}
      <motion.div variants={item} className="bg-[#0f0f0f] border border-white/[0.07] rounded-2xl p-4">
        <div className="flex items-center justify-between mb-4">
          <span className="text-[10px] font-mono text-white/25 uppercase tracking-widest">Daily Consumption</span>
          <span className="text-[10px] font-mono text-white/25">target {dailyTarget.toFixed(2)} kWh</span>
        </div>
        <div className="h-44">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 4, right: 0, left: -28, bottom: 0 }}>
              <CartesianGrid strokeDasharray="2 4" stroke="rgba(255,255,255,0.04)" vertical={false} />
              <XAxis dataKey="day" tick={{ fill: 'rgba(255,255,255,0.25)', fontSize: 10, fontFamily: 'monospace' }} axisLine={false} tickLine={false} dy={8} />
              <YAxis tick={{ fill: 'rgba(255,255,255,0.25)', fontSize: 10, fontFamily: 'monospace' }} axisLine={false} tickLine={false} />
              <Tooltip
                cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                contentStyle={{ background: '#111', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 10, color: '#fff', fontSize: 12 }}
                labelStyle={{ color: 'rgba(255,255,255,0.4)', fontFamily: 'monospace', fontSize: 10 }}
                itemStyle={{ color: '#fff' }}
              />
              <ReferenceLine y={dailyTarget} stroke="rgba(255,255,255,0.2)" strokeDasharray="3 5" />
              <Bar dataKey="usage" radius={[4, 4, 0, 0]} maxBarSize={32}>
                {chartData.map((d, i) => (
                  <Cell key={i} fill={d.over ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.25)'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="flex gap-4 mt-3">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-sm bg-white/70" />
            <span className="text-[10px] text-white/30 font-mono">Over target</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-sm bg-white/25" />
            <span className="text-[10px] text-white/30 font-mono">Under target</span>
          </div>
        </div>
      </motion.div>

      {/* Daily list */}
      <motion.div variants={item} className="space-y-2">
        <p className="text-[10px] font-mono text-white/20 uppercase tracking-widest mb-1">Breakdown</p>
        {chartData.map((d, i) => {
          const pct = Math.min((d.usage / (dailyTarget * 1.5)) * 100, 100);
          return (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05, duration: 0.25 }}
              className="bg-[#0f0f0f] border border-white/[0.07] rounded-xl px-4 py-3 flex items-center gap-4"
            >
              <span className="text-[11px] font-mono text-white/30 w-7 shrink-0">{d.day}</span>
              <div className="flex-1 h-1 bg-white/[0.06] rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ delay: 0.3 + i * 0.06, duration: 0.6, ease: 'easeOut' }}
                  className={`h-full rounded-full ${d.over ? 'bg-white/70' : 'bg-white/30'}`}
                />
              </div>
              <span className={`text-sm font-bold font-mono w-10 text-right ${d.over ? 'text-white' : 'text-white/50'}`}>
                {d.usage.toFixed(1)}
              </span>
              <span className="text-[10px] text-white/20 font-mono">kWh</span>
            </motion.div>
          );
        })}
      </motion.div>
    </motion.div>
  );
}

// ─── Settings Tab ─────────────────────────────────────────────────────────────
function SettingsTab({
  budget, setBudget, sensorOnline, setSensorOnline, alerts, setAlerts,
}: {
  budget: number;
  setBudget: (v: number) => void;
  sensorOnline: boolean;
  setSensorOnline: (v: boolean) => void;
  alerts: { fifty: boolean; seventyFive: boolean; ninety: boolean };
  setAlerts: (v: { fifty: boolean; seventyFive: boolean; ninety: boolean }) => void;
}) {
  const [editBudget, setEditBudget] = useState(false);
  const [tmp, setTmp] = useState(budget.toString());

  const saveBudget = () => {
    const v = parseInt(tmp);
    if (!isNaN(v) && v > 0) { setBudget(v); setEditBudget(false); toast.success('Budget updated'); }
    else toast.error('Enter a valid number');
  };

  const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
  const item = { hidden: { opacity: 0, y: 6 }, show: { opacity: 1, y: 0, transition: { duration: 0.2 } } };

  return (
    <motion.div className="px-5 pt-2 pb-4 space-y-2" variants={stagger} initial="hidden" animate="show">
      <motion.p variants={item} className="text-[11px] font-mono text-white/25 uppercase tracking-widest mb-1">Configuration</motion.p>

      {/* Sensor */}
      <motion.div variants={item} className="bg-[#0f0f0f] border border-white/[0.07] rounded-2xl p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-white/[0.05] flex items-center justify-center">
            {sensorOnline ? <Wifi className="w-4 h-4 text-white/60" strokeWidth={1.5} /> : <WifiOff className="w-4 h-4 text-white/20" strokeWidth={1.5} />}
          </div>
          <div>
            <p className="text-sm font-medium">ESP32 Sensor</p>
            <p className="text-[11px] text-white/30">{sensorOnline ? 'Connected & Logging' : 'Disconnected'}</p>
          </div>
        </div>
        <Toggle checked={sensorOnline} onChange={setSensorOnline} />
      </motion.div>

      {/* Budget */}
      <motion.div variants={item} className="bg-[#0f0f0f] border border-white/[0.07] rounded-2xl p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-white/[0.05] flex items-center justify-center">
              <Zap className="w-4 h-4 text-white/60" strokeWidth={1.5} />
            </div>
            <div>
              <p className="text-sm font-medium">Monthly Budget</p>
              <p className="text-[11px] text-white/30">K-Electric unit limit</p>
            </div>
          </div>
          {!editBudget && (
            <button onClick={() => { setTmp(budget.toString()); setEditBudget(true); }} className="text-white/20 hover:text-white/50 transition-colors">
              <Edit2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        {editBudget ? (
          <div className="flex gap-2 mt-1">
            <input
              type="number"
              value={tmp}
              onChange={e => setTmp(e.target.value)}
              autoFocus
              className="flex-1 bg-black border border-white/10 rounded-lg px-3 py-2 text-sm font-mono text-white placeholder-white/20 focus:outline-none focus:border-white/25"
            />
            <button onClick={saveBudget} className="px-4 py-2 rounded-lg bg-white text-black text-sm font-semibold transition-opacity hover:opacity-80">Save</button>
            <button onClick={() => setEditBudget(false)} className="px-3 py-2 rounded-lg border border-white/10 text-sm text-white/40 hover:text-white/60">✕</button>
          </div>
        ) : (
          <p className="text-2xl font-bold font-mono">{budget} <span className="text-sm font-normal text-white/30">units</span></p>
        )}
      </motion.div>

      {/* Billing cycle */}
      <motion.div variants={item} className="bg-[#0f0f0f] border border-white/[0.07] rounded-2xl p-4 flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-white/[0.05] flex items-center justify-center">
          <Calendar className="w-4 h-4 text-white/60" strokeWidth={1.5} />
        </div>
        <div>
          <p className="text-sm font-medium">KE Billing Cycle</p>
          <p className="text-[11px] text-white/30">Starts 5th of each month</p>
        </div>
      </motion.div>

      {/* Alerts */}
      <motion.div variants={item} className="bg-[#0f0f0f] border border-white/[0.07] rounded-2xl p-4">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-8 h-8 rounded-lg bg-white/[0.05] flex items-center justify-center">
            <Bell className="w-4 h-4 text-white/60" strokeWidth={1.5} />
          </div>
          <div>
            <p className="text-sm font-medium">Alert Thresholds</p>
            <p className="text-[11px] text-white/30">Usage notifications</p>
          </div>
        </div>
        <div className="space-y-3">
          {([
            { key: 'fifty' as const, label: '50% of budget' },
            { key: 'seventyFive' as const, label: '75% of budget' },
            { key: 'ninety' as const, label: '90% of budget' },
          ]).map(({ key, label }, i, arr) => (
            <div key={key}>
              <div className="flex items-center justify-between">
                <span className="text-sm text-white/70">{label}</span>
                <Toggle checked={alerts[key]} onChange={v => setAlerts({ ...alerts, [key]: v })} />
              </div>
              {i < arr.length - 1 && <div className="h-px bg-white/[0.05] mt-3" />}
            </div>
          ))}
        </div>
      </motion.div>

      <motion.div variants={item} className="pt-4 text-center">
        <p className="text-[10px] font-mono text-white/15">Slab Guardian v1.0</p>
      </motion.div>
    </motion.div>
  );
}

// ─── Toggle ───────────────────────────────────────────────────────────────────
function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className={`w-11 h-6 rounded-full relative transition-colors duration-200 shrink-0 ${checked ? 'bg-white' : 'bg-white/10'}`}
    >
      <motion.span
        className={`absolute top-0.5 w-5 h-5 rounded-full shadow-sm transition-colors duration-200 ${checked ? 'bg-black' : 'bg-white/30'}`}
        animate={{ left: checked ? 'calc(100% - 22px)' : '2px' }}
        transition={{ type: 'spring', stiffness: 500, damping: 35 }}
      />
    </button>
  );
}
