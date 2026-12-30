import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Sparkles, 
  Clock, 
  Bookmark, 
  Bell, 
  ArrowRight, 
  UserCheck, 
  Rocket, 
  CheckSquare, 
  Calendar,
  ExternalLink,
  ChevronRight,
  AlertCircle,
  MessageSquareHeart
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { useLanguage } from '../context/LanguageContext';
import { api } from '../services/api';
import { Opportunity, TrackedApplication } from '../types/index';
import { OpportunityCard } from '../components/OpportunityCard';
import { OfficialDisclaimer } from '../components/OfficialDisclaimer';
import { resolveEffectiveQualification } from '../utils/qualificationHelper';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { notifications, unreadCount } = useNotifications();
  const { t, language } = useLanguage();

  const [recommended, setRecommended] = useState<Opportunity[]>([]);
  const [allOpportunities, setAllOpportunities] = useState<Opportunity[]>([]);
  const [savedOpportunities, setSavedOpportunities] = useState<Opportunity[]>([]);
  const [trackedApplications, setTrackedApplications] = useState<TrackedApplication[]>([]);
  const [activeTab, setActiveTab] = useState<'recommended' | 'closing_soon' | 'saved' | 'upcoming' | 'schemes' | 'scholarships' | 'exams' | 'jobs' | 'entrepreneurship'>('recommended');
  const [missingProfileFields, setMissingProfileFields] = useState<string[]>([]);
  const [incompleteProfilePrompt, setIncompleteProfilePrompt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const isVisibleEligibleItem = (o: Opportunity) =>
    o.strictEligibilityStatus !== 'Not Eligible' &&
    o.effectiveStatus !== 'Closed' &&
    o.status !== 'Closed';

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        setLoading(true);
        const [recRes, allRes, savedRes, appRes] = await Promise.all([
          api.opportunities.getRecommended(),
          api.opportunities.getAll({ sort: 'deadline_asc' }),
          api.saved.getAll(),
          api.applications.getAll().catch(() => ({ success: false, applications: [] }))
        ]);

        if (recRes.success && Array.isArray(recRes.recommendations)) {
          setRecommended(recRes.recommendations.filter(isVisibleEligibleItem));
        }
        if (allRes.success && Array.isArray(allRes.opportunities)) {
          setAllOpportunities(allRes.opportunities.filter(isVisibleEligibleItem));
        }
        const combinedMissing = Array.from(
          new Set<string>([
            ...(Array.isArray(recRes?.missingProfileFields) ? recRes.missingProfileFields : []),
            ...(Array.isArray(allRes?.missingProfileFields) ? allRes.missingProfileFields : [])
          ])
        );
        setMissingProfileFields(combinedMissing);
        setIncompleteProfilePrompt(recRes?.incompleteProfilePrompt || allRes?.incompleteProfilePrompt || null);
        if (savedRes.success && savedRes.saved) {
          setSavedOpportunities(savedRes.saved);
        }
        if (appRes?.success && appRes.applications) {
          setTrackedApplications(appRes.applications);
        }
      } catch (err: any) {
        console.warn('Dashboard data fetch notification:', err?.message || err);
      } finally {
        setLoading(false);
      }
    };
    loadDashboardData();
  }, [user]);

  // Derived opportunities lists
  const closingSoonList = allOpportunities.filter(o => {
    if (!o.applicationDeadline || isNaN(new Date(o.applicationDeadline).getTime())) return false;
    const diff = Math.ceil((new Date(o.applicationDeadline).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
    return diff >= 0 && diff <= 7;
  });

  const upcomingList = allOpportunities.filter(o => {
    if (o.status === 'Upcoming') return true;
    if (o.applicationStartDate && !isNaN(new Date(o.applicationStartDate).getTime())) {
      return new Date(o.applicationStartDate) > new Date();
    }
    return false;
  });

  const schemesList = allOpportunities.filter(o => o.type === 'Government Scheme' || o.type === 'Welfare');
  const scholarshipsList = allOpportunities.filter(o => o.type === 'Scholarship' || o.type === 'Education');
  const examsList = allOpportunities.filter(o => o.type === 'Competitive Exam' || o.type === 'Entrance Exam');
  const jobsList = allOpportunities.filter(o => o.type === 'Government Job');
  const entrepreneurshipList = allOpportunities.filter(o => o.type === 'Entrepreneurship' || o.type === 'Self Employment' || o.type === 'Skill Development');

  // Compute profile readiness percentage
  const profileFields = [
    user?.name,
    user?.dateOfBirth,
    user?.gender,
    user?.state,
    user?.educationLevel,
    user?.course,
    user?.category,
    user?.incomeRange,
    user?.interests && user.interests.length > 0
  ];
  const completedFields = profileFields.filter(Boolean).length;
  const completionPercent = (user?.isProfileComplete || user?.profileCompleted)
    ? 100
    : Math.round((completedFields / profileFields.length) * 100);

  const getDisplayedOpportunities = () => {
    switch (activeTab) {
      case 'recommended':
        return recommended;
      case 'closing_soon':
        return closingSoonList;
      case 'saved':
        return savedOpportunities;
      case 'upcoming':
        return upcomingList;
      case 'schemes':
        return schemesList;
      case 'scholarships':
        return scholarshipsList;
      case 'exams':
        return examsList;
      case 'jobs':
        return jobsList;
      case 'entrepreneurship':
        return entrepreneurshipList;
      default:
        return recommended;
    }
  };

  const displayedList = getDisplayedOpportunities();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Welcome Hero Card */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xs">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-purple-50 text-[#582C83] text-xs font-semibold border border-purple-100">
            <UserCheck className="w-3.5 h-3.5 text-[#582C83]" />
            <span>{t('dash_profileActive')}</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            {t('dash_welcome')}, {user?.name.split(' ')[0] || 'Citizen'}!
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 max-w-2xl leading-relaxed">
            {language === 'ta'
              ? 'உங்கள் கல்வி, இருப்பிடம் மற்றும் ஆர்வங்களின் அடிப்படையில் தனிப்பயனாக்கப்பட்ட அரசு வாய்ப்புகள் கீழே வரிசைப்படுத்தப்பட்டுள்ளன.'
              : 'Verified government opportunities tailored strictly to your verified qualification, state domicile, and interests.'}
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-2 text-xs text-slate-600">
            <span className="font-semibold text-slate-900">{language === 'ta' ? 'சுயவிவர அளவுகோல்கள்:' : 'Active Profile:'}</span>
            <span>{user?.state || 'All India'}</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>
              {user?.educationLevel || 'Education'} {user?.course ? `(${user.course})` : ''}
              {resolveEffectiveQualification(user).isDowngradedTo12th && (
                <span className="ml-1 text-[#582C83] font-medium">
                  · Eligible as 12th Std (HSC)
                </span>
              )}
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>{user?.category || 'General'}</span>
            {user?.incomeRange && (
              <>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span>{user.incomeRange}</span>
              </>
            )}
          </div>
        </div>

        {/* Profile Readiness Widget */}
        <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-5 w-full md:w-72 shrink-0 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-800">{t('dash_readiness')}</span>
            <span className="font-mono font-bold text-[#582C83] tabular-nums">{completionPercent}%</span>
          </div>
          <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
            <div
              className="bg-[#582C83] h-2 rounded-full transition-all duration-500"
              style={{ width: `${completionPercent}%` }}
            ></div>
          </div>
          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] text-slate-500">
              {completionPercent === 100 
                ? (language === 'ta' ? 'முழுமையான சுயவிவரம்' : 'Fully configured') 
                : (language === 'ta' ? 'விவரங்களைச் சேர்க்கவும்' : 'Update for accurate matches')}
            </span>
            <Link
              to="/profile"
              className="text-xs font-bold text-[#582C83] hover:underline"
            >
              {language === 'ta' ? 'திருத்து' : 'Edit Profile'}
            </Link>
          </div>
        </div>
      </div>

      {/* Official Transparency Disclaimer */}
      <OfficialDisclaimer compact />

      {/* Incomplete Profile Prompt (only when relevant mandatory fields are missing) */}
      {(missingProfileFields.length > 0 || incompleteProfilePrompt) && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-amber-950">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-bold">Complete Required Profile Details for Exact Eligibility</p>
              <p className="text-amber-800 leading-relaxed">
                {incompleteProfilePrompt ||
                  `Please add your ${missingProfileFields.join(', ')} to verify full eligibility and receive personalized alerts.`}
              </p>
            </div>
          </div>
          <Link
            to="/profile"
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white shrink-0 self-start sm:self-auto transition-colors"
          >
            Complete Profile →
          </Link>
        </div>
      )}

      {/* Activity Summary Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs hover:border-purple-200 transition-colors">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span className="font-medium">{language === 'ta' ? 'பொருந்தியவை' : 'Matched for You'}</span>
            <Sparkles className="w-4 h-4 text-[#582C83]" />
          </div>
          <p className="text-2xl font-black font-mono text-slate-900 mt-2 tabular-nums">
            {recommended.length}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Verified eligible & subscribed</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs hover:border-amber-200 transition-colors">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span className="font-medium">{language === 'ta' ? 'விரைவில் முடிபவை' : 'Closing Soon'}</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-black font-mono text-amber-700 mt-2 tabular-nums">
            {closingSoonList.length}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Application deadline ≤ 7 days</p>
        </div>

        <Link
          to="/tracker"
          className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs hover:border-emerald-300 transition-colors group block"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span className="font-medium group-hover:text-emerald-800 transition-colors">
              {language === 'ta' ? 'விண்ணப்ப டிராக்கர்' : 'Tracked Applications'}
            </span>
            <CheckSquare className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-black font-mono text-emerald-800 mt-2 tabular-nums">
            {trackedApplications.length}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1 group-hover:text-emerald-700">
            <span>Manage pipeline</span>
            <ArrowRight className="w-3 h-3" />
          </p>
        </Link>

        <Link
          to="/saved"
          className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs hover:border-purple-200 transition-colors group block"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span className="font-medium group-hover:text-[#582C83] transition-colors">
              {language === 'ta' ? 'சேமிக்கப்பட்டவை' : 'Bookmarks'}
            </span>
            <Bookmark className="w-4 h-4 text-[#582C83]" />
          </div>
          <p className="text-2xl font-black font-mono text-slate-900 mt-2 tabular-nums">
            {savedOpportunities.length}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1 group-hover:text-purple-700">
            <span>View bookmarks</span>
            <ArrowRight className="w-3 h-3" />
          </p>
        </Link>
      </div>

      {/* Active Application Tracker Spotlight (if user has active tracked applications) */}
      {trackedApplications.length > 0 && (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 space-y-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckSquare className="w-5 h-5 text-emerald-600" />
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                {language === 'ta' ? 'உங்கள் தீவிர விண்ணப்பங்கள்' : 'Active Application Tracker Pipeline'}
              </h2>
            </div>
            <Link
              to="/tracker"
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-900 flex items-center gap-1"
            >
              <span>{language === 'ta' ? 'முழு டிராக்கர்' : 'Open Tracker'}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {trackedApplications.slice(0, 3).map((app) => (
              <div
                key={app._id}
                className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl space-y-2 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                    app.status === 'Applied'
                      ? 'bg-emerald-100 text-emerald-800'
                      : app.status === 'In Progress'
                      ? 'bg-purple-100 text-purple-800'
                      : 'bg-blue-100 text-blue-800'
                  }`}>
                    {app.status}
                  </span>
                  {app.examDate && (
                    <span className="text-[10px] font-mono text-slate-500">
                      Exam: {app.examDate}
                    </span>
                  )}
                </div>
                <p className="font-semibold text-slate-900 line-clamp-1">
                  {app.stageName || 'Application Entry'}
                </p>
                {app.notes && (
                  <p className="text-slate-500 text-[11px] line-clamp-1">
                    {app.notes}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Opportunities View With Segmented Controls */}
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/90 pb-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
            {[
              { id: 'recommended', label: language === 'ta' ? 'பரிந்துரைக்கப்பட்டவை' : 'Matched for You', count: recommended.length },
              { id: 'closing_soon', label: language === 'ta' ? 'விரைவில் முடிபவை' : 'Closing Soon', count: closingSoonList.length },
              { id: 'saved', label: language === 'ta' ? 'சேமிக்கப்பட்டவை' : 'Saved', count: savedOpportunities.length },
              { id: 'upcoming', label: language === 'ta' ? 'வரவிருப்பவை' : 'Upcoming', count: upcomingList.length },
              { id: 'schemes', label: language === 'ta' ? 'நலத்திட்டங்கள்' : 'Govt Schemes', count: schemesList.length },
              { id: 'scholarships', label: language === 'ta' ? 'உதவித்தொகை' : 'Scholarships', count: scholarshipsList.length },
              { id: 'exams', label: language === 'ta' ? 'தேர்வுகள்' : 'Exams', count: examsList.length },
              { id: 'jobs', label: language === 'ta' ? 'வேலைவாய்ப்பு' : 'Govt Jobs', count: jobsList.length },
              { id: 'entrepreneurship', label: language === 'ta' ? 'தொழில்முனைவு' : 'MSME & Startups', count: entrepreneurshipList.length },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 flex items-center gap-1.5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-purple-600 ${
                  activeTab === tab.id
                    ? 'bg-[#582C83] text-white shadow-xs'
                    : 'bg-white text-slate-700 border border-slate-200/90 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span>{tab.label}</span>
                <span className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-full tabular-nums ${
                  activeTab === tab.id ? 'bg-purple-900 text-purple-200' : 'bg-slate-100 text-slate-600'
                }`}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          <Link
            to="/opportunities"
            className="text-xs font-bold text-[#582C83] hover:underline flex items-center gap-1 shrink-0 self-end sm:self-auto"
          >
            <span>{language === 'ta' ? 'முழு பட்டியல்' : 'Explore All Opportunities'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Opportunity Card Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="bg-white rounded-2xl p-6 border border-slate-200 animate-pulse space-y-4">
                <div className="h-4 bg-slate-200 rounded w-1/3"></div>
                <div className="h-6 bg-slate-200 rounded w-3/4"></div>
                <div className="h-12 bg-slate-100 rounded-xl"></div>
                <div className="h-16 bg-slate-100 rounded-xl"></div>
              </div>
            ))}
          </div>
        ) : displayedList.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayedList.map((opp) => (
              <OpportunityCard
                key={opp._id}
                opportunity={opp}
                onSaveToggle={(id, isSaved) => {
                  if (!isSaved) {
                    setSavedOpportunities(prev => prev.filter(o => o._id !== id));
                  }
                }}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
            <div className="w-10 h-10 bg-purple-50 text-[#582C83] rounded-xl flex items-center justify-center mx-auto">
              <Sparkles className="w-5 h-5 text-[#582C83]" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">
              {language === 'ta' ? 'வாய்ப்புகள் எதுவும் இல்லை' : 'No opportunities in this category'}
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              {language === 'ta' 
                ? 'உங்கள் வடிகட்டிகளை மாற்றிப் பார்க்கவும் அல்லது அனைத்து வாய்ப்புகளையும் ஆராயவும்.' 
                : 'Explore all government schemes and exams in the main directory.'}
            </p>
            <div className="pt-2">
              <Link
                to="/opportunities"
                className="px-4 py-2 text-xs font-bold text-white bg-[#582C83] rounded-xl hover:bg-purple-900 transition-colors shadow-xs"
              >
                {language === 'ta' ? 'அனைத்து வாய்ப்புகளைக் காண்க' : 'Browse Opportunities'}
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Share Your Feedback Section inside User Dashboard */}
      <div className="bg-gradient-to-r from-purple-50 via-white to-emerald-50/70 border border-purple-200/80 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#582C83] text-white flex items-center justify-center shrink-0 shadow-xs">
            <MessageSquareHeart className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-sm sm:text-base font-bold text-slate-900">
              {language === 'ta' ? 'உங்கள் கருத்துகளைப் பகிரவும்' : 'Share Your Feedback'}
            </h2>
            <p className="text-xs text-slate-600 max-w-xl leading-relaxed">
              {language === 'ta'
                ? 'VetriVazhi மூலம் பயனுள்ள வாய்ப்புகளைக் கண்டறிந்தீர்களா? உங்கள் அனுபவம், மதிப்பீடு மற்றும் ஆலோசனைகளைப் பகிர்ந்து தளத்தை மேம்படுத்த உதவுங்கள்.'
                : 'Did VetriVazhi help you discover useful opportunities? Rate your experience, highlight useful tools, or report broken links and suggestions.'}
            </p>
          </div>
        </div>
        <Link
          to="/feedback"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-[#582C83] hover:bg-purple-900 transition-colors shadow-xs shrink-0 self-start sm:self-auto"
        >
          <span>{language === 'ta' ? 'கருத்து தெரிவிக்கவும்' : 'Share Your Feedback'}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
};

export default DashboardPage;
