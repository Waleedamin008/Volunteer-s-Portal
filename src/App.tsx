import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, matchPath } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ConfirmationProvider } from './context/ConfirmationContext';
import { AppLayout } from './components/layout/AppLayout';
import { CloudSyncService } from './lib/cloudSync';
import { GENERAL_VOLUNTEER_FORM_PATH, INTERNSHIP_JOIN_BASE_PATH } from './lib/constants';
import { UserRole } from './types';

// Public Pages
import { LoginPage } from './pages/public/LoginPage';
import { PublicJoinPage } from './pages/public/PublicJoinPage';
import { PublicInternshipJoinPage } from './pages/public/PublicInternshipJoinPage';

// Admin Pages
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminTeamsPage } from './pages/admin/AdminTeamsPage';
import { AdminTeamDetailPage } from './pages/admin/AdminTeamDetailPage';
import { AdminTeamFormPage } from './pages/admin/AdminTeamFormPage';
import { AdminApplicationsPage } from './pages/admin/AdminApplicationsPage';
import { AdminLeadersPage } from './pages/admin/AdminLeadersPage';
import { AdminActivityPage } from './pages/admin/AdminActivityPage';
import { AdminInternshipsPage } from './pages/admin/AdminInternshipsPage';
import { AdminInternshipAppsPage } from './pages/admin/AdminInternshipAppsPage';
import { AdminBatchDetailPage } from './pages/admin/AdminBatchDetailPage';

// Leader Pages
import { LeaderDashboard } from './pages/leader/LeaderDashboard';
import { LeaderApplicationsPage } from './pages/leader/LeaderApplicationsPage';
import { LeaderTeamPage } from './pages/leader/LeaderTeamPage';
import { LeaderProfilePage } from './pages/leader/LeaderProfilePage';

// Internee Pages
import { InterneeDashboard } from './pages/internee/InterneeDashboard';
import { InterneeTasksPage } from './pages/internee/InterneeTasksPage';
import { InterneeLeaderboardPage } from './pages/internee/InterneeLeaderboardPage';
import { InterneeAchievementsPage } from './pages/internee/InterneeAchievementsPage';
import { InterneeProfilePage } from './pages/internee/InterneeProfilePage';

// Route Guard for Authenticated Users
const ProtectedRoute: React.FC<{
  children: React.ReactNode;
  allowedRole?: UserRole;
}> = ({ children, allowedRole }) => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-brand-ivoryBg flex items-center justify-center">
        <div className="animate-pulse text-xs font-semibold text-brand-navy">
          Loading portal session...
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRole && user.role !== allowedRole) {
    if (user.role === 'team_leader') {
      return <Navigate to="/leader/dashboard" replace />;
    }
    if (user.role === 'internee') {
      return <Navigate to="/internee/dashboard" replace />;
    }
    if (user.role === 'admin') {
      return <Navigate to="/admin/dashboard" replace />;
    }
  }

  return <>{children}</>;
};

// Root Router Redirector
const RootRedirector: React.FC = () => {
  const { user, isLoading } = useAuth();

  if (isLoading) return null;

  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'admin') return <Navigate to="/admin/dashboard" replace />;
  if (user.role === 'internee') return <Navigate to="/internee/dashboard" replace />;
  return <Navigate to="/leader/dashboard" replace />;
};

export const App: React.FC = () => {
  useEffect(() => {
    if (matchPath(GENERAL_VOLUNTEER_FORM_PATH, window.location.pathname)) return;

    // Initial sync from Supabase cloud database
    CloudSyncService.pullAllFromCloud().then(() => {
      CloudSyncService.startRealtimeListener();
    });
  }, []);

  return (
    <AuthProvider>
      <ConfirmationProvider>
        <BrowserRouter>
        <Routes>
          {/* Root Redirect to Login or Dashboard */}
          <Route path="/" element={<RootRedirector />} />
          <Route path={GENERAL_VOLUNTEER_FORM_PATH} element={<PublicJoinPage key="general" />} />
          <Route path="/join/:slug" element={<PublicJoinPage key="team" />} />
          <Route
            path={INTERNSHIP_JOIN_BASE_PATH}
            element={<PublicInternshipJoinPage key="internship-dir" />}
          />
          <Route
            path={`${INTERNSHIP_JOIN_BASE_PATH}/:slug`}
            element={<PublicInternshipJoinPage key="internship-batch" />}
          />
          <Route
            path="/i/:slug"
            element={<PublicInternshipJoinPage key="internship-short" />}
          />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/portal" element={<LoginPage />} />
          <Route path="/admin/login" element={<LoginPage />} />
          <Route path="/forgot-password" element={<LoginPage />} />

          {/* Admin Protected Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRole="admin">
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="teams" element={<AdminTeamsPage />} />
            <Route path="teams/:id" element={<AdminTeamDetailPage />} />
            <Route path="teams/:id/form" element={<AdminTeamFormPage />} />
            <Route path="applications" element={<AdminApplicationsPage />} />
            <Route path="leaders" element={<AdminLeadersPage />} />
            <Route path="activity" element={<AdminActivityPage />} />
            <Route path="internships" element={<AdminInternshipsPage />} />
            <Route path="internships/applications" element={<AdminInternshipAppsPage />} />
            <Route path="internships/batches/:id" element={<AdminBatchDetailPage />} />
          </Route>

          {/* Team Leader Protected Routes */}
          <Route
            path="/leader"
            element={
              <ProtectedRoute allowedRole="team_leader">
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/leader/dashboard" replace />} />
            <Route path="dashboard" element={<LeaderDashboard />} />
            <Route path="applications" element={<LeaderApplicationsPage />} />
            <Route path="team" element={<LeaderTeamPage />} />
            <Route path="profile" element={<LeaderProfilePage />} />
          </Route>

          {/* Internee Protected Routes */}
          <Route
            path="/internee"
            element={
              <ProtectedRoute allowedRole="internee">
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/internee/dashboard" replace />} />
            <Route path="dashboard" element={<InterneeDashboard />} />
            <Route path="tasks" element={<InterneeTasksPage />} />
            <Route path="leaderboard" element={<InterneeLeaderboardPage />} />
            <Route path="achievements" element={<InterneeAchievementsPage />} />
            <Route path="profile" element={<InterneeProfilePage />} />
          </Route>

          {/* Catch-all 404 Route */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ConfirmationProvider>
  </AuthProvider>
  );
};

export default App;

