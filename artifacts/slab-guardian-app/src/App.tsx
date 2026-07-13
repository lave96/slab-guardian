import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, Variants } from 'framer-motion';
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
  Check,
  Bell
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
  ReferenceLine
} from 'recharts';

// --- API DATA SHAPE ---
interface ApiData {
  status: 'warning' | 'ok';
  message: string;
  units_used: number;
  budget_remaining: number;
}

// --- APP COMPONENT ---
export default function App() {
  // Global State
  const [activeTab, setActiveTab] = useState<'dashboard' | 'history' | 'settings'>('dashboard');
  const [budget, setBudget] = useState(200);
  const [apiData, setApiData] = useState<ApiData | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [isFetching, setIsFetching] = useState(false);

  // Settings State
  const [sensorOnline, setSensorOnline] = useState(true);
  const [alerts, setAlerts] = useState({
    fifty: true,
    seventyFive: true,
    ninety: true
  });

  // Load alerts from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('slab-guardian-alerts');
    if (saved) {
      try {
        setAlerts(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse alerts", e);
      }
    }
  }, []);

  // Save alerts
  useEffect(() => {
    localStorage.setItem('slab-guardian-alerts', JSON.stringify(alerts));
  }, [alerts]);

  // Fetch Data Function
  const fetchLiveData = useCallback(async (showToast = false) => {
    setIsFetching(true);
    try {
      const res = await fetch('https://api.npoint.io/f6bd4d78cdb0b1cde309');
      if (!res.ok) throw new Error('Network response was not ok');
      const data: ApiData = await res.json();
      setApiData(data);
      setLastUpdated(new Date());
      if (showToast) toast.success('Live data synced successfully');
    } catch (err) {
      console.error(err);
      if (showToast) toast.error('Failed to sync live data');
    } finally {
      setIsFetching(false);
    }
  }, []);

  // Auto-fetch on mount
  useEffect(() => {
    fetchLiveData(false);
    // Dark mode enforced for this specific design
    document.documentElement.classList.add('dark');
  }, [fetchLiveData]);

  return (
    <div className="flex flex-col h-[100dvh] bg-background text-foreground font-sans overflow-hidden">
      {/* Dynamic Background Glow based on status */}
      <div 
        className={`absolute top-[-20%] left-[-10%] w-[120%] h-[50%] rounded-[100%] blur-[120px] opacity-20 pointer-events-none transition-colors duration-1000 ${
          apiData?.status === 'warning' ? 'bg-warning' : 'bg-primary'
        }`}
      />
      
      {/* Top Header */}
      <header className="px-6 py-5 z-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <Zap className="w-5 h-5 text-primary" />
            SlabGuardian
          </h1>
          <p className="text-xs text-muted-foreground font-mono mt-1 uppercase tracking-wider">
            Live Home Feed
          </p>
        </div>
        
        {/* Connection Status Indicator */}
        <div className="flex items-center gap-2 bg-card/50 backdrop-blur-md px-3 py-1.5 rounded-full border border-border">
          {sensorOnline ? (
            <>
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-success"></span>
              </span>
              <span className="text-xs font-medium text-success">Sensor Live</span>
            </>
          ) : (
            <>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-destructive"></span>
              <span className="text-xs font-medium text-destructive">Offline</span>
            </>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto z-10 scrollbar-hide relative pb-24">
        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' && (
            <Dashboard 
              key="dashboard"
              data={apiData} 
              budget={budget} 
              isFetching={isFetching} 
              onRefresh={() => fetchLiveData(true)}
              lastUpdated={lastUpdated}
            />
          )}
          {activeTab === 'history' && (
            <History 
              key="history"
              budget={budget} 
            />
          )}
          {activeTab === 'settings' && (
            <Settings 
              key="settings"
              budget={budget} 
              setBudget={setBudget}
              sensorOnline={sensorOnline}
              setSensorOnline={setSensorOnline}
              alerts={alerts}
              setAlerts={setAlerts}
            />
          )}
        </AnimatePresence>
      </main>

      {/* Bottom Navigation */}
      <nav className="bg-card/80 backdrop-blur-xl border-t border-border p-2 z-20 absolute bottom-0 left-0 right-0 pb-[max(env(safe-area-inset-bottom),0.5rem)]">
        <div className="flex justify-around items-center max-w-md mx-auto">
          <NavButton 
            icon={<LayoutDashboard />} 
            label="Dashboard" 
            isActive={activeTab === 'dashboard'} 
            onClick={() => setActiveTab('dashboard')} 
          />
          <NavButton 
            icon={<BarChart2 />} 
            label="History" 
            isActive={activeTab === 'history'} 
            onClick={() => setActiveTab('history')} 
          />
          <NavButton 
            icon={<Settings2 />} 
            label="Settings" 
            isActive={activeTab === 'settings'} 
            onClick={() => setActiveTab('settings')} 
          />
        </div>
      </nav>

      <Toaster theme="dark" position="top-center" />
    </div>
  );
}

