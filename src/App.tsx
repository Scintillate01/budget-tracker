import { useEffect, Suspense } from 'react';
import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflineIndicator } from './components/OfflineIndicator';
import { Onboarding } from './pages/Onboarding';
import { Dashboard } from './pages/Dashboard';
import { TransactionsPage } from './pages/Transactions';
import { DebtsPage } from './pages/Debts';
import { ReportsPage } from './pages/Reports';
import { AccountsPage } from './pages/Accounts';
import { SettingsPage } from './pages/Settings';
import { HouseholdPage } from './pages/Household';
import { useStore } from './store';

export default function App() {
  const { loaded, settings, load } = useStore();
  useEffect(() => { load(); }, []);

  if (!loaded) return (
    <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f6f7fb' }}>
      <div style={{ textAlign: 'center' }}><div style={{ fontSize: 36, fontWeight: 700, color: '#1f2d2a', letterSpacing: -1 }}>Budget & Debt</div><div style={{ color: '#6b7285', marginTop: 6 }}>Loading your data...</div></div>
    </div>
  );

  if (!settings?.onboardingComplete) return <Onboarding />;

  return (
    <BrowserRouter>
      <OfflineIndicator />
      <div className="app-shell">
        <aside className="sidebar">
          <div className="brand">
            <div className="brand-mark">B</div>
            <div>
              <div className="brand-name">Budget & Debt</div>
              <div className="brand-sub">Private · Local-first</div>
            </div>
          </div>
          <div className="nav-section">Track</div>
          <NavLink to="/" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} end>
            <span className="nav-icon" aria-hidden="true">▮</span> Dashboard
          </NavLink>
          <NavLink to="/transactions" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <span className="nav-icon" aria-hidden="true">⎋</span> Transactions
          </NavLink>
          <NavLink to="/debts" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <span className="nav-icon" aria-hidden="true">⚖</span> Debts
          </NavLink>
          <NavLink to="/reports" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <span className="nav-icon" aria-hidden="true">📊</span> Reports
          </NavLink>
          <div className="nav-section">People</div>
          <NavLink to="/household" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <span className="nav-icon" aria-hidden="true">👥</span> Household
          </NavLink>
          <div className="nav-section">Settings</div>
          <NavLink to="/settings" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <span className="nav-icon" aria-hidden="true">⚙</span> Settings
          </NavLink>
          <div className="sidebar-footer">
            <div style={{ fontWeight: 700, color: '#3e4652', marginBottom: 4 }}>{settings?.baseCurrency || 'USD'}</div>
            <div style={{ fontSize: 11 }}>Local-only · No cloud</div>
          </div>
        </aside>
        <main className="main">
          <ErrorBoundary>
            <Suspense fallback={null}>
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/transactions" element={<TransactionsPage />} />
                <Route path="/debts" element={<DebtsPage />} />
                <Route path="/reports" element={<ReportsPage />} />
                <Route path="/accounts" element={<AccountsPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="/household" element={<HouseholdPage />} />
              </Routes>
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>
    </BrowserRouter>
  );
}
