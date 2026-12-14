import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import PublicLayout from './layouts/PublicLayout';
import DashboardLayout from './layouts/DashboardLayout';
import LandingPage from './pages/public/LandingPage';
import LoginPage from './pages/public/LoginPage';
import RegisterPage from './pages/public/RegisterPage';
import FeaturesPage from './pages/public/FeaturesPage';
import StudentDashboard from './pages/student/StudentDashboard';
import MentorDiscovery from './pages/student/MentorDiscovery';
import StudentProfilePage from './pages/student/StudentProfilePage';
import StudentRequests from './pages/student/StudentRequests';
import CareerAssistant from './pages/student/CareerAssistant';
import StudentProgress from './pages/student/StudentProgress';
import StudentPlans from './pages/student/StudentPlans';
import MessagesPage from './pages/student/MessagesPage';
import MeetingsPage from './pages/shared/MeetingsPage';
import TeamsPage from './pages/shared/TeamsPage';
import ResourcesPage from './pages/shared/ResourcesPage';
import FeedbackPage from './pages/shared/FeedbackPage';
import MentorDashboard from './pages/mentor/MentorDashboard';
import MentorRequests from './pages/mentor/MentorRequests';
import MentorProfilePage from './pages/mentor/MentorProfilePage';
import MentorPlans from './pages/mentor/MentorPlans';
import MentorProgress from './pages/mentor/MentorProgress';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsers from './pages/admin/AdminUsers';
import ProtectedRoute from './components/common/ProtectedRoute';

export default function App() {
  const { isAuthenticated: hasSession, user } = useAuthStore();
  const isAuthenticated = hasSession && !!user;

  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<LandingPage />} />
        <Route path="features" element={<FeaturesPage />} />
        <Route path="login" element={isAuthenticated ? <Navigate to="/app" replace /> : <LoginPage />} />
        <Route path="register" element={isAuthenticated ? <Navigate to="/app" replace /> : <RegisterPage />} />
      </Route>

      <Route
        path="/app"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route
          index
          element={
            user?.role === 'mentor' ? (
              <Navigate to="/app/mentor" replace />
            ) : user?.role === 'admin' ? (
              <Navigate to="/app/admin" replace />
            ) : (
              <Navigate to="/app/student" replace />
            )
          }
        />

        {/* Student */}
        <Route path="student" element={<ProtectedRoute roles={['student']}><StudentDashboard /></ProtectedRoute>} />
        <Route path="student/discover" element={<ProtectedRoute roles={['student']}><MentorDiscovery /></ProtectedRoute>} />
        <Route path="student/profile" element={<ProtectedRoute roles={['student']}><StudentProfilePage /></ProtectedRoute>} />
        <Route path="student/requests" element={<ProtectedRoute roles={['student']}><StudentRequests /></ProtectedRoute>} />
        <Route path="student/plans" element={<ProtectedRoute roles={['student']}><StudentPlans /></ProtectedRoute>} />
        <Route path="student/progress" element={<ProtectedRoute roles={['student']}><StudentProgress /></ProtectedRoute>} />
        <Route path="student/assistant" element={<ProtectedRoute roles={['student']}><CareerAssistant /></ProtectedRoute>} />
        <Route path="student/messages" element={<ProtectedRoute roles={['student', 'mentor']}><MessagesPage /></ProtectedRoute>} />
        <Route path="student/meetings" element={<ProtectedRoute roles={['student', 'mentor']}><MeetingsPage /></ProtectedRoute>} />
        <Route path="student/teams" element={<ProtectedRoute roles={['student', 'mentor']}><TeamsPage /></ProtectedRoute>} />
        <Route path="student/feedback" element={<ProtectedRoute roles={['student', 'mentor']}><FeedbackPage /></ProtectedRoute>} />

        {/* Mentor */}
        <Route path="mentor" element={<ProtectedRoute roles={['mentor']}><MentorDashboard /></ProtectedRoute>} />
        <Route path="mentor/requests" element={<ProtectedRoute roles={['mentor']}><MentorRequests /></ProtectedRoute>} />
        <Route path="mentor/profile" element={<ProtectedRoute roles={['mentor']}><MentorProfilePage /></ProtectedRoute>} />
        <Route path="mentor/plans" element={<ProtectedRoute roles={['mentor']}><MentorPlans /></ProtectedRoute>} />
        <Route path="mentor/progress" element={<ProtectedRoute roles={['mentor']}><MentorProgress /></ProtectedRoute>} />
        <Route path="mentor/messages" element={<ProtectedRoute roles={['mentor']}><MessagesPage /></ProtectedRoute>} />
        <Route path="mentor/meetings" element={<ProtectedRoute roles={['mentor']}><MeetingsPage /></ProtectedRoute>} />
        <Route path="mentor/teams" element={<ProtectedRoute roles={['mentor']}><TeamsPage /></ProtectedRoute>} />
        <Route path="mentor/resources" element={<ProtectedRoute roles={['mentor']}><ResourcesPage /></ProtectedRoute>} />
        <Route path="mentor/feedback" element={<ProtectedRoute roles={['mentor']}><FeedbackPage /></ProtectedRoute>} />

        {/* Admin */}
        <Route path="admin" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />
        <Route path="admin/users" element={<ProtectedRoute roles={['admin']}><AdminUsers /></ProtectedRoute>} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
