import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  BookOpen,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  RefreshCw,
  BarChart3,
  FileCheck,
  Award,
  GraduationCap,
  Briefcase,
  Rocket,
  Search,
  Download,
  Eye,
  X,
  MessageSquareHeart,
  Star,
  Activity,
  ThumbsUp,
  ThumbsDown,
  AlertTriangle,
  Bookmark,
  Check,
  Filter,
  LogOut,
  FileSpreadsheet,
  PieChart
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import {
  EngagementStats,
  FeedbackAnalytics,
  FeedbackSubmission,
  UserProfile
} from '../../types/index';
import { STATE_DISTRICTS } from '../../utils/profileOptions';
import {
  COMPETITIVE_EXAMS_LIST,
  PREFERRED_OPPORTUNITY_CATEGORIES
} from '../../utils/subscriptionOptions';

type AdminTab =
  | 'overview'
  | 'users'
  | 'export'
  | 'feedback'
  | 'feedback-analytics'
  | 'engagement';

const ALL_STATES_OPTIONS = [
  'All India',
  ...Object.keys(STATE_DISTRICTS),
  'Bihar',
  'Madhya Pradesh',
  'Odisha',
  'Punjab',
  'Haryana',
  'Jharkhand',
  'Assam',
  'Chhattisgarh',
  'Uttarakhand',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Goa'
].filter((v, idx, arr) => arr.indexOf(v) === idx);

const EDUCATION_LEVELS = [
  'SSLC',
  'HSC',
  'ITI',
  'Diploma',
  'Undergraduate',
  'Postgraduate',
  'PhD',
  'Other'
];

const ISSUE_OPTIONS = [
  'Login Issues',
  'Incorrect Opportunity Information',
  'Broken Application Links',
  'Notification Problems',
  'Eligibility Matching Problems',
  'Website Performance Issues',
  'Other'
];

const formatDateTime = (val?: string) => {
  if (!val) return 'Never logged in';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
};

const formatDateShort = (val?: string) => {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleDateString();
};

