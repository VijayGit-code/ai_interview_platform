import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from '@/components/layout/AppLayout';
import { GuestRoute, ProtectedRoute } from '@/routes/guards';
import { useAppSelector } from '@/store';
import { Login, Signup, ForgotPassword, ResetPassword, VerifyEmail } from '@/pages/auth';
import Landing from '@/pages/Landing';
import NotFound from '@/pages/NotFound';

const CandidateDashboard = lazy(() => import('@/pages/candidate/Dashboard'));
const ResumeAnalyzer = lazy(() => import('@/pages/candidate/ResumeAnalyzer'));
const Roadmap = lazy(() => import('@/pages/candidate/Roadmap'));
const MockInterview = lazy(() => import('@/pages/candidate/MockInterview'));
const Jobs = lazy(() => import('@/pages/candidate/Jobs'));
const Applications = lazy(() => import('@/pages/candidate/Applications'));
const CandidateAnalytics = lazy(() => import('@/pages/candidate/Analytics'));
const Profile = lazy(() => import('@/pages/candidate/Profile'));

// Named-export pages wrapped for lazy loading.
const RecruiterDashboard = lazy(() => import('@/pages/recruiter').then((m) => ({ default: m.RecruiterDashboard })));
const PostJob = lazy(() => import('@/pages/recruiter').then((m) => ({ default: m.PostJob })));
const MyJobs = lazy(() => import('@/pages/recruiter').then((m) => ({ default: m.MyJobs })));
const CandidateSearch = lazy(() => import('@/pages/recruiter').then((m) => ({ default: m.CandidateSearch })));
const AdminDashboard = lazy(() => import('@/pages/admin').then((m) => ({ default: m.AdminDashboard })));
const AdminUsers = lazy(() => import('@/pages/admin').then((m) => ({ default: m.AdminUsers })));
const AdminJobs = lazy(() => import('@/pages/admin').then((m) => ({ default: m.AdminJobs })));

function Home() {
  const role = useAppSelector((s) => s.auth.user!.role);
  return role === 'candidate' ? <CandidateDashboard /> : role === 'recruiter' ? <RecruiterDashboard /> : <AdminDashboard />;
}

const Fallback = () => <div className="grid h-64 place-items-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;

export default function App() {
  return (
    <Suspense fallback={<Fallback />}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
        </Route>
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/verify-email" element={<VerifyEmail />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/app" element={<AppLayout />}>
            <Route index element={<Home />} />
            <Route element={<ProtectedRoute roles={['candidate']} />}>
              <Route path="resume" element={<ResumeAnalyzer />} />
              <Route path="roadmap" element={<Roadmap />} />
              <Route path="interview" element={<MockInterview />} />
              <Route path="jobs" element={<Jobs />} />
              <Route path="applications" element={<Applications />} />
              <Route path="analytics" element={<CandidateAnalytics />} />
              <Route path="profile" element={<Profile />} />
            </Route>
            <Route element={<ProtectedRoute roles={['recruiter']} />}>
              <Route path="post-job" element={<PostJob />} />
              <Route path="my-jobs" element={<MyJobs />} />
              <Route path="search" element={<CandidateSearch />} />
            </Route>
            <Route element={<ProtectedRoute roles={['admin']} />}>
              <Route path="users" element={<AdminUsers />} />
              <Route path="admin-jobs" element={<AdminJobs />} />
            </Route>
          </Route>
        </Route>
        <Route path="/home" element={<Navigate to="/" replace />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}
