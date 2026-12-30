import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { LogIn, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { Logo } from '../components/Logo';

export const LoginPage: React.FC = () => {
  const { user, login } = useAuth();
  const { language } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // If user requested a specific protected page, preserve it; otherwise default directly to Explore (/opportunities)
  const requestedPath = (location.state as any)?.from?.pathname;
  const from = requestedPath && requestedPath !== '/dashboard' ? requestedPath : '/opportunities';

  // If already authenticated, route admin to /admin and citizens to Opportunities/Profile Setup
  React.useEffect(() => {
    if (user) {
      if (user.role === 'admin') {
        navigate('/admin', { replace: true });
      } else if (user.isProfileComplete || user.profileCompleted) {
        navigate('/opportunities', { replace: true });
      } else {
        navigate('/profile/setup', { replace: true });
      }
    }
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await login({ email, password, rememberMe });
      if (res.success) {
        if (res.user?.role === 'admin') {
          navigate('/admin', { replace: true });
          return;
        }
        const isComplete = Boolean(res.user?.isProfileComplete || res.user?.profileCompleted);
        if (isComplete) {
          navigate(from, { replace: true });
        } else {
          navigate('/profile/setup', { replace: true });
        }
      } else {
        setError(res.message || 'Invalid email or password.');
      }
    } catch (err: any) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const autofillDemoUser = () => {
    setEmail('abinaya@example.com');
    setPassword('User@12345');
    setError(null);
  };

  return (
    <div className="min-h-[80vh] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="text-center flex flex-col items-center space-y-2">
          <Link to="/" className="inline-block hover:opacity-90 transition-opacity">
            <Logo variant="compact" size="md" lang={language} />
          </Link>
          <h2 className="text-sm font-semibold text-slate-700 pt-2">
            {language === 'ta' ? 'உங்கள் குடிமக்கள் கணக்கில் உள்நுழையவும்' : 'Sign in to your citizen account'}
          </h2>
        </div>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-sm border border-slate-200 rounded-2xl sm:px-8 space-y-6">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-slate-700">
                  Password
                </label>
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 transition-colors"
                />
                <span className="text-xs font-medium text-slate-700">
                  {language === 'ta' ? 'என்னை நினைவில் கொள்க (Remember Me)' : 'Remember Me'}
                </span>
              </label>
              <span className="text-[11px] text-slate-400">
                {language === 'ta' ? 'அமர்வு செயலில் இருக்கும்' : '30-day session'}
              </span>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center items-center gap-2 py-2.5 px-4 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors shadow-xs disabled:opacity-50"
            >
              <LogIn className="w-4 h-4" />
              <span>{loading ? 'Authenticating...' : 'Sign In'}</span>
            </button>
          </form>

          {/* Quick Citizen Demo Autofill Box */}
          <div className="pt-4 border-t border-slate-100 space-y-2">
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider text-center">
              Quick Citizen Demo
            </p>
            <button
              type="button"
              onClick={autofillDemoUser}
              className="w-full py-2 px-3 text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors text-center"
            >
              Autofill Demo Citizen (Abinaya)
            </button>
          </div>

          <div className="text-center text-xs text-slate-500 pt-2 border-t border-slate-100 space-y-2">
            <div>
              <span>Don't have an account? </span>
              <Link to="/register" className="font-semibold text-emerald-700 hover:text-emerald-800">
                Create an account
              </Link>
            </div>
            <div>
              <Link to="/admin/login" className="text-[11px] font-semibold text-[#582C83] hover:underline">
                Administrator? Sign in via Admin Portal &rarr;
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
