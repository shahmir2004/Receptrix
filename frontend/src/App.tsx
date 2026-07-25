import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './lib/auth-context';
import { DEMO_BUSINESS_ID } from './lib/demo';
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import { DashboardShell } from './components/layout/DashboardShell';
import OverviewView from './pages/dashboard/OverviewView';
import { ScheduleView, RecallView } from './pages/dashboard/PlaceholderView';
import {
  AppointmentsView,
  CallAgentView,
  CallLogsView,
  FrontDeskView,
  SettingsView,
} from './pages/dashboard/LegacyViews';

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
    return <Navigate to="/settings" replace />;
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

      <Route
        element={
          <ProtectedRoute>
            <DashboardShell />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<OverviewView />} />
        <Route
          path="/dashboard/schedule"
          element={
            <RequireBusiness>
              <ScheduleView />
            </RequireBusiness>
          }
        />
        <Route
          path="/dashboard/call-agent"
          element={
            <RequireDemoBusiness>
              <CallAgentView />
            </RequireDemoBusiness>
          }
        />
        <Route
          path="/appointments"
          element={
            <RequireBusiness>
              <AppointmentsView />
            </RequireBusiness>
          }
        />
        <Route
          path="/calls"
          element={
            <RequireBusiness>
              <CallLogsView />
            </RequireBusiness>
          }
        />
        <Route
          path="/recall"
          element={
            <RequireBusiness>
              <RecallView />
            </RequireBusiness>
          }
        />
        <Route
          path="/front-desk"
          element={
            <RequireBusiness>
              <FrontDeskView />
            </RequireBusiness>
          }
        />
        <Route path="/settings" element={<SettingsView />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
