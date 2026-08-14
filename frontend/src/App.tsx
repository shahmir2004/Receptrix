import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './lib/auth-context';
import { DEMO_BUSINESS_ID } from './lib/demo';
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import ContactPage from './pages/ContactPage';
import { DashboardShell } from './components/layout/DashboardShell';
import OverviewView from './pages/dashboard/OverviewView';
import CalendarView from './pages/dashboard/CalendarView';
import AppointmentsView from './pages/dashboard/AppointmentsView';
import CallLogsView from './pages/dashboard/CallLogsView';
import FrontDeskView from './pages/dashboard/FrontDeskView';
import BillingView from './pages/dashboard/BillingView';
import SettingsView from './pages/dashboard/SettingsView';
import CallAgentView from './pages/dashboard/CallAgentView';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, isLoggingOut } = useAuth();

  if (isLoading || isLoggingOut) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg">
        <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/signin" replace />;
  }

  return <>{children}</>;
}

/** Sections that need a linked practice; without one they bounce to Settings. */
function RequireBusiness({ children }: { children: React.ReactNode }) {
  const { hasActiveBusinessContext } = useAuth();
  if (!hasActiveBusinessContext()) {
    return <Navigate to="/dashboard/settings" replace />;
  }
  return <>{children}</>;
}

/** The in-browser call agent only exists for the seeded demo business. */
function RequireDemoBusiness({ children }: { children: React.ReactNode }) {
  const { currentBusinessId } = useAuth();
  if (currentBusinessId !== DEMO_BUSINESS_ID) {
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/signin" element={<AuthPage />} />
      <Route path="/signup" element={<AuthPage />} />
      <Route path="/contact" element={<ContactPage />} />

      <Route
        element={
          <ProtectedRoute>
            <DashboardShell />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<OverviewView />} />
        <Route
          path="/dashboard/calendar"
          element={
            <RequireBusiness>
              <CalendarView />
            </RequireBusiness>
          }
        />
        {/* Renamed from /dashboard/schedule when the chair framing was dropped. */}
        <Route path="/dashboard/schedule" element={<Navigate to="/dashboard/calendar" replace />} />
        <Route
          path="/dashboard/call-agent"
          element={
            <RequireDemoBusiness>
              <CallAgentView />
            </RequireDemoBusiness>
          }
        />
        <Route
          path="/dashboard/appointments"
          element={
            <RequireBusiness>
              <AppointmentsView />
            </RequireBusiness>
          }
        />
        <Route
          path="/dashboard/calls"
          element={
            <RequireBusiness>
              <CallLogsView />
            </RequireBusiness>
          }
        />
        <Route
          path="/dashboard/front-desk"
          element={
            <RequireBusiness>
              <FrontDeskView />
            </RequireBusiness>
          }
        />
        <Route path="/dashboard/billing" element={<BillingView />} />
        <Route path="/dashboard/settings" element={<SettingsView />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
