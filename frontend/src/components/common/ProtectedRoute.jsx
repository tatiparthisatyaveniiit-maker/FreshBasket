import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function ProtectedRoute({ children, role = 'admin' }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#062315]">
        <div className="flex items-center gap-2.5 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-emerald-800 shadow-lg">
          <Loader2 className="h-4 w-4 animate-spin" />
          Checking admin session...
        </div>
      </div>
    );
  }

  if (!user || (role && user.role !== role)) {
    return <Navigate to="/admin/login" state={{ from: location.pathname }} replace />;
  }

  return children;
}
