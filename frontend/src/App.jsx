import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import ProtectedRoute from './routes/ProtectedRoute.jsx';
import RoleRoute from './routes/RoleRoute.jsx';
import RequireTeam from './routes/RequireTeam.jsx';
import AppShell from './components/layout/AppShell.jsx';
import LoginPage from './pages/auth/LoginPage.jsx';
import RegisterPage from './pages/auth/RegisterPage.jsx';
import StudentDashboardPage from './pages/student/StudentDashboardPage.jsx';
import CreateTeamPage from './pages/student/CreateTeamPage.jsx';
import TeamPage from './pages/student/TeamPage.jsx';
import MilestonePage from './pages/student/MilestonePage.jsx';
import SubmitPage from './pages/student/SubmitPage.jsx';
import ContributionPage from './pages/student/ContributionPage.jsx';
import InstructorDashboardPage from './pages/instructor/InstructorDashboardPage.jsx';
import MilestoneListPage from './pages/instructor/MilestoneListPage.jsx';
import MilestoneEditPage from './pages/instructor/MilestoneEditPage.jsx';
import MilestoneDashboardPage from './pages/instructor/MilestoneDashboardPage.jsx';
import SubmissionReviewPage from './pages/instructor/SubmissionReviewPage.jsx';
import TeamListPage from './pages/instructor/TeamListPage.jsx';
import TeamDetailPage from './pages/instructor/TeamDetailPage.jsx';
import StudentsPage from './pages/instructor/StudentsPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'instructor' ? '/instructor' : '/dashboard'} replace />;
}

function PublicOnly() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user)
    return <Navigate to={user.role === 'instructor' ? '/instructor' : '/dashboard'} replace />;
  return <Outlet />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />

      <Route element={<PublicOnly />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route element={<RoleRoute role="student" />}>
            <Route path="/dashboard" element={<StudentDashboardPage />} />
            <Route path="/team/create" element={<CreateTeamPage />} />
            <Route path="/milestones/:milestoneId" element={<MilestonePage />} />
            <Route element={<RequireTeam />}>
              <Route path="/team" element={<TeamPage />} />
              <Route path="/contribution" element={<ContributionPage />} />
            </Route>
            <Route element={<RequireTeam leaderOnly />}>
              <Route path="/milestones/:milestoneId/submit" element={<SubmitPage />} />
            </Route>
          </Route>

          <Route element={<RoleRoute role="instructor" />}>
            <Route path="/instructor" element={<InstructorDashboardPage />} />
            <Route path="/instructor/milestones" element={<MilestoneListPage />} />
            <Route path="/instructor/milestones/new" element={<MilestoneEditPage />} />
            <Route
              path="/instructor/milestones/:milestoneId/edit"
              element={<MilestoneEditPage />}
            />
            <Route
              path="/instructor/milestones/:milestoneId/dashboard"
              element={<MilestoneDashboardPage />}
            />
            <Route
              path="/instructor/submissions/:submissionId"
              element={<SubmissionReviewPage />}
            />
            <Route path="/instructor/teams" element={<TeamListPage />} />
            <Route path="/instructor/teams/:teamId" element={<TeamDetailPage />} />
            <Route path="/instructor/students" element={<StudentsPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
