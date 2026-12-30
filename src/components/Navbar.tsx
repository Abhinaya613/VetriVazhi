import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  Bell, 
  Bookmark, 
  User as UserIcon, 
  LogOut, 
  Shield, 
  Menu, 
  X, 
  ChevronDown, 
  Languages,
  CheckSquare,
  Sparkles,
  GraduationCap,
  Landmark,
  BookOpen,
  Briefcase,
  Rocket,
  Globe,
  MessageSquareHeart,
  HeartHandshake
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { useLanguage } from '../context/LanguageContext';
import { Logo } from './Logo';
import { PWAInstallButton } from './PWAInstallButton';

export const Navbar: React.FC = () => {
  const { user, logout, isAdmin } = useAuth();
  const { unreadCount } = useNotifications();
  const { language, toggleLanguage, t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close profile dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setProfileDropdownOpen(false);
      }
    };
    if (profileDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [profileDropdownOpen]);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  const isActive = (path: string) => {
    if (path === '/opportunities' && location.pathname === '/opportunities') return true;
    return location.pathname === path;
  };

  const navLinks = [
    { label: t('nav_explore'), path: '/opportunities', icon: Sparkles },
    { label: language === 'ta' ? 'தமிழ்நாடு நலத்திட்டங்கள்' : 'TN Welfare', path: '/tn-welfare-schemes', icon: HeartHandshake },
    { label: t('nav_schemes'), path: '/schemes', icon: Landmark },
    { label: t('nav_scholarships'), path: '/scholarships', icon: GraduationCap },
    { label: t('nav_exams'), path: '/exams', icon: BookOpen },
    { label: t('nav_jobs'), path: '/jobs', icon: Briefcase },
    { label: t('nav_entrepreneurship'), path: '/entrepreneurship', icon: Rocket },
  ];

  const handleLogout = async () => {
    const wasAdminSession = isAdmin || location.pathname.startsWith('/admin');
    await logout();
    setProfileDropdownOpen(false);
    setMobileMenuOpen(false);
    navigate(wasAdminSession ? '/admin/login' : '/login');
  };

  const isAdminRoute = location.pathname.startsWith('/admin');

  if (isAdminRoute && !isAdmin) {
    return (
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-4">
            <Link
              to="/"
              className="flex items-center shrink-0 group focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-purple-600 rounded-lg"
              title="VetriVazhi - Back to Home"
            >
              <Logo variant="compact" size="md" lang={language} />
            </Link>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-purple-50 text-[#582C83] border border-purple-200 text-xs font-semibold">
              <Shield className="w-3.5 h-3.5" />
              <span>Administrator Portal</span>
            </span>
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90 transition-shadow">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-2 sm:gap-4">
          {/* Zone 1: Brand Wordmark and Emblem */}
          <Link
            to={isAdmin ? '/admin' : user ? '/dashboard' : '/'}
            className="flex items-center shrink-0 group focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-purple-600 rounded-lg"
            title="VetriVazhi - Your Gateway to Opportunities"
          >
            <Logo variant="compact" size="md" lang={language} />
          </Link>

          {/* Zone 2: Navigation Links (Clean single-line typography with hover effects) */}
          <nav className="hidden lg:flex items-center gap-1.5 xl:gap-2 text-xs font-semibold text-slate-600">
            {navLinks.map((link) => {
              const active = isActive(link.path);
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors flex items-center gap-1.5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-purple-600 ${
                    active
                      ? 'text-[#582C83] bg-purple-50/80 font-bold'
                      : 'hover:text-slate-900 hover:bg-slate-100/70'
                  }`}
                >
                  <span>{link.label}</span>
                </Link>
              );
            })}

            {user && (
              <Link
                to="/tracker"
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors flex items-center gap-1.5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-purple-600 ${
                  isActive('/tracker')
                    ? 'text-emerald-800 bg-emerald-50 font-bold'
                    : 'text-emerald-700 hover:text-emerald-900 hover:bg-emerald-50/60 font-semibold'
                }`}
              >
                <CheckSquare className="w-3.5 h-3.5" />
                <span>{language === 'ta' ? 'விண்ணப்ப டிராக்கர்' : 'Tracker'}</span>
              </Link>
            )}

            {isAdmin && (
              <Link
                to="/admin"
                className={`px-2.5 py-1.5 rounded-lg whitespace-nowrap transition-colors flex items-center gap-1.5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-purple-600 ${
                  location.pathname.startsWith('/admin')
                    ? 'text-purple-900 bg-purple-100 font-bold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                }`}
              >
                <Shield className="w-3.5 h-3.5 text-purple-700" />
                <span>{t('nav_admin')}</span>
              </Link>
            )}
          </nav>

          {/* Zone 3: Actions + Language Switcher + User Profile */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <PWAInstallButton />

            {/* Bilingual Switcher Button */}
            <button
              onClick={toggleLanguage}
              title={language === 'en' ? "தமிழுக்கு மாறவும் (Switch to Tamil)" : "Switch to English"}
              className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg border border-slate-200/90 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 hover:text-slate-900 transition-colors shadow-2xs focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-purple-600"
            >
              <Languages className="w-3.5 h-3.5 text-[#582C83]" />
              <span className="tabular-nums">{language === 'en' ? 'தமிழ்' : 'EN'}</span>
            </button>

            {user ? (
              <>
                {!isAdmin && (
                  <Link
                    to="/notifications"
                    title={t('nav_notifications')}
                    className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-purple-600"
                  >
                    <Bell className="w-4 h-4" />
                    {unreadCount > 0 && (
                      <span className="absolute top-1 right-1 w-4 h-4 bg-emerald-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center font-mono ring-2 ring-white">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </Link>
                )}

                {/* Account Dropdown */}
                <div className="relative" ref={dropdownRef}>
                  <button
                    onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                    aria-expanded={profileDropdownOpen}
                    className="flex items-center gap-2 py-1.5 px-2.5 rounded-lg border border-slate-200/90 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-purple-600"
                  >
                    <div className="w-6 h-6 rounded-full bg-[#582C83] text-white flex items-center justify-center text-[11px] font-bold shadow-2xs">
                      {(isAdmin ? (user.username || 'A') : user.name).charAt(0).toUpperCase()}
                    </div>
                    <span className="max-w-[100px] truncate hidden sm:inline font-semibold">
                      {isAdmin ? (user.username || 'Admin') : user.name.split(' ')[0]}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                  </button>

                  {profileDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-60 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                      {isAdmin ? (
                        <>
                          <div className="px-3.5 py-2.5 border-b border-slate-100 bg-slate-50/50">
                            <p className="text-xs font-bold text-slate-900 truncate">
                              {user.username || 'admin'}
                            </p>
                            <p className="text-[11px] text-purple-700 font-semibold">Administrator</p>
                          </div>
                          <div className="py-1">
                            <Link
                              to="/admin"
                              onClick={() => setProfileDropdownOpen(false)}
                              className="flex items-center gap-2.5 px-3.5 py-2 text-xs text-purple-900 hover:bg-purple-50 transition-colors font-semibold"
                            >
                              <Shield className="w-3.5 h-3.5 text-purple-700" />
                              <span>{t('nav_adminConsole')}</span>
                            </Link>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="px-3.5 py-2.5 border-b border-slate-100 bg-slate-50/50">
                            <p className="text-xs font-bold text-slate-900 truncate">{user.name}</p>
                            <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                            {user.state && (
                              <p className="text-[10px] text-purple-700 font-medium mt-1">
                                {user.state} {user.educationLevel ? `· ${user.educationLevel}` : ''}
                              </p>
                            )}
                          </div>

                          <div className="py-1">
                            <Link
                              to="/dashboard"
                              onClick={() => setProfileDropdownOpen(false)}
                              className="flex items-center gap-2.5 px-3.5 py-2 text-xs text-slate-700 hover:bg-purple-50 hover:text-[#582C83] transition-colors"
                            >
                              <Sparkles className="w-3.5 h-3.5 text-slate-400" />
                              <span>{t('nav_dashboard')}</span>
                            </Link>
                            <Link
                              to="/tracker"
                              onClick={() => setProfileDropdownOpen(false)}
                              className="flex items-center gap-2.5 px-3.5 py-2 text-xs text-slate-700 hover:bg-purple-50 hover:text-[#582C83] transition-colors"
                            >
                              <CheckSquare className="w-3.5 h-3.5 text-emerald-600" />
                              <span>{language === 'ta' ? 'விண்ணப்ப டிராக்கர்' : 'Application Tracker'}</span>
                            </Link>
                            <Link
                              to="/saved"
                              onClick={() => setProfileDropdownOpen(false)}
                              className="flex items-center gap-2.5 px-3.5 py-2 text-xs text-slate-700 hover:bg-purple-50 hover:text-[#582C83] transition-colors"
                            >
                              <Bookmark className="w-3.5 h-3.5 text-slate-400" />
                              <span>{t('nav_saved')}</span>
                            </Link>
                            <Link
                              to="/profile"
                              onClick={() => setProfileDropdownOpen(false)}
                              className="flex items-center gap-2.5 px-3.5 py-2 text-xs text-slate-700 hover:bg-purple-50 hover:text-[#582C83] transition-colors"
                            >
                              <UserIcon className="w-3.5 h-3.5 text-slate-400" />
                              <span>{t('nav_profile')}</span>
                            </Link>
                            <Link
                              to="/feedback"
                              onClick={() => setProfileDropdownOpen(false)}
                              className="flex items-center gap-2.5 px-3.5 py-2 text-xs text-slate-700 hover:bg-purple-50 hover:text-[#582C83] transition-colors"
                            >
                              <MessageSquareHeart className="w-3.5 h-3.5 text-purple-600" />
                              <span>{language === 'ta' ? 'கருத்து தெரிவிக்க' : 'Share Your Feedback'}</span>
                            </Link>
                          </div>
                        </>
                      )}

                      <div className="border-t border-slate-100 pt-1">
                        <button
                          onClick={handleLogout}
                          className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-rose-600 hover:bg-rose-50 transition-colors text-left font-semibold"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>{t('nav_signOut')}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <Link
                  to="/login"
                  className="px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 transition-colors rounded-lg hover:bg-slate-100 whitespace-nowrap"
                >
                  {t('nav_login')}
                </Link>
                <Link
                  to="/register"
                  className="hidden sm:inline-flex px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shadow-xs"
                >
                  {t('nav_register')}
                </Link>
              </div>
            )}

            {/* Mobile Menu Hamburger */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-purple-600"
              aria-label="Toggle navigation"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5 text-slate-700" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 top-16 z-50 lg:hidden">
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />

          {/* Drawer Content */}
          <div className="relative bg-white border-b border-slate-200 shadow-xl max-h-[calc(100vh-4rem)] overflow-y-auto p-4 space-y-4">
            {user && !isAdmin && (
              <div className="p-3 bg-purple-50/70 border border-purple-100 rounded-xl flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-slate-900">{user.name}</p>
                  <p className="text-[11px] text-slate-500">{user.state || 'All India'}</p>
                </div>
                <Link
                  to="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-xs font-semibold text-[#582C83] hover:underline"
                >
                  {t('nav_profile')}
                </Link>
              </div>
            )}

            {user && isAdmin && (
              <div className="p-3 bg-purple-50/70 border border-purple-100 rounded-xl flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-slate-900">{user.username || 'admin'}</p>
                  <p className="text-[11px] text-purple-700 font-semibold">Administrator</p>
                </div>
                <Link
                  to="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-xs font-semibold text-[#582C83] hover:underline"
                >
                  Admin Dashboard
                </Link>
              </div>
            )}

            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3">
                {language === 'ta' ? 'வழிசெலுத்தல்' : 'Navigation'}
              </span>

              {navLinks.map((link) => {
                const Icon = link.icon;
                const active = isActive(link.path);
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2.5 text-sm rounded-xl font-medium transition-colors ${
                      active
                        ? 'bg-purple-100/70 text-[#582C83] font-bold'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${active ? 'text-[#582C83]' : 'text-slate-500'}`} />
                    <span>{link.label}</span>
                  </Link>
                );
              })}

              {/* Extra International & Tracker links */}
              <Link
                to="/study-abroad"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 px-3 py-2.5 text-sm rounded-xl font-medium text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <Globe className="w-4 h-4 text-sky-600" />
                <span>{language === 'ta' ? 'வெளிநாட்டு கல்வி (Study Abroad)' : 'Study Abroad Opportunities'}</span>
              </Link>

              {user && !isAdmin && (
                <>
                  <Link
                    to="/tracker"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-3 px-3 py-2.5 text-sm rounded-xl font-bold text-emerald-800 bg-emerald-50/80 transition-colors"
                  >
                    <CheckSquare className="w-4 h-4 text-emerald-600" />
                    <span>{language === 'ta' ? 'விண்ணப்ப டிராக்கர்' : 'Application Tracker'}</span>
                  </Link>

                  <Link
                    to="/saved"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-3 px-3 py-2.5 text-sm rounded-xl font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                  >
                    <Bookmark className="w-4 h-4 text-slate-500" />
                    <span>{t('nav_saved')}</span>
                  </Link>

                  <Link
                    to="/feedback"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-3 px-3 py-2.5 text-sm rounded-xl font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                  >
                    <MessageSquareHeart className="w-4 h-4 text-[#582C83]" />
                    <span>{language === 'ta' ? 'கருத்து தெரிவிக்க' : 'Share Your Feedback'}</span>
                  </Link>
                </>
              )}

              {isAdmin && (
                <Link
                  to="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 text-sm rounded-xl font-semibold text-purple-900 bg-purple-50 transition-colors"
                >
                  <Shield className="w-4 h-4 text-purple-700" />
                  <span>{t('nav_adminConsole')}</span>
                </Link>
              )}
            </div>

            {user ? (
              <div className="pt-2 border-t border-slate-100">
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{t('nav_signOut')}</span>
                </button>
              </div>
            ) : (
              <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-center px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
                >
                  {t('nav_login')}
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-center px-3 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors"
                >
                  {t('nav_register')}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