export const AdminDashboardPage: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  // Users & Excel Export state
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [userSummary, setUserSummary] = useState<any>(null);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userActionMsg, setUserActionMsg] = useState<string | null>(null);
  const [userErrorMsg, setUserErrorMsg] = useState<string | null>(null);

  const [userSearch, setUserSearch] = useState('');
  const [userStateFilter, setUserStateFilter] = useState('all');
  const [userEduFilter, setUserEduFilter] = useState('all');
  const [userExamFilter, setUserExamFilter] = useState('all');
  const [userCatFilter, setUserCatFilter] = useState('all');
  const [userRegFrom, setUserRegFrom] = useState('');
  const [userRegTo, setUserRegTo] = useState('');

  const [exportPreset, setExportPreset] = useState<
    'all' | 'recent' | 'state' | 'education' | 'exam' | 'category'
  >('all');
  const [exportingExcel, setExportingExcel] = useState(false);

  // Individual User Modal
  const [selectedUserModal, setSelectedUserModal] = useState<{
    user: UserProfile;
    activitySummary: { savedCount: number; trackedApplicationsCount: number; feedbackCount: number };
  } | null>(null);
  const [loadingUserModal, setLoadingUserModal] = useState(false);

  // Feedback & Analytics state
  const [feedbackList, setFeedbackList] = useState<FeedbackSubmission[]>([]);
  const [feedbackAnalytics, setFeedbackAnalytics] = useState<FeedbackAnalytics | null>(null);
  const [loadingFeedback, setLoadingFeedback] = useState(false);
  const [feedbackActionMsg, setFeedbackActionMsg] = useState<string | null>(null);

  const [fbSearch, setFbSearch] = useState('');
  const [fbRating, setFbRating] = useState('all');
  const [fbStatus, setFbStatus] = useState('all');
  const [fbIssue, setFbIssue] = useState('all');
  const [fbDateFrom, setFbDateFrom] = useState('');
  const [fbDateTo, setFbDateTo] = useState('');
  const [fbUnreadOnly, setFbUnreadOnly] = useState(false);

  const [selectedFeedbackModal, setSelectedFeedbackModal] = useState<FeedbackSubmission | null>(null);
  const [adminResponseDraft, setAdminResponseDraft] = useState('');
  const [savingFeedbackStatus, setSavingFeedbackStatus] = useState(false);

  // User Engagement state
  const [engagement, setEngagement] = useState<EngagementStats | null>(null);
  const [loadingEngagement, setLoadingEngagement] = useState(false);

  const fetchStats = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.admin.getStats();
      if (res.success && res.stats) {
        setStats(res.stats);
      }
    } catch (err) {
      console.warn('Admin stats load error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const buildUserQueryParams = useCallback(
    (overridePreset?: typeof exportPreset) => {
      const params: Record<string, any> = {};
      if (userSearch.trim()) params.search = userSearch.trim();
      if (userStateFilter !== 'all') params.state = userStateFilter;
      if (userEduFilter !== 'all') params.education = userEduFilter;
      if (userExamFilter !== 'all') params.exam = userExamFilter;
      if (userCatFilter !== 'all') params.category = userCatFilter;
      if (userRegFrom) params.regDateFrom = userRegFrom;
      if (userRegTo) params.regDateTo = userRegTo;
      if (overridePreset === 'recent') {
        params.filterType = 'recent';
        params.days = 7;
      } else if (overridePreset && overridePreset !== 'all') {
        params.filterType = overridePreset;
      }
      return params;
    },
    [userSearch, userStateFilter, userEduFilter, userExamFilter, userCatFilter, userRegFrom, userRegTo]
  );

  const loadUsers = useCallback(
    async (presetOverride?: typeof exportPreset) => {
      try {
        setLoadingUsers(true);
        setUserErrorMsg(null);
        const res = await api.admin.getUsers(buildUserQueryParams(presetOverride));
        if (res.success && Array.isArray(res.users)) {
          setUsersList(res.users);
          if (res.summary) setUserSummary(res.summary);
        }
      } catch (err: any) {
        setUserErrorMsg(err.message || 'Failed to load registered users.');
      } finally {
        setLoadingUsers(false);
      }
    },
    [buildUserQueryParams]
  );

  const loadFeedback = useCallback(
    async (unfilteredForAnalytics = false) => {
      try {
        setLoadingFeedback(true);
        const params: Record<string, any> = {};
        if (!unfilteredForAnalytics) {
          if (fbSearch.trim()) params.search = fbSearch.trim();
          if (fbRating !== 'all') params.rating = fbRating;
          if (fbStatus !== 'all') params.status = fbStatus;
          if (fbIssue !== 'all') params.issue = fbIssue;
          if (fbDateFrom) params.dateFrom = fbDateFrom;
          if (fbDateTo) params.dateTo = fbDateTo;
          if (fbUnreadOnly) params.unreadOnly = 'true';
        }

        const res = await api.admin.getFeedback(params);
        if (res.success) {
          setFeedbackList(res.feedback || []);
          if (res.analytics) setFeedbackAnalytics(res.analytics);
        }
      } catch (err) {
        console.error('Failed to load feedback:', err);
      } finally {
        setLoadingFeedback(false);
      }
    },
    [fbSearch, fbRating, fbStatus, fbIssue, fbDateFrom, fbDateTo, fbUnreadOnly]
  );

  const loadEngagement = useCallback(async () => {
    try {
      setLoadingEngagement(true);
      const res = await api.admin.getEngagement();
      if (res.success && res.engagement) {
        setEngagement(res.engagement);
      }
    } catch (err) {
      console.error('Failed to load engagement stats:', err);
    } finally {
      setLoadingEngagement(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'users') loadUsers();
    if (activeTab === 'export') loadUsers(exportPreset);
    if (activeTab === 'feedback') loadFeedback(false);
    if (activeTab === 'feedback-analytics') loadFeedback(true);
    if (activeTab === 'engagement') loadEngagement();
  }, [activeTab, exportPreset, loadUsers, loadFeedback, loadEngagement]);

  const handleOpenUserProfile = async (userId: string) => {
    try {
      setLoadingUserModal(true);
      const res = await api.admin.getUserById(userId);
      if (res.success && res.user) {
        setSelectedUserModal({
          user: res.user,
          activitySummary: res.activitySummary || {
            savedCount: 0,
            trackedApplicationsCount: 0,
            feedbackCount: 0
          }
        });
      }
    } catch (err: any) {
      setUserErrorMsg(err.message || 'Unable to load user profile.');
    } finally {
      setLoadingUserModal(false);
    }
  };

  const handleExportUsersExcel = async () => {
    try {
      setExportingExcel(true);
      setUserErrorMsg(null);
      setUserActionMsg(null);

      if (exportPreset === 'state' && userStateFilter === 'all') {
        setUserErrorMsg('Please select a State filter before exporting "Users by State".');
        setExportingExcel(false);
        return;
      }
      if (exportPreset === 'education' && userEduFilter === 'all') {
        setUserErrorMsg('Please select an Education Level before exporting "Users by Education".');
        setExportingExcel(false);
        return;
      }
      if (exportPreset === 'exam' && userExamFilter === 'all') {
        setUserErrorMsg('Please select a Competitive Exam before exporting "Users by Selected Exam".');
        setExportingExcel(false);
        return;
      }
      if (exportPreset === 'category' && userCatFilter === 'all') {
        setUserErrorMsg('Please select an Opportunity Category before exporting "Users by Category".');
        setExportingExcel(false);
        return;
      }

      const params = buildUserQueryParams(exportPreset);
      const { blob, filename } = await api.admin.exportUsersExcel(params);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);

      setUserActionMsg(`Excel workbook downloaded (${filename}). Passwords and tokens are strictly excluded.`);
      setTimeout(() => setUserActionMsg(null), 5000);
    } catch (err: any) {
      setUserErrorMsg(err.message || 'Failed to export users to Excel.');
    } finally {
      setExportingExcel(false);
    }
  };

  const handleResetUserFilters = () => {
    setUserSearch('');
    setUserStateFilter('all');
    setUserEduFilter('all');
    setUserExamFilter('all');
    setUserCatFilter('all');
    setUserRegFrom('');
    setUserRegTo('');
  };

  const handleOpenFeedbackModal = async (fb: FeedbackSubmission) => {
    setSelectedFeedbackModal(fb);
    setAdminResponseDraft(fb.adminResponse || '');
    if (!fb.adminRead) {
      try {
        await api.admin.markFeedbackRead(fb._id);
        setFeedbackList(prev =>
          prev.map(item => (item._id === fb._id ? { ...item, adminRead: true } : item))
        );
        fetchStats();
      } catch {
        // non-blocking
      }
    }
  };

  const handleUpdateFeedbackStatus = async (
    id: string,
    status: 'reviewed' | 'resolved',
    responseText?: string
  ) => {
    try {
      setSavingFeedbackStatus(true);
      const res = await api.admin.updateFeedbackStatus(id, {
        status,
        adminResponse: responseText !== undefined ? responseText.trim() : undefined
      });
      if (res.success) {
        setFeedbackActionMsg(`Feedback marked as ${status}.`);
        setSelectedFeedbackModal(null);
        await loadFeedback(false);
        await fetchStats();
        setTimeout(() => setFeedbackActionMsg(null), 4000);
      }
    } catch (err: any) {
      setFeedbackActionMsg(`Error: ${err.message || 'Failed to update feedback status'}`);
    } finally {
      setSavingFeedbackStatus(false);
    }
  };

  const starCounts = [5, 4, 3, 2, 1].map(star => ({
    star,
    count: feedbackList.filter(f => Number(f.rating) === star).length
  }));
  const maxStarCount = Math.max(1, ...starCounts.map(s => s.count));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Clean Admin Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-semibold text-[#582C83] mb-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>VetriVazhi Admin Portal</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Admin Dashboard
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Signed in as <span className="font-semibold text-slate-800">{user?.username || 'admin'}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={async () => {
            await logout();
            navigate('/admin/login', { replace: true });
          }}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-colors self-start sm:self-auto"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Logout</span>
        </button>
      </div>

      {/* Unread Feedback Notification Banner */}
      {stats && stats.unreadFeedbackCount > 0 && (
        <div className="p-4 rounded-2xl bg-purple-50 border border-purple-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#582C83] text-white flex items-center justify-center shrink-0">
              <MessageSquareHeart className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-purple-950">
                {stats.unreadFeedbackCount} Unread User Feedback Submission{stats.unreadFeedbackCount > 1 ? 's' : ''}
              </p>
              <p className="text-[11px] text-purple-800">
                Review citizen ratings, suggestions, and reported issues in User Feedback.
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              setFbUnreadOnly(true);
              setActiveTab('feedback');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-[#582C83] hover:bg-purple-900 transition-colors self-start sm:self-auto shrink-0"
          >
            <span>Review Feedback</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Essential 6-Section Navigation Bar */}
      <nav
        aria-label="Admin Dashboard Sections"
        className="flex items-center gap-2 border-b border-slate-200 overflow-x-auto pb-2.5 scrollbar-none text-xs"
      >
        {[
          { id: 'overview', label: 'Dashboard Overview', icon: BarChart3 },
          { id: 'users', label: `User Management (${stats?.usersCount ?? 0})`, icon: Users },
          { id: 'export', label: 'Export Users to Excel', icon: FileSpreadsheet },
          {
            id: 'feedback',
            label: `User Feedback (${stats?.totalFeedbackCount ?? 0})`,
            badge: stats?.unreadFeedbackCount > 0 ? stats.unreadFeedbackCount : undefined,
            icon: MessageSquareHeart
          },
          { id: 'feedback-analytics', label: 'Feedback Analytics', icon: PieChart },
          { id: 'engagement', label: 'User Engagement', icon: Activity }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as AdminTab)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl font-semibold whitespace-nowrap transition-all border shrink-0 ${
                isActive
                  ? 'bg-[#582C83] text-white border-[#582C83] shadow-xs'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-slate-500'}`} />
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-rose-600 text-white">
                  {tab.badge} new
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* SECTION 1: DASHBOARD OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200">
              <div className="flex items-center justify-between text-slate-500 text-xs">
                <span>Registered Users</span>
                <Users className="w-4 h-4 text-[#582C83]" />
              </div>
              <p className="text-2xl font-bold font-mono text-slate-900 mt-2 tabular-nums">
                {loading ? '...' : stats?.usersCount ?? 0}
              </p>
              <p className="text-[11px] text-emerald-600 mt-0.5 font-medium">
                {stats?.newRegistrations7d ?? 0} new in last 7 days
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200">
              <div className="flex items-center justify-between text-slate-500 text-xs">
                <span>Published Opportunities</span>
                <BookOpen className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-2xl font-bold font-mono text-slate-900 mt-2 tabular-nums">
                {loading ? '...' : stats?.opportunitiesCount ?? 0}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">Schemes, Jobs, Exams & Grants</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200">
              <div className="flex items-center justify-between text-slate-500 text-xs">
                <span>User Feedback</span>
                <MessageSquareHeart className="w-4 h-4 text-purple-600" />
              </div>
              <p className="text-2xl font-bold font-mono text-slate-900 mt-2 tabular-nums">
                {loading ? '...' : stats?.totalFeedbackCount ?? 0}
              </p>
              <p className="text-[11px] text-purple-700 mt-0.5 font-medium">
                {stats?.unreadFeedbackCount ?? 0} unread &bull; {stats?.pendingFeedbackCount ?? 0} pending
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200">
              <div className="flex items-center justify-between text-slate-500 text-xs">
                <span>Active Users (7d)</span>
                <Activity className="w-4 h-4 text-blue-600" />
              </div>
              <p className="text-2xl font-bold font-mono text-slate-900 mt-2 tabular-nums">
                {loading ? '...' : stats?.activeUsers7d ?? 0}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {stats?.applicationsTrackedCount ?? 0} tracked &bull; {stats?.totalSavedOpportunities ?? 0} saved
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Opportunity Catalog Summary</h2>
                  <p className="text-xs text-slate-500">
                    Active listings across government welfare and recruitment categories
                  </p>
                </div>
                <span className="text-[11px] font-mono font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                  Total: {stats?.opportunitiesCount ?? 0}
                </span>
              </div>

              <div className="space-y-3 pt-1">
                {[
                  { name: 'Government Schemes & Welfare', count: stats?.breakdown?.schemesCount ?? 0, color: 'bg-emerald-500', icon: Award },
                  { name: 'Scholarships & Grants', count: stats?.breakdown?.scholarshipsCount ?? 0, color: 'bg-sky-500', icon: GraduationCap },
                  { name: 'Competitive & Entrance Exams', count: stats?.breakdown?.examsCount ?? 0, color: 'bg-purple-500', icon: BookOpen },
                  { name: 'Government Recruitment & Jobs', count: stats?.breakdown?.govtJobsCount ?? 0, color: 'bg-amber-500', icon: Briefcase },
                  { name: 'Entrepreneurship & MSME Subsidies', count: stats?.breakdown?.entrepreneurshipCount ?? 0, color: 'bg-rose-500', icon: Rocket }
                ].map((cat, idx) => {
                  const total = stats?.opportunitiesCount || 1;
                  const pct = Math.round((cat.count / total) * 100);
                  const Icon = cat.icon;
                  return (
                    <div key={idx} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-1.5 font-medium text-slate-700">
                          <Icon className="w-3.5 h-3.5 text-slate-500" />
                          <span>{cat.name}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-slate-900">{cat.count}</span>
                          <span className="text-[11px] text-slate-400">({pct}%)</span>
                        </div>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div
                          className={`h-2 rounded-full transition-all duration-500 ${cat.color}`}
                          style={{ width: `${Math.max(pct, 2)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
              <div className="pb-2 border-b border-slate-100">
                <h2 className="text-sm font-bold text-slate-900">Quick Access</h2>
                <p className="text-xs text-slate-500">Jump directly to core admin sections</p>
              </div>

              <div className="space-y-2.5 pt-1">
                {[
                  {
                    tab: 'users' as AdminTab,
                    title: 'User Management',
                    desc: 'Search, filter & inspect registered users',
                    icon: Users
                  },
                  {
                    tab: 'export' as AdminTab,
                    title: 'Export Users to Excel',
                    desc: 'Download filtered user records (.xlsx)',
                    icon: FileSpreadsheet
                  },
                  {
                    tab: 'feedback' as AdminTab,
                    title: 'User Feedback',
                    desc: 'Read and resolve user reviews & issues',
                    icon: MessageSquareHeart
                  },
                  {
                    tab: 'feedback-analytics' as AdminTab,
                    title: 'Feedback Analytics',
                    desc: 'Ratings, requested features & issue trends',
                    icon: PieChart
                  },
                  {
                    tab: 'engagement' as AdminTab,
                    title: 'User Engagement',
                    desc: 'Daily/weekly/monthly activity & retention',
                    icon: Activity
                  }
                ].map(item => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.tab}
                      type="button"
                      onClick={() => setActiveTab(item.tab)}
                      className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-200 hover:border-[#582C83] hover:bg-purple-50/40 text-left transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-purple-50 text-[#582C83] flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-900">{item.title}</p>
                          <p className="text-[11px] text-slate-500">{item.desc}</p>
                        </div>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => navigate('/admin/opportunities?welfare=true')}
                  className="w-full flex items-center justify-between p-3 rounded-xl border border-emerald-200 bg-emerald-50/50 hover:border-emerald-500 text-left transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <BookOpen className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">Manage TN Welfare & Opportunities</p>
                      <p className="text-[11px] text-slate-500">Add, edit, activate/deactivate & check duplicates</p>
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: USER MANAGEMENT */}
      {activeTab === 'users' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200">
              <span className="text-xs text-slate-500">Total Registered Users</span>
              <p className="text-2xl font-bold font-mono text-slate-900 mt-1">
                {userSummary?.totalRegisteredUsers ?? stats?.usersCount ?? usersList.length}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">Persisted user accounts in database</p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200">
              <span className="text-xs text-slate-500">New Registrations (7d / 30d)</span>
              <p className="text-2xl font-bold font-mono text-emerald-700 mt-1">
                {userSummary?.newRegistrations7d ?? stats?.newRegistrations7d ?? 0}
                <span className="text-sm font-normal text-slate-400 ml-2">
                  / {userSummary?.newRegistrations30d ?? 0} (30d)
                </span>
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {userSummary?.newRegistrationsToday ?? 0} registered in last 24h
              </p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200">
              <span className="text-xs text-slate-500">Active Users (24h / 7d)</span>
              <p className="text-2xl font-bold font-mono text-[#582C83] mt-1">
                {userSummary?.activeUsers24h ?? 0}
                <span className="text-sm font-normal text-slate-400 ml-2">
                  / {userSummary?.activeUsers7d ?? stats?.activeUsers7d ?? 0} (7d)
                </span>
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">Measured from real login & platform events</p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#582C83]" />
                  <span>User Management ({usersList.length} shown)</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Search, filter, and inspect registered citizen accounts.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('export')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors shadow-xs"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Export Users to Excel</span>
                </button>
                <button
                  type="button"
                  onClick={() => loadUsers()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh</span>
                </button>
              </div>
            </div>

            {/* Search & Filters Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-slate-50/70 p-4 rounded-xl border border-slate-200/80">
              <div className="sm:col-span-2 relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={e => setUserSearch(e.target.value)}
                  placeholder="Search by Name, Email, or Phone number..."
                  className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#582C83]"
                />
              </div>

              <select
                aria-label="Filter users by State"
                value={userStateFilter}
                onChange={e => setUserStateFilter(e.target.value)}
                className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#582C83]"
              >
                <option value="all">State: All States</option>
                {ALL_STATES_OPTIONS.map(st => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter users by Education"
                value={userEduFilter}
                onChange={e => setUserEduFilter(e.target.value)}
                className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#582C83]"
              >
                <option value="all">Education: All Levels</option>
                {EDUCATION_LEVELS.map(ed => (
                  <option key={ed} value={ed}>
                    {ed}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter users by Competitive Exam"
                value={userExamFilter}
                onChange={e => setUserExamFilter(e.target.value)}
                className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#582C83]"
              >
                <option value="all">Exam: All Competitive Exams</option>
                {COMPETITIVE_EXAMS_LIST.map(ex => (
                  <option key={ex} value={ex}>
                    {ex}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter users by Opportunity Category"
                value={userCatFilter}
                onChange={e => setUserCatFilter(e.target.value)}
                className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#582C83]"
              >
                <option value="all">Category: All Categories</option>
                {PREFERRED_OPPORTUNITY_CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <input
                type="date"
                aria-label="Registered from date"
                value={userRegFrom}
                onChange={e => setUserRegFrom(e.target.value)}
                className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#582C83]"
                title="Registered From Date"
              />

              <div className="flex items-center gap-2">
                <input
                  type="date"
                  aria-label="Registered to date"
                  value={userRegTo}
                  onChange={e => setUserRegTo(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#582C83]"
                  title="Registered To Date"
                />
                {(userSearch ||
                  userStateFilter !== 'all' ||
                  userEduFilter !== 'all' ||
                  userExamFilter !== 'all' ||
                  userCatFilter !== 'all' ||
                  userRegFrom ||
                  userRegTo) && (
                  <button
                    type="button"
                    onClick={handleResetUserFilters}
                    className="px-2.5 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 shrink-0"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            {userErrorMsg && (
              <div className="p-3 bg-rose-50 border border-rose-300 text-rose-900 text-xs rounded-xl flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{userErrorMsg}</span>
              </div>
            )}

            {loadingUsers ? (
              <div className="py-12 text-center text-xs text-slate-500">Loading registered users...</div>
            ) : usersList.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500">
                No registered users match the selected filters.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="bg-slate-50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-3">Name & Email</th>
                      <th className="py-3 px-3">Phone</th>
                      <th className="py-3 px-3">Education</th>
                      <th className="py-3 px-3">Selected Categories / Exams</th>
                      <th className="py-3 px-3">State</th>
                      <th className="py-3 px-3">Registered</th>
                      <th className="py-3 px-3">Last Login</th>
                      <th className="py-3 px-3 text-right">Profile</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {usersList.map(u => {
                      const cats =
                        u.selectedCategories && u.selectedCategories.length > 0
                          ? u.selectedCategories
                          : u.interests || [];
                      const exams = u.selectedExams || [];
                      return (
                        <tr key={u._id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3 px-3">
                            <p className="font-semibold text-slate-900">{u.name}</p>
                            <p className="text-[11px] text-slate-400 font-mono">{u.email}</p>
                          </td>
                          <td className="py-3 px-3 font-mono text-[11px] text-slate-700 whitespace-nowrap">
                            {u.phone || '—'}
                          </td>
                          <td className="py-3 px-3">
                            <p className="font-medium text-slate-800">{u.educationLevel || 'Not set'}</p>
                            {u.course && <p className="text-[11px] text-slate-400 line-clamp-1">{u.course}</p>}
                          </td>
                          <td className="py-3 px-3 max-w-[220px]">
                            <div className="flex flex-wrap gap-1">
                              {cats.slice(0, 2).map(c => (
                                <span
                                  key={c}
                                  className="px-1.5 py-0.5 rounded bg-purple-50 text-[#582C83] border border-purple-100 text-[10px] font-medium"
                                >
                                  {c}
                                </span>
                              ))}
                              {exams.slice(0, 2).map(ex => (
                                <span
                                  key={ex}
                                  className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-100 text-[10px] font-medium"
                                >
                                  {ex}
                                </span>
                              ))}
                              {cats.length === 0 && exams.length === 0 && (
                                <span className="text-[11px] text-slate-400">None selected</span>
                              )}
                              {cats.length + exams.length > 4 && (
                                <span className="text-[10px] text-slate-500 font-medium">
                                  +{cats.length + exams.length - 4}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <p className="text-slate-800">{u.state || '—'}</p>
                            {u.district && <p className="text-[10px] text-slate-400">{u.district}</p>}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap text-[11px]">
                            {formatDateShort(u.createdAt)}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap text-[11px]">
                            {formatDateTime(u.lastLoginAt)}
                          </td>
                          <td className="py-3 px-3 text-right whitespace-nowrap">
                            <button
                              onClick={() => handleOpenUserProfile(u._id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-purple-50 hover:bg-purple-100 text-[#582C83] border border-purple-200 transition-colors"
                            >
                              <Eye className="w-3 h-3" />
                              <span>View</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 3: EXPORT USERS TO EXCEL */}
      {activeTab === 'export' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                  <span>Export Users to Excel (.xlsx)</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Download formatted Excel spreadsheets of registered users with optional filters. Credentials and password hashes are strictly excluded.
                </p>
              </div>
              <div className="text-xs font-mono font-semibold text-slate-700 bg-slate-100 px-3 py-1.5 rounded-lg self-start sm:self-auto">
                {loadingUsers ? 'Counting...' : `${usersList.length} matching record(s)`}
              </div>
            </div>

            {userActionMsg && (
              <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs rounded-xl flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{userActionMsg}</span>
              </div>
            )}
            {userErrorMsg && (
              <div className="p-3 bg-rose-50 border border-rose-300 text-rose-900 text-xs rounded-xl flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{userErrorMsg}</span>
              </div>
            )}

            {/* Export Scope Selection */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700">1. Choose Export Preset</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {[
                  { id: 'all', title: 'All Registered Users', desc: 'Export every matching user in the database' },
                  { id: 'recent', title: 'Recently Registered (7 Days)', desc: 'Users who joined within the past 7 days' },
                  { id: 'state', title: 'Filter by State', desc: 'Export users from a selected State' },
                  { id: 'education', title: 'Filter by Education', desc: 'Export users by qualification level' },
                  { id: 'exam', title: 'Filter by Competitive Exam', desc: 'Export users targeting a specific exam' },
                  { id: 'category', title: 'Filter by Opportunity Category', desc: 'Export users by interest category' }
                ].map(option => {
                  const selected = exportPreset === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setExportPreset(option.id as any)}
                      className={`p-3.5 rounded-xl border text-left transition-all ${
                        selected
                          ? 'border-[#582C83] bg-purple-50/70 ring-1 ring-[#582C83]'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <p className="text-xs font-bold text-slate-900">{option.title}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{option.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional Filter Controls */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-700">2. Refine Filters (Optional)</label>
                {(userStateFilter !== 'all' ||
                  userEduFilter !== 'all' ||
                  userExamFilter !== 'all' ||
                  userCatFilter !== 'all' ||
                  userRegFrom ||
                  userRegTo) && (
                  <button
                    type="button"
                    onClick={handleResetUserFilters}
                    className="text-[11px] font-semibold text-[#582C83] hover:underline"
                  >
                    Clear All Filters
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <select
                  aria-label="Export State filter"
                  value={userStateFilter}
                  onChange={e => setUserStateFilter(e.target.value)}
                  className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#582C83]"
                >
                  <option value="all">State: All States</option>
                  {ALL_STATES_OPTIONS.map(st => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Export Education filter"
                  value={userEduFilter}
                  onChange={e => setUserEduFilter(e.target.value)}
                  className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#582C83]"
                >
                  <option value="all">Education: All Levels</option>
                  {EDUCATION_LEVELS.map(ed => (
                    <option key={ed} value={ed}>
                      {ed}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Export Exam filter"
                  value={userExamFilter}
                  onChange={e => setUserExamFilter(e.target.value)}
                  className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#582C83]"
                >
                  <option value="all">Exam: All Competitive Exams</option>
                  {COMPETITIVE_EXAMS_LIST.map(ex => (
                    <option key={ex} value={ex}>
                      {ex}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Export Category filter"
                  value={userCatFilter}
                  onChange={e => setUserCatFilter(e.target.value)}
                  className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#582C83]"
                >
                  <option value="all">Category: All Categories</option>
                  {PREFERRED_OPPORTUNITY_CATEGORIES.map(cat => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>

                <input
                  type="date"
                  aria-label="Export registered from date"
                  value={userRegFrom}
                  onChange={e => setUserRegFrom(e.target.value)}
                  className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#582C83]"
                  title="Registered From Date"
                />

                <input
                  type="date"
                  aria-label="Export registered to date"
                  value={userRegTo}
                  onChange={e => setUserRegTo(e.target.value)}
                  className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#582C83]"
                  title="Registered To Date"
                />
              </div>
            </div>

            {/* Columns Preview + Download CTA */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-bold text-slate-900">Included Excel Columns (Sanitized)</p>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  User ID, Full Name, Email Address, Phone Number, Date of Birth, State, District, Educational Qualification, Current Course, Selected Exams, Selected Categories, Profile Status, Role, Registration Date, Last Login Date.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportUsersExcel}
                disabled={exportingExcel}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 rounded-xl transition-colors shadow-xs shrink-0"
              >
                <Download className="w-4 h-4" />
                <span>{exportingExcel ? 'Generating .xlsx...' : 'Download Excel (.xlsx)'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 4: USER FEEDBACK */}
      {activeTab === 'feedback' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <MessageSquareHeart className="w-4 h-4 text-[#582C83]" />
                <span>User Feedback ({feedbackList.length})</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Inspect citizen reviews, reported issues, and mark submissions as reviewed or resolved.
              </p>
            </div>
            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setActiveTab('feedback-analytics')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#582C83] bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-lg"
              >
                <PieChart className="w-3.5 h-3.5" />
                <span>View Analytics</span>
              </button>
              <button
                onClick={() => loadFeedback(false)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {/* Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 bg-slate-50/70 p-4 rounded-xl border border-slate-200/80">
            <div className="lg:col-span-2 relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={fbSearch}
                onChange={e => setFbSearch(e.target.value)}
                placeholder="Search citizen name, email, ref code, or text..."
                className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#582C83]"
              />
            </div>

            <select
              aria-label="Filter feedback by Star Rating"
              value={fbRating}
              onChange={e => setFbRating(e.target.value)}
              className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#582C83]"
            >
              <option value="all">Rating: All Stars</option>
              <option value="5">5 Stars</option>
              <option value="4">4 Stars</option>
              <option value="3">3 Stars</option>
              <option value="2">2 Stars</option>
              <option value="1">1 Star</option>
            </select>

            <select
              aria-label="Filter feedback by Status"
              value={fbStatus}
              onChange={e => setFbStatus(e.target.value)}
              className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#582C83]"
            >
              <option value="all">Status: All</option>
              <option value="pending">Pending</option>
              <option value="reviewed">Reviewed</option>
              <option value="resolved">Resolved</option>
            </select>

            <select
              aria-label="Filter feedback by Reported Issue"
              value={fbIssue}
              onChange={e => setFbIssue(e.target.value)}
              className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#582C83]"
            >
              <option value="all">Issue: All Issues</option>
              {ISSUE_OPTIONS.map(iss => (
                <option key={iss} value={iss}>
                  {iss}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={fbUnreadOnly}
                  onChange={e => setFbUnreadOnly(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-[#582C83] focus:ring-[#582C83]"
                />
                <span>Unread Only</span>
              </label>
            </div>

            <div className="lg:col-span-2 flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <input
                type="date"
                value={fbDateFrom}
                onChange={e => setFbDateFrom(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                title="From submission date"
              />
              <span className="text-xs text-slate-400">to</span>
              <input
                type="date"
                value={fbDateTo}
                onChange={e => setFbDateTo(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                title="To submission date"
              />
            </div>
          </div>

          {feedbackActionMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs rounded-xl flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{feedbackActionMsg}</span>
            </div>
          )}

          {loadingFeedback ? (
            <div className="py-12 text-center text-xs text-slate-500">Loading feedback records...</div>
          ) : feedbackList.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              No feedback entries match your current filter criteria.
            </div>
          ) : (
            <div className="space-y-3">
              {feedbackList.map(fb => {
                const isUnread = !fb.adminRead;
                const problems = (fb.reportedProblems || []).filter(p => p !== 'No Problems');
                return (
                  <div
                    key={fb._id}
                    className={`p-4 rounded-xl border transition-all space-y-3 ${
                      isUnread
                        ? 'border-l-4 border-l-[#582C83] border-purple-200 bg-purple-50/30'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {isUnread && (
                          <span className="px-2 py-0.5 rounded bg-[#582C83] text-white text-[10px] font-bold uppercase">
                            Unread
                          </span>
                        )}
                        <span className="font-mono text-[11px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                          {fb.referenceCode}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-900 font-bold text-xs">
                          <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                          {fb.rating}/5
                        </span>
                        <span className="text-xs font-bold text-slate-900">{fb.name}</span>
                        <span className="text-[11px] text-slate-500 font-mono">({fb.email})</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                            fb.status === 'resolved'
                              ? 'bg-emerald-100 text-emerald-800'
                              : fb.status === 'reviewed' || fb.status === 'in_review'
                              ? 'bg-purple-100 text-purple-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {fb.status}
                        </span>
                        <span className="text-[11px] text-slate-400 font-mono">
                          {formatDateTime(fb.createdAt)}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      {(fb.suggestions || fb.message) && (
                        <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                          <p className="text-[10px] font-bold uppercase text-slate-400 mb-1">
                            Suggestions / Feedback
                          </p>
                          <p className="text-slate-800">{fb.suggestions || fb.message}</p>
                        </div>
                      )}
                      {(problems.length > 0 || fb.problemDescription) && (
                        <div className="p-3 rounded-lg bg-rose-50/70 border border-rose-100">
                          <p className="text-[10px] font-bold uppercase text-rose-500 mb-1">
                            Reported Problems
                          </p>
                          {problems.length > 0 && (
                            <div className="flex flex-wrap gap-1 mb-1">
                              {problems.map(p => (
                                <span
                                  key={p}
                                  className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-900 text-[10px] font-semibold"
                                >
                                  {p}
                                </span>
                              ))}
                            </div>
                          )}
                          {fb.problemDescription && (
                            <p className="text-rose-950">{fb.problemDescription}</p>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                      <div className="flex flex-wrap items-center gap-3">
                        {fb.usageFrequency && <span>Usage: <strong>{fb.usageFrequency}</strong></span>}
                        {fb.discoveredOpportunity && (
                          <span>Found Opportunity: <strong>{fb.discoveredOpportunity}</strong></span>
                        )}
                        {fb.informationAccuracy && (
                          <span>Accuracy: <strong>{fb.informationAccuracy}</strong></span>
                        )}
                        {fb.recommendation && (
                          <span>Recommend: <strong>{fb.recommendation}</strong></span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleOpenFeedbackModal(fb)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Inspect</span>
                        </button>
                        {fb.status !== 'reviewed' && fb.status !== 'resolved' && (
                          <button
                            onClick={() => handleUpdateFeedbackStatus(fb._id, 'reviewed')}
                            className="px-2.5 py-1 rounded-lg bg-purple-100 hover:bg-purple-200 text-purple-900 font-semibold"
                          >
                            Mark Reviewed
                          </button>
                        )}
                        {fb.status !== 'resolved' && (
                          <button
                            onClick={() => handleUpdateFeedbackStatus(fb._id, 'resolved')}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                          >
                            Mark Resolved
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SECTION 5: FEEDBACK ANALYTICS */}
      {activeTab === 'feedback-analytics' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <PieChart className="w-4 h-4 text-[#582C83]" />
                <span>Feedback Analytics</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Aggregated citizen satisfaction scores, top requested features, and recurring issue trends.
              </p>
            </div>
            <button
              onClick={() => loadFeedback(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh Analytics</span>
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200">
              <span className="text-xs text-slate-500">Total Feedback</span>
              <p className="text-2xl font-bold font-mono text-slate-900 mt-1">
                {feedbackAnalytics?.totalFeedback ?? 0}
              </p>
              <p className="text-[11px] text-purple-700 font-medium mt-0.5">
                {feedbackAnalytics?.unreadCount ?? 0} unread &bull; {feedbackAnalytics?.resolvedCount ?? 0} resolved
              </p>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Average Rating</span>
                <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
              </div>
              <p className="text-2xl font-bold font-mono text-slate-900 mt-1">
                {feedbackAnalytics?.averageRating ?? 0}
                <span className="text-xs font-normal text-slate-400"> / 5</span>
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">From rated user reviews</p>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Positive Reviews</span>
                <ThumbsUp className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-2xl font-bold font-mono text-emerald-700 mt-1">
                {feedbackAnalytics?.positiveReviews ?? 0}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">4★ & 5★ citizen ratings</p>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Negative Reviews</span>
                <ThumbsDown className="w-4 h-4 text-rose-600" />
              </div>
              <p className="text-2xl font-bold font-mono text-rose-700 mt-1">
                {feedbackAnalytics?.negativeReviews ?? 0}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">1★ & 2★ critical feedback</p>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 col-span-2 lg:col-span-1">
              <span className="text-xs text-slate-500">Recommend Rate</span>
              <p className="text-2xl font-bold font-mono text-[#582C83] mt-1">
                {feedbackAnalytics?.definitelyRecommendPercentage ?? 0}%
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {feedbackAnalytics?.positiveRecommendPercentage ?? 0}% Definitely / Maybe
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900">Rating Distribution</h3>
              <div className="space-y-2.5 pt-1">
                {starCounts.map(item => (
                  <div key={item.star} className="flex items-center gap-2.5 text-xs">
                    <span className="w-10 font-mono font-semibold text-slate-700">{item.star} ★</span>
                    <div className="flex-1 bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-amber-400 h-2 rounded-full"
                        style={{ width: `${item.count > 0 ? Math.max(8, Math.round((item.count / maxStarCount) * 100)) : 0}%` }}
                      />
                    </div>
                    <span className="w-8 text-right font-mono font-bold text-slate-800">{item.count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900">Most Appreciated Features</h3>
              {!feedbackAnalytics?.mostRequestedFeatures?.length ? (
                <p className="text-xs text-slate-400 py-4">No feature preferences recorded yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {feedbackAnalytics.mostRequestedFeatures.slice(0, 6).map(item => {
                    const max = feedbackAnalytics.mostRequestedFeatures[0]?.count || 1;
                    const width = Math.max(8, Math.round((item.count / max) * 100));
                    return (
                      <div key={item.name} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-700">{item.name}</span>
                          <span className="font-mono font-bold text-slate-900">{item.count}</span>
                        </div>
                        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div className="bg-[#582C83] h-2 rounded-full" style={{ width: `${width}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">Most Reported Problems</h3>
                {feedbackAnalytics && (
                  <span className="text-[11px] text-slate-500">
                    Found: <strong>{feedbackAnalytics.discoveryBreakdown.yes}</strong> Yes /{' '}
                    <strong>{feedbackAnalytics.discoveryBreakdown.exploring}</strong> Exploring
                  </span>
                )}
              </div>
              {!feedbackAnalytics?.mostReportedProblems?.length ? (
                <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                  Zero technical or information problems reported so far.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {feedbackAnalytics.mostReportedProblems.slice(0, 6).map(item => {
                    const max = feedbackAnalytics.mostReportedProblems[0]?.count || 1;
                    const width = Math.max(8, Math.round((item.count / max) * 100));
                    return (
                      <div key={item.name} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-rose-900">{item.name}</span>
                          <span className="font-mono font-bold text-rose-700">{item.count}</span>
                        </div>
                        <div className="w-full bg-rose-50 h-2 rounded-full overflow-hidden">
                          <div className="bg-rose-600 h-2 rounded-full" style={{ width: `${width}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 6: USER ENGAGEMENT */}
      {activeTab === 'engagement' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#582C83]" />
                <span>User Engagement</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Real-time metrics computed from authenticated sessions, bookmarks, tracked applications, and activity logs.
              </p>
            </div>
            <button
              onClick={loadEngagement}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh Metrics</span>
            </button>
          </div>

          {loadingEngagement ? (
            <div className="py-12 text-center text-xs text-slate-500 bg-white rounded-2xl border border-slate-200">
              Computing engagement metrics...
            </div>
          ) : engagement ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200">
                  <span className="text-xs text-slate-500">Total Registered Users</span>
                  <p className="text-2xl font-bold font-mono text-slate-900 mt-1">
                    {engagement.totalRegisteredUsers}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">All persisted accounts</p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200">
                  <span className="text-xs text-slate-500">Daily Active Users (24h)</span>
                  <p className="text-2xl font-bold font-mono text-emerald-700 mt-1">
                    {engagement.dailyActiveUsers}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Authenticated activity in last 24h</p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200">
                  <span className="text-xs text-slate-500">Weekly Active Users (7d)</span>
                  <p className="text-2xl font-bold font-mono text-[#582C83] mt-1">
                    {engagement.weeklyActiveUsers}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Active users over rolling 7 days</p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200">
                  <span className="text-xs text-slate-500">Monthly Active Users (30d)</span>
                  <p className="text-2xl font-bold font-mono text-blue-700 mt-1">
                    {engagement.monthlyActiveUsers}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Active users over rolling 30 days</p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200">
                  <span className="text-xs text-slate-500">New Registrations</span>
                  <p className="text-2xl font-bold font-mono text-slate-900 mt-1">
                    {engagement.newRegistrations7d}{' '}
                    <span className="text-xs font-normal text-slate-400">(7d)</span>
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Today: {engagement.newRegistrationsToday} &bull; 30d: {engagement.newRegistrations30d}
                  </p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200">
                  <span className="text-xs text-slate-500">Returning Users</span>
                  <p className="text-2xl font-bold font-mono text-indigo-700 mt-1">
                    {engagement.returningUsers}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Repeat logins or multi-day sessions
                  </p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-slate-500">Saved Opportunities</span>
                    <p className="text-2xl font-bold font-mono text-slate-900 mt-1">
                      {engagement.totalSavedOpportunities}
                    </p>
                  </div>
                  <Bookmark className="w-6 h-6 text-[#582C83]/70" />
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-slate-500">Application Tracker Entries</span>
                    <p className="text-2xl font-bold font-mono text-slate-900 mt-1">
                      {engagement.totalApplicationTrackerEntries}
                    </p>
                  </div>
                  <FileCheck className="w-6 h-6 text-emerald-600/70" />
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-slate-500">Feedback Submissions</span>
                    <p className="text-2xl font-bold font-mono text-slate-900 mt-1">
                      {engagement.feedbackSubmissionCount}
                    </p>
                  </div>
                  <MessageSquareHeart className="w-6 h-6 text-amber-500/80" />
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <h3 className="text-sm font-bold text-slate-900">Recorded User Activity Breakdown</h3>
                {engagement.activityBreakdown.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No activity events logged yet. Events record when users register, sign in, save opportunities, track applications, or submit feedback.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {engagement.activityBreakdown.map(ev => (
                      <div
                        key={ev.eventType}
                        className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between"
                      >
                        <span className="text-xs font-semibold text-slate-800 capitalize">
                          {ev.eventType.replace(/_/g, ' ')}
                        </span>
                        <span className="font-mono font-bold text-sm text-[#582C83]">{ev.count}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : null}
        </div>
      )}

      {/* MODAL 1: CITIZEN ACCOUNT PROFILE VIEWER (Read-Only) */}
      {(selectedUserModal || loadingUserModal) && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Citizen Account Profile</h3>
                <p className="text-[11px] text-slate-500">
                  Read-only inspection (credentials omitted)
                </p>
              </div>
              <button
                onClick={() => setSelectedUserModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {loadingUserModal && !selectedUserModal ? (
              <div className="py-10 text-center text-xs text-slate-500">Loading user profile...</div>
            ) : selectedUserModal ? (
              <div className="space-y-5 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div>
                    <span className="text-[10px] uppercase text-slate-400 font-semibold block">Full Name</span>
                    <span className="font-bold text-slate-900">{selectedUserModal.user.name}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase text-slate-400 font-semibold block">Unique User ID</span>
                    <span className="font-mono text-slate-700">{selectedUserModal.user._id}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase text-slate-400 font-semibold block">Email Address</span>
                    <span className="font-mono text-slate-800">{selectedUserModal.user.email}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase text-slate-400 font-semibold block">Phone Number</span>
                    <span className="font-mono text-slate-800">{selectedUserModal.user.phone || 'Not provided'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase text-slate-400 font-semibold block">Date of Birth / Gender</span>
                    <span className="text-slate-800">
                      {selectedUserModal.user.dateOfBirth || '—'} ({selectedUserModal.user.gender || '—'})
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase text-slate-400 font-semibold block">State & District</span>
                    <span className="text-slate-800">
                      {selectedUserModal.user.state || '—'}
                      {selectedUserModal.user.district ? `, ${selectedUserModal.user.district}` : ''}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase text-slate-400 font-semibold block">Education & Course</span>
                    <span className="text-slate-800">
                      {selectedUserModal.user.educationLevel || '—'}
                      {selectedUserModal.user.course ? ` — ${selectedUserModal.user.course}` : ''}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase text-slate-400 font-semibold block">Category / Income</span>
                    <span className="text-slate-800">
                      {selectedUserModal.user.category || '—'} / {selectedUserModal.user.incomeRange || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase text-slate-400 font-semibold block">Registration Date</span>
                    <span className="text-slate-800">{formatDateTime(selectedUserModal.user.createdAt)}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase text-slate-400 font-semibold block">Last Login & Logins</span>
                    <span className="text-slate-800">
                      {formatDateTime(selectedUserModal.user.lastLoginAt)} ({selectedUserModal.user.loginCount ?? 0} logins)
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 rounded-xl border border-slate-200 text-center">
                    <span className="text-[11px] text-slate-500 block">Saved Opportunities</span>
                    <span className="text-lg font-bold font-mono text-[#582C83]">
                      {selectedUserModal.activitySummary.savedCount}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl border border-slate-200 text-center">
                    <span className="text-[11px] text-slate-500 block">Tracked Applications</span>
                    <span className="text-lg font-bold font-mono text-emerald-700">
                      {selectedUserModal.activitySummary.trackedApplicationsCount}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl border border-slate-200 text-center">
                    <span className="text-[11px] text-slate-500 block">Feedback Submitted</span>
                    <span className="text-lg font-bold font-mono text-slate-900">
                      {selectedUserModal.activitySummary.feedbackCount}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-[11px] font-bold uppercase text-slate-500 block">
                    Selected Opportunity Categories
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {(selectedUserModal.user.selectedCategories?.length
                      ? selectedUserModal.user.selectedCategories
                      : selectedUserModal.user.interests || []
                    ).map(cat => (
                      <span
                        key={cat}
                        className="px-2.5 py-1 rounded-lg bg-purple-50 text-[#582C83] border border-purple-200 font-medium"
                      >
                        {cat}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-[11px] font-bold uppercase text-slate-500 block">
                    Selected Exam Categories
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {(selectedUserModal.user.selectedExams || []).length === 0 ? (
                      <span className="text-slate-400">No competitive exams selected</span>
                    ) : (
                      (selectedUserModal.user.selectedExams || []).map(ex => (
                        <span
                          key={ex}
                          className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-900 border border-emerald-200 font-medium"
                        >
                          {ex}
                        </span>
                      ))
                    )}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* MODAL 2: FEEDBACK DETAIL & MODERATION */}
      {selectedFeedbackModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-xl text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-800">
                  {selectedFeedbackModal.referenceCode}
                </span>
                <span className="inline-flex items-center gap-1 font-bold text-amber-800">
                  <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                  {selectedFeedbackModal.rating}/5
                </span>
              </div>
              <button
                onClick={() => setSelectedFeedbackModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div>
                <span className="text-[10px] uppercase text-slate-400 font-semibold block">Submitted By</span>
                <span className="font-bold text-slate-900">{selectedFeedbackModal.name}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase text-slate-400 font-semibold block">Email</span>
                <span className="font-mono text-slate-700">{selectedFeedbackModal.email}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase text-slate-400 font-semibold block">Contact Permission</span>
                <span className="text-slate-800">
                  {selectedFeedbackModal.contactPermission
                    ? `Granted (${selectedFeedbackModal.phone || selectedFeedbackModal.email})`
                    : 'Not requested'}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase text-slate-400 font-semibold block">Usage Frequency</span>
                <span className="text-slate-800">{selectedFeedbackModal.usageFrequency || 'Not specified'}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase text-slate-400 font-semibold block">Discovered Opportunity</span>
                <span className="text-slate-800">{selectedFeedbackModal.discoveredOpportunity || 'Not specified'}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase text-slate-400 font-semibold block">Accuracy Rating</span>
                <span className="text-slate-800">{selectedFeedbackModal.informationAccuracy || 'Not specified'}</span>
              </div>
            </div>

            {selectedFeedbackModal.usefulFeatures && selectedFeedbackModal.usefulFeatures.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold uppercase text-slate-500 block">
                  Most Useful Features Selected
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {selectedFeedbackModal.usefulFeatures.map(f => (
                    <span
                      key={f}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-900 border border-emerald-200 font-medium"
                    >
                      <Check className="w-3 h-3" />
                      {f}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {(selectedFeedbackModal.suggestions || selectedFeedbackModal.message) && (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">
                  Citizen Suggestions & Comments
                </span>
                <p className="text-slate-800 leading-relaxed">
                  {selectedFeedbackModal.suggestions || selectedFeedbackModal.message}
                </p>
              </div>
            )}

            {((selectedFeedbackModal.reportedProblems &&
              selectedFeedbackModal.reportedProblems.some(p => p !== 'No Problems')) ||
              selectedFeedbackModal.problemDescription) && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 space-y-1.5">
                <span className="text-[10px] font-bold uppercase text-rose-600 block">
                  Reported Problems
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(selectedFeedbackModal.reportedProblems || [])
                    .filter(p => p !== 'No Problems')
                    .map(p => (
                      <span key={p} className="px-2 py-0.5 rounded bg-rose-100 text-rose-900 font-semibold">
                        {p}
                      </span>
                    ))}
                </div>
                {selectedFeedbackModal.problemDescription && (
                  <p className="text-rose-950 leading-relaxed">{selectedFeedbackModal.problemDescription}</p>
                )}
              </div>
            )}

            <div className="space-y-1.5 pt-1">
              <label className="text-[11px] font-bold uppercase text-slate-500 block">
                Admin Response / Resolution Notes (Optional)
              </label>
              <textarea
                rows={3}
                value={adminResponseDraft}
                onChange={e => setAdminResponseDraft(e.target.value)}
                placeholder="Write a helpful response or internal resolution note..."
                className="w-full p-3 rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-[#582C83]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={savingFeedbackStatus}
                onClick={() =>
                  handleUpdateFeedbackStatus(selectedFeedbackModal._id, 'reviewed', adminResponseDraft)
                }
                className="px-4 py-2 rounded-xl font-semibold bg-purple-100 hover:bg-purple-200 text-purple-900"
              >
                Mark Reviewed
              </button>
              <button
                type="button"
                disabled={savingFeedbackStatus}
                onClick={() =>
                  handleUpdateFeedbackStatus(selectedFeedbackModal._id, 'resolved', adminResponseDraft)
                }
                className="px-4 py-2 rounded-xl font-bold bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                Mark Resolved
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