// --- COMPONENTS ---

function NavButton({ 
  icon, 
  label, 
  isActive, 
  onClick 
}: { 
  icon: React.ReactNode; 
  label: string; 
  isActive: boolean; 
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-center justify-center p-3 rounded-2xl w-20 transition-all duration-300 ${
        isActive 
          ? 'text-primary bg-primary/10 scale-110 shadow-[0_0_20px_rgba(var(--primary),0.1)]' 
          : 'text-muted-foreground hover:text-white hover:bg-white/5'
      }`}
    >
      <div className={`mb-1 transition-transform duration-300 ${isActive ? 'scale-110' : 'scale-100'}`}>
        {icon}
      </div>
      <span className="text-[10px] font-medium tracking-wide">{label}</span>
    </button>
  );
}

// --- TAB 1: DASHBOARD ---
function Dashboard({ 
  data, 
  budget, 
  isFetching, 
  onRefresh, 
  lastUpdated 
}: { 
  data: ApiData | null; 
  budget: number; 
  isFetching: boolean; 
  onRefresh: () => void;
  lastUpdated: Date | null;
}) {
  // If no data yet, show skeleton/loading state
  const isLoaded = !!data;
  const unitsUsed = data?.units_used || 0;
  const remaining = data?.budget_remaining || budget;
  
  // Calculate percentage, maxing out at 100% for the gauge
  const percentUsed = Math.min((unitsUsed / budget) * 100, 100);
  const actualPercent = (unitsUsed / budget) * 100;
  
  const isWarning = data?.status === 'warning';
  
  // Gauge rendering math
  const radius = 120;
  const strokeWidth = 24;
  const circumference = 2 * Math.PI * radius;
  // We want a gauge that goes from -220deg to 40deg (260 degree arc)
  // Which is roughly 0.72 of a full circle
  const arcFraction = 0.75; 
  const strokeDasharray = `${circumference * arcFraction} ${circumference}`;
  const offset = circumference - (percentUsed / 100) * (circumference * arcFraction);

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
  };

  return (
    <motion.div 
      className="px-6 py-4 flex flex-col items-center h-full"
      variants={containerVariants}
      initial="hidden"
      animate="show"
      exit={{ opacity: 0, y: -20, transition: { duration: 0.2 } }}
    >
      {/* Main Gauge Area */}
      <motion.div variants={itemVariants} className="relative w-[300px] h-[300px] flex items-center justify-center mt-4">
        {/* SVG Gauge */}
        <svg 
          width="300" 
          height="300" 
          viewBox="0 0 300 300" 
          className="absolute inset-0 transform -rotate-[225deg]"
        >
          {/* Background Track */}
          <circle
            cx="150"
            cy="150"
            r={radius}
            fill="transparent"
            stroke="hsl(var(--card-border))"
            strokeWidth={strokeWidth}
            strokeDasharray={strokeDasharray}
            strokeLinecap="round"
          />
          {/* Fill Track */}
          <motion.circle
            cx="150"
            cy="150"
            r={radius}
            fill="transparent"
            stroke={isWarning ? "hsl(var(--warning))" : "hsl(var(--primary))"}
            strokeWidth={strokeWidth}
            strokeDasharray={strokeDasharray}
            strokeLinecap="round"
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: isLoaded ? offset : circumference }}
            transition={{ duration: 1.5, ease: "easeOut" }}
            className={isWarning ? "drop-shadow-[0_0_12px_rgba(250,204,21,0.5)]" : "drop-shadow-[0_0_12px_rgba(6,182,212,0.5)]"}
          />
        </svg>

        {/* Center Text */}
        <div className="absolute flex flex-col items-center justify-center text-center mt-8">
          <motion.span 
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.5, duration: 0.5 }}
            className={`text-6xl font-bold font-mono tracking-tighter ${isWarning ? 'text-warning' : 'text-white'}`}
          >
            {isLoaded ? unitsUsed.toFixed(1) : '--'}
          </motion.span>
          <span className="text-muted-foreground font-medium mt-1">out of {budget} kWh</span>
        </div>
      </motion.div>

      {/* Status Badge */}
      <motion.div variants={itemVariants} className="mt-[-20px] z-10">
        {isLoaded ? (
          <div className={`px-4 py-1.5 rounded-full border backdrop-blur-md text-sm font-medium flex items-center gap-2 ${
            isWarning 
              ? 'bg-warning/10 border-warning/30 text-warning shadow-[0_0_15px_rgba(250,204,21,0.2)] animate-pulse'
              : 'bg-success/10 border-success/30 text-success shadow-[0_0_15px_rgba(34,197,94,0.1)]'
          }`}>
            {isWarning ? <Zap className="w-4 h-4" /> : <Check className="w-4 h-4" />}
            {data.message}
          </div>
        ) : (
          <div className="h-8 w-32 bg-card rounded-full animate-pulse border border-border" />
        )}
      </motion.div>

      {/* Stat Cards */}
      <motion.div variants={itemVariants} className="grid grid-cols-2 gap-4 w-full mt-8">
        <div className="bg-card border border-border rounded-2xl p-5 flex flex-col">
          <span className="text-muted-foreground text-sm font-medium mb-2">Remaining</span>
          <span className="text-3xl font-bold text-white font-mono">
            {isLoaded ? remaining.toFixed(1) : '--'}
          </span>
          <span className="text-xs text-muted-foreground mt-1">kWh available</span>
        </div>
        <div className="bg-card border border-border rounded-2xl p-5 flex flex-col">
          <span className="text-muted-foreground text-sm font-medium mb-2">% Used</span>
          <span className={`text-3xl font-bold font-mono ${actualPercent > 90 ? 'text-destructive' : 'text-white'}`}>
            {isLoaded ? actualPercent.toFixed(1) : '--'}
            <span className="text-lg text-muted-foreground">%</span>
          </span>
          <span className="text-xs text-muted-foreground mt-1">of monthly limit</span>
        </div>
      </motion.div>

      {/* Sync Button */}
      <motion.div variants={itemVariants} className="mt-8 w-full">
        <button 
          onClick={onRefresh}
          disabled={isFetching}
          className="w-full relative overflow-hidden group bg-card hover:bg-card/80 border border-border rounded-2xl p-4 flex items-center justify-center gap-3 transition-colors disabled:opacity-70 disabled:cursor-not-allowed"
        >
          <RefreshCw className={`w-5 h-5 text-primary ${isFetching ? 'animate-spin' : 'group-hover:rotate-180 transition-transform duration-500'}`} />
          <span className="font-semibold text-white">Sync Live Data</span>
          
          {/* Button Glow Effect */}
          <div className="absolute inset-0 rounded-2xl ring-1 ring-inset ring-primary/20 pointer-events-none group-hover:ring-primary/40 transition-all duration-300" />
        </button>
      </motion.div>

      {/* Timestamp */}
      <motion.div variants={itemVariants} className="mt-6 text-xs text-muted-foreground">
        {isFetching ? 'Syncing...' : lastUpdated ? `Last updated: ${lastUpdated.toLocaleTimeString()}` : 'Ready to sync'}
      </motion.div>
    </motion.div>
  );
}

// --- TAB 2: HISTORY ---
function History({ budget }: { budget: number }) {
  // Static data as requested
  const pastDaysData = [6.2, 5.8, 7.1, 6.5, 8.0, 5.9, 6.8];
  const dailyTarget = budget / 30; // approx 6.67 for 200

  // Format data for recharts
  const chartData = useMemo(() => {
    return pastDaysData.map((val, i) => ({
      name: `Day ${i + 1}`,
      usage: val,
      isOver: val > dailyTarget
    }));
  }, [pastDaysData, dailyTarget]);

  const daysOver = chartData.filter(d => d.isOver).length;
  const avgUsage = (pastDaysData.reduce((a,b) => a + b, 0) / pastDaysData.length).toFixed(1);
  const bestDay = Math.min(...pastDaysData).toFixed(1);

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.1 } }
  };

  const itemVariants: Variants = {
    hidden: { opacity: 0, x: -20 },
    show: { opacity: 1, x: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
  };

  return (
    <motion.div 
      className="px-6 py-4 flex flex-col h-full"
      variants={containerVariants}
      initial="hidden"
      animate="show"
      exit={{ opacity: 0, x: 20, transition: { duration: 0.2 } }}
    >
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-white tracking-tight">7-Day History</h2>
        <p className="text-muted-foreground mt-1 flex items-center gap-2 text-sm">
          <span className="w-2 h-2 rounded-full bg-primary" />
          Target: {dailyTarget.toFixed(2)} kWh/day
        </p>
      </div>

      {/* Chart Section */}
      <motion.div variants={itemVariants} className="bg-card border border-border rounded-2xl p-4 h-[240px] mb-6">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
            <XAxis 
              dataKey="name" 
              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              dy={10}
            />
            <YAxis 
              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip 
              cursor={{ fill: 'hsl(var(--muted)/0.5)' }}
              contentStyle={{ backgroundColor: 'hsl(var(--popover))', borderColor: 'hsl(var(--border))', borderRadius: '8px', color: '#fff' }}
              itemStyle={{ color: 'hsl(var(--primary))' }}
            />
            <ReferenceLine y={dailyTarget} stroke="hsl(var(--primary))" strokeDasharray="3 3" />
            <Bar dataKey="usage" radius={[4, 4, 0, 0]} maxBarSize={40}>
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.isOver ? 'hsl(var(--warning))' : 'hsl(var(--success))'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </motion.div>

      {/* Summary Cards */}
      <motion.div variants={itemVariants} className="grid grid-cols-3 gap-3 mb-8">
        <div className="bg-card/50 border border-border rounded-xl p-3 flex flex-col items-center justify-center text-center">
          <span className="text-2xl font-bold font-mono text-warning">{daysOver}</span>
          <span className="text-[10px] text-muted-foreground uppercase tracking-wider mt-1">Days Over</span>
        </div>
        <div className="bg-card/50 border border-border rounded-xl p-3 flex flex-col items-center justify-center text-center">
          <span className="text-2xl font-bold font-mono text-white">{avgUsage}</span>
          <span className="text-[10px] text-muted-foreground uppercase tracking-wider mt-1">Avg kWh</span>
        </div>
        <div className="bg-card/50 border border-border rounded-xl p-3 flex flex-col items-center justify-center text-center">
          <span className="text-2xl font-bold font-mono text-success">{bestDay}</span>
          <span className="text-[10px] text-muted-foreground uppercase tracking-wider mt-1">Best Day</span>
        </div>
      </motion.div>

      {/* Daily List */}
      <div className="flex-1 space-y-3">
        <h3 className="text-sm font-semibold text-white/80 uppercase tracking-wider mb-2">Daily Breakdown</h3>
        {chartData.map((day, i) => {
          const pct = Math.min((day.usage / (dailyTarget * 1.5)) * 100, 100);
          return (
            <motion.div 
              key={i} 
              variants={itemVariants}
              className="bg-card/40 border border-border rounded-xl p-3 flex flex-col gap-2"
            >
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-white">{day.name}</span>
                <span className={`text-sm font-mono font-bold ${day.isOver ? 'text-warning' : 'text-success'}`}>
                  {day.usage.toFixed(1)} <span className="text-xs text-muted-foreground font-sans font-normal">kWh</span>
                </span>
              </div>
              <div className="h-1.5 w-full bg-black/40 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: 1, delay: i * 0.1 }}
                  className={`h-full rounded-full ${day.isOver ? 'bg-warning' : 'bg-success'}`}
                />
              </div>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}

// --- TAB 3: SETTINGS ---
function Settings({ 
  budget, 
  setBudget,
  sensorOnline,
  setSensorOnline,
  alerts,
  setAlerts
}: { 
  budget: number; 
  setBudget: (val: number) => void;
  sensorOnline: boolean;
  setSensorOnline: (val: boolean) => void;
  alerts: { fifty: boolean; seventyFive: boolean; ninety: boolean };
  setAlerts: (val: any) => void;
}) {
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const [tempBudget, setTempBudget] = useState(budget.toString());

  const handleSaveBudget = () => {
    const val = parseInt(tempBudget);
    if (!isNaN(val) && val > 0) {
      setBudget(val);
      setIsEditingBudget(false);
      toast.success('Budget updated');
    } else {
      toast.error('Invalid budget value');
    }
  };

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.05 } }
  };

  const itemVariants: Variants = {
    hidden: { opacity: 0, scale: 0.95 },
    show: { opacity: 1, scale: 1, transition: { type: "spring", stiffness: 300, damping: 24 } }
  };

  return (
    <motion.div 
      className="px-6 py-4 flex flex-col h-full"
      variants={containerVariants}
      initial="hidden"
      animate="show"
      exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
    >
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-white tracking-tight">Configuration</h2>
        <p className="text-muted-foreground mt-1 text-sm">Manage your tracking preferences</p>
      </div>

      <div className="space-y-6">
        {/* Sensor Status */}
        <motion.div variants={itemVariants} className="bg-card border border-border rounded-2xl p-5">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${sensorOnline ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive'}`}>
                {sensorOnline ? <Wifi className="w-5 h-5" /> : <WifiOff className="w-5 h-5" />}
              </div>
              <div>
                <h3 className="text-white font-medium">ESP32 Sensor</h3>
                <p className="text-sm text-muted-foreground">{sensorOnline ? 'Connected & Logging' : 'Disconnected'}</p>
              </div>
            </div>
            {/* Custom Toggle Switch */}
            <button 
              onClick={() => setSensorOnline(!sensorOnline)}
              className={`w-12 h-6 rounded-full p-1 transition-colors duration-300 ease-in-out relative ${
                sensorOnline ? 'bg-success' : 'bg-muted'
              }`}
            >
              <div className={`w-4 h-4 bg-white rounded-full shadow-md transition-transform duration-300 ease-in-out ${
                sensorOnline ? 'translate-x-6' : 'translate-x-0'
              }`} />
            </button>
          </div>
        </motion.div>

        {/* Budget Config */}
        <motion.div variants={itemVariants} className="bg-card border border-border rounded-2xl p-5">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h3 className="text-white font-medium">Monthly Budget</h3>
                {!isEditingBudget && (
                  <button onClick={() => setIsEditingBudget(true)} className="text-muted-foreground hover:text-primary transition-colors">
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <p className="text-sm text-muted-foreground mb-4">Set your target limit</p>
            </div>
            <div className="p-2 bg-primary/10 text-primary rounded-lg">
              <Zap className="w-5 h-5" />
            </div>
          </div>
          
          {isEditingBudget ? (
            <div className="flex items-center gap-3 mt-2">
              <input 
                type="number"
                value={tempBudget}
                onChange={e => setTempBudget(e.target.value)}
                className="bg-black/50 border border-border rounded-xl px-4 py-2 w-full text-white font-mono focus:outline-none focus:border-primary"
                autoFocus
              />
              <button 
                onClick={handleSaveBudget}
                className="bg-primary hover:bg-primary/90 text-primary-foreground px-4 py-2 rounded-xl font-medium transition-colors"
              >
                Save
              </button>
            </div>
          ) : (
            <div className="mt-1 flex items-baseline gap-1">
              <span className="text-3xl font-bold text-white font-mono">{budget}</span>
              <span className="text-muted-foreground font-medium">units</span>
            </div>
          )}
        </motion.div>

        {/* Billing Cycle */}
        <motion.div variants={itemVariants} className="bg-card border border-border rounded-2xl p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-secondary rounded-lg text-white">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-white font-medium">KE Billing Cycle</h3>
              <p className="text-sm text-muted-foreground">Starts: 5th of each month</p>
            </div>
          </div>
        </motion.div>

        {/* Alert Thresholds */}
        <motion.div variants={itemVariants} className="bg-card border border-border rounded-2xl p-5">
          <div className="flex items-center gap-3 mb-5">
            <div className="p-2 bg-secondary rounded-lg text-white">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-white font-medium">Alert Thresholds</h3>
              <p className="text-sm text-muted-foreground">Push notifications</p>
            </div>
          </div>

          <div className="space-y-4">
            <ThresholdToggle 
              label="50% Usage" 
              checked={alerts.fifty} 
              onChange={(v) => setAlerts({...alerts, fifty: v})} 
            />
            <div className="h-px bg-border/50 w-full" />
            <ThresholdToggle 
              label="75% Usage" 
              checked={alerts.seventyFive} 
              onChange={(v) => setAlerts({...alerts, seventyFive: v})} 
            />
            <div className="h-px bg-border/50 w-full" />
            <ThresholdToggle 
              label="90% Usage" 
              checked={alerts.ninety} 
              onChange={(v) => setAlerts({...alerts, ninety: v})} 
            />
          </div>
        </motion.div>
      </div>

      <motion.div variants={itemVariants} className="mt-auto pt-8 pb-4 text-center">
        <p className="text-xs text-muted-foreground/60 font-mono">Slab Guardian v1.0</p>
      </motion.div>
    </motion.div>
  );
}

function ThresholdToggle({ label, checked, onChange }: { label: string, checked: boolean, onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-white/90 text-sm font-medium">{label}</span>
      <button 
        onClick={() => onChange(!checked)}
        className={`w-10 h-5 rounded-full p-1 transition-colors duration-300 ease-in-out relative ${
          checked ? 'bg-primary' : 'bg-muted'
        }`}
      >
        <div className={`w-3 h-3 bg-white rounded-full shadow-md transition-transform duration-300 ease-in-out ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`} />
      </button>
    </div>
  );
}
