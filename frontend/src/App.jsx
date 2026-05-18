import { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { WebSocketProvider } from './contexts/WebSocketContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { ToastProvider } from './contexts/ToastContext';

import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import LiveFeed from './pages/LiveFeed';
import LeadInbox from './pages/LeadInbox';
import LeadDetail from './pages/LeadDetail';
import Analytics from './pages/Analytics';
import Admin from './pages/Admin';
import Settings from './pages/Settings';
import Landing from './pages/Landing';
import Docs from './pages/Docs';
import BillingSuccess from './pages/BillingSuccess';
import BillingCancel from './pages/BillingCancel';
import SignalLogo from './components/SignalLogo';
import ErrorBoundary from './components/ErrorBoundary';
import CookieConsent from './components/CookieConsent';
import DebugPanel from './components/DebugPanel';

function AppLayout() {
  const { isAuthenticated, loading } = useAuth();
  const [showConsole, setShowConsole] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#0a0a14] transition-colors">
        <SignalLogo size={80} showText={true} isLoader={true} />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <WebSocketProvider>
      <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-[#0a0a14] transition-colors">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <Navbar onToggleConsole={() => setShowConsole(v => !v)} />
          <main className="flex-1 overflow-hidden">
            <Outlet />
          </main>
        </div>
        <DebugPanel isOpen={showConsole} onClose={() => setShowConsole(false)} />
      </div>
    </WebSocketProvider>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <ToastProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/login" element={<Login />} />

                <Route element={<AppLayout />}>
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/live" element={<LiveFeed />} />
                  <Route path="/leads" element={<LeadInbox />} />
                  <Route path="/leads/:id" element={<LeadDetail />} />
                  <Route path="/analytics" element={<Analytics />} />
                  <Route path="/admin" element={<Admin />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="/docs" element={<Docs />} />
                  <Route path="/billing-success" element={<BillingSuccess />} />
                  <Route path="/billing-cancel" element={<BillingCancel />} />
                </Route>

                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Routes>
              <CookieConsent />
            </BrowserRouter>
          </ToastProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
