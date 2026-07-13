import React, { useState } from 'react';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');

  return (
    <div style={{ backgroundColor: '#1a1a1a', color: 'white', height: '100vh', display: 'flex', flexDirection: 'column', fontFamily: 'system-ui, sans-serif' }}>
      {/* Top Header */}
      <div style={{ backgroundColor: '#000', padding: '20px', textAlign: 'center', fontSize: '20px', fontWeight: 'bold' }}>
        Slab Guardian - Live Prototype
      </div>

      {/* Main Content Area */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '20px', display: 'flex', flexDirection: 'column' }}>
        {activeTab === 'dashboard' && <Dashboard />}
        {activeTab === 'history' && <History />}
        {activeTab === 'settings' && <Settings />}
      </div>

      {/* Bottom Navigation */}
      <div style={{ display: 'flex', backgroundColor: '#000', padding: '15px 0', borderTop: '1px solid #333' }}>
        <NavButton label="Dashboard" icon="📊" active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} />
        <NavButton label="History" icon="📅" active={activeTab === 'history'} onClick={() => setActiveTab('history')} />
        <NavButton label="Settings" icon="⚙️" active={activeTab === 'settings'} onClick={() => setActiveTab('settings')} />
      </div>
    </div>
  );
}

function NavButton({ label, icon, active, onClick }: { label: string; icon: string; active: boolean; onClick: () => void }) {
  return (
    <div onClick={onClick} style={{ flex: 1, textAlign: 'center', color: active ? '#3b82f6' : '#888', cursor: 'pointer' }}>
      <div style={{ fontSize: '24px' }}>{icon}</div>
      <div style={{ fontSize: '12px', marginTop: '4px' }}>{label}</div>
    </div>
  );
}

// --- PAGE 1: DASHBOARD ---
function Dashboard() {
  const [data, setData] = useState({
    unitsUsed: '--',
    unitsRemaining: '--',
    message: 'Waiting for hardware feed...',
    color: '#555'
  });
  const [loading, setLoading] = useState(false);

  // YOUR REPLIT API URL
  const apiUrl = "https://c252e49f-63e9-45af-8bcb-50e8bea52c0e-00-16l0co9k6yp8t.janeway.replit.dev/api/energy";

  const fetchData = async () => {
    setLoading(true);
    setData(prev => ({ ...prev, message: 'Connecting to Cloud...' }));
    
    try {
      const response = await fetch(apiUrl);
      const result = await response.json();
      setData({
        unitsUsed: result.units_used,
        unitsRemaining: result.budget_remaining,
        message: result.message,
        color: result.status === 'warning' ? '#f59e0b' : '#22c55e' // Orange or Green
      });
    } catch (error) {
      setData(prev => ({ ...prev, message: 'Error: Check Backend Server' }));
    }
    setLoading(false);
  };

  return (
    <div style={{ textAlign: 'center', marginTop: '20px' }}>
      <p style={{ color: '#aaa', fontSize: '18px' }}>KE Billing Cycle Status</p>
      
      {/* Circle Gauge */}
      <div style={{
        margin: '40px auto', width: '220px', height: '220px', borderRadius: '50%',
        border: `15px solid ${data.color}`, display: 'flex', flexDirection: 'column',
        justifyContent: 'center', alignItems: 'center'
      }}>
        <h1 style={{ fontSize: '48px', margin: '0' }}>{data.unitsUsed}</h1>
        <p style={{ color: '#aaa', margin: '5px 0 0 0' }}>Units Used</p>
      </div>

      <h2 style={{ fontSize: '24px', margin: '10px 0' }}>Remaining: {data.unitsRemaining} kWh</h2>
      <p style={{ color: data.color, fontWeight: 'bold', fontSize: '16px' }}>{data.message}</p>

      <button 
        onClick={fetchData} 
        disabled={loading}
        style={{
          marginTop: '30px', padding: '15px 30px', fontSize: '16px', fontWeight: 'bold',
          backgroundColor: '#3b82f6', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer'
        }}>
        {loading ? 'Fetching...' : 'Fetch Live Sensor Data'}
      </button>
    </div>
  );
}

// --- PAGE 2: HISTORY ---
function History() {
  const pastDays = [6.2, 5.8, 7.1, 6.5, 8.0, 5.9, 6.8];

  return (
    <div>
      <h2 style={{ fontSize: '22px', borderBottom: '1px solid #333', paddingBottom: '10px' }}>7-Day History</h2>
      <p style={{ color: '#22c55e', marginBottom: '20px' }}>Target budget: 6.67 kWh/day</p>
      
      {pastDays.map((kwh, index) => {
        const overBudget = kwh > 6.67;
        return (
          <div key={index} style={{ 
            backgroundColor: '#2a2a2a', padding: '15px', borderRadius: '8px', 
            marginBottom: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '20px' }}>{overBudget ? '⚠️' : '✅'}</span>
              <span style={{ fontSize: '18px' }}>Day {index + 1}</span>
            </div>
            <span style={{ fontSize: '18px', color: overBudget ? '#f87171' : 'white' }}>{kwh} kWh</span>
          </div>
        );
      })}
    </div>
  );
}

// --- PAGE 3: SETTINGS ---
function Settings() {
  return (
    <div>
      <h2 style={{ fontSize: '22px', borderBottom: '1px solid #333', paddingBottom: '10px' }}>Device Configuration</h2>
      
      <div style={{ marginTop: '20px' }}>
        <h3 style={{ fontSize: '18px', margin: '0 0 5px 0' }}>KE Billing Start Date</h3>
        <p style={{ color: '#aaa', margin: '0 0 20px 0' }}>Currently set to: 5th of every month</p>

        <h3 style={{ fontSize: '18px', margin: '0 0 5px 0' }}>Alert Thresholds</h3>
        <p style={{ color: '#aaa', margin: '0 0 20px 0' }}>Push notifications at 50%, 75%, 90%</p>

        <h3 style={{ fontSize: '18px', margin: '0 0 5px 0' }}>ESP32 Sensor Status</h3>
        <p style={{ color: '#aaa', margin: '0 0 20px 0' }}>Status: Local logging active</p>
        
        <button style={{ 
          width: '100%', padding: '15px', backgroundColor: '#333', color: 'white', 
          border: 'none', borderRadius: '8px', fontSize: '16px', marginTop: '20px'
        }}>
          Edit Settings
        </button>
      </div>
    </div>
  );
}
