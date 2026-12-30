import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-xs text-slate-500 font-medium">Verifying session...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (
    user.role === 'admin' &&
    (location.pathname === '/profile/setup' ||
      location.pathname === '/profile' ||
      location.pathname === '/dashboard')
  ) {
    return <Navigate to="/admin" replace />;
  }

  return <>{children}</>;
};

export const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading, isAdmin, logout } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-[#582C83] border-t-transparent rounded-full animate-spin"></div>
          <p className="text-xs text-slate-500 font-medium">Verifying administrator permissions...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  if (!isAdmin) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full bg-white border border-rose-200 rounded-2xl p-6 sm:p-8 text-center space-y-4 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto font-bold text-lg">
            403
          </div>
          <h1 className="text-lg font-bold text-slate-900">Administrator Access Required</h1>
          <p className="text-xs text-slate-600 leading-relaxed">
            Normal registered user accounts cannot access the VetriVazhi Admin Dashboard. Only authorized administrators may sign in here.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-2">
            <a
              href="/dashboard"
              className="w-full sm:w-auto px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors"
            >
              Return to Citizen Dashboard
            </a>
            <button
              type="button"
              onClick={async () => {
                await logout();
                window.location.href = '/admin/login';
              }}
              className="w-full sm:w-auto px-4 py-2 text-xs font-semibold text-[#582C83] bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-xl transition-colors"
            >
              Switch to Admin Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
