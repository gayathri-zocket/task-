import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './hooks/useAuth.jsx';
import Login from './pages/Login.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1 } } });

function ProtectedAdminRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen bg-bg" />;
  if (!user)          return <Navigate to="/login" replace />;
  if (!user.isAdmin)  return (
    <div className="min-h-screen bg-bg flex items-center justify-center">
      <div className="card p-8 text-center">
        <p className="text-ink font-medium mb-2">Access denied</p>
        <p className="text-muted text-sm">This dashboard is for admins only.</p>
      </div>
    </div>
  );
  return children;
}

function AppRoutes() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user?.isAdmin ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/*" element={
        <ProtectedAdminRoute>
          <AdminDashboard />
        </ProtectedAdminRoute>
      } />
    </Routes>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
