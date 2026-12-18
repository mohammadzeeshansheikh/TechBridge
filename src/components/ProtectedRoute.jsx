import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-16">
        <div className="h-8 w-48 bg-slate-200 dark:bg-neutral-900 rounded animate-pulse mb-4" />
        <div className="h-32 w-full bg-slate-100 dark:bg-neutral-950 rounded border border-slate-200 dark:border-neutral-800 animate-pulse" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-white">Access Restricted</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-neutral-400">
          Your current account role ({user.role}) does not have permission to open this workspace.
        </p>
      </div>
    );
  }

  return children;
}
