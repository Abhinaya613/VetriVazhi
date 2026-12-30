import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  ArrowRight, 
  GraduationCap, 
  BookOpen, 
  Briefcase, 
  Award, 
  HeartHandshake, 
  Tractor, 
  Home, 
  Accessibility, 
  Clock, 
  CheckCircle, 
  ExternalLink,
  ShieldCheck,
  Search,
  Sparkles,
  FileText,
  Rocket,
  Compass,
  Radio,
  Globe,
  Baby,
  Users,
  UserPlus,
  Landmark,
  Check
} from 'lucide-react';
import { api } from '../services/api';
import { Opportunity } from '../types/index';
import { OpportunityCard } from '../components/OpportunityCard';
import { OfficialDisclaimer } from '../components/OfficialDisclaimer';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { Logo } from '../components/Logo';
import {
  BENEFICIARY_CATEGORIES,
  BeneficiaryCategory,
  getGuestBeneficiarySelection,
  setGuestBeneficiarySelection
} from '../utils/beneficiaryOptions';

const BENEFICIARY_ICONS: Record<BeneficiaryCategory, React.ComponentType<{ className?: string }>> = {
  Students: GraduationCap,
  Women: Users,
  'Age 50+': Clock,
  'Senior Citizens (60+)': ShieldCheck,
  'Persons with Disabilities': Accessibility,
  'Girl Child': Baby,
  Farmers: Tractor,
  'Unemployed Youth': UserPlus,
  'Widows and Destitute Women': HeartHandshake,
  'Single Mothers': HeartHandshake,
  'General Public': Landmark
};

export const LandingPage: React.FC = () => {
  const { t, language } = useLanguage();
  const { user, updateUserProfile } = useAuth();
  const navigate = useNavigate();
  const [featuredOpportunities, setFeaturedOpportunities] = useState<Opportunity[]>([]);
  const [allOpportunities, setAllOpportunities] = useState<Opportunity[]>([]);
  const [activeCatalogTab, setActiveCatalogTab] = useState<string>('All');
  const [radarFilter, setRadarFilter] = useState<string>('CLOSING_SOON');
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedBeneficiaries, setSelectedBeneficiaries] = useState<string[]>(() => {
    if (user?.beneficiaryCategories && user.beneficiaryCategories.length > 0) {
      return user.beneficiaryCategories;
    }
    return getGuestBeneficiarySelection();
  });
  const [savingBeneficiaries, setSavingBeneficiaries] = useState<boolean>(false);

  useEffect(() => {
    if (user?.beneficiaryCategories && user.beneficiaryCategories.length > 0) {
      setSelectedBeneficiaries(user.beneficiaryCategories);
    }
  }, [user]);

  const toggleBeneficiaryCategory = (catId: string) => {
    setSelectedBeneficiaries((prev) =>
      prev.includes(catId) ? prev.filter((c) => c !== catId) : [...prev, catId]
    );
  };

  const handleClearBeneficiaries = () => {
    setSelectedBeneficiaries([]);
    setGuestBeneficiarySelection([]);
  };

  const handleContinueBeneficiaries = async () => {
    setSavingBeneficiaries(true);
    try {
      if (user && user.role !== 'admin') {
        await updateUserProfile({ beneficiaryCategories: selectedBeneficiaries });
      } else {
        setGuestBeneficiarySelection(selectedBeneficiaries);
      }
      const query =
        selectedBeneficiaries.length > 0
          ? `?categories=${encodeURIComponent(selectedBeneficiaries.join(','))}`
          : '';
      navigate(`/tn-welfare-schemes${query}`);
    } finally {
      setSavingBeneficiaries(false);
    }
  };

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const res = await api.opportunities.getAll({ sort: 'all' });
        if (res.success && Array.isArray(res.opportunities)) {
          const visible = (res.opportunities as Opportunity[]).filter(
            (o: Opportunity) =>
              o.strictEligibilityStatus !== 'Not Eligible' &&
              o.effectiveStatus !== 'Closed' &&
              o.status !== 'Closed'
          );
          setAllOpportunities(visible);

          // Closing Soon should strictly show items that actually have real upcoming deadlines
          const closingSoon = visible
            .filter((o: Opportunity) => {
              if (!o.applicationDeadline || o.applicationDeadline.trim() === '') return false;
              const d = new Date(o.applicationDeadline).getTime();
              return !isNaN(d) && d >= new Date().getTime();
            })
            .sort((a: Opportunity, b: Opportunity) => new Date(a.applicationDeadline!).getTime() - new Date(b.applicationDeadline!).getTime());

          setFeaturedOpportunities(closingSoon.slice(0, 3));
        }
      } catch (err) {
        console.error('Failed to load featured opportunities:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchInitialData();
  }, []);

  const categories = [
    {
      title: language === 'ta' ? 'தமிழ்நாடு அரசு நலத்திட்டங்கள்' : 'Tamil Nadu Welfare Schemes',
      icon: HeartHandshake,
      path: '/tn-welfare-schemes',
      desc:
        language === 'ta'
          ? 'மாற்றுத்திறனாளிகள், கைம்பெண்கள், தனித்து வாழும் தாய்மார்கள், பெண் குழந்தைகள் & மூத்த குடிமக்கள் நலத்திட்டங்கள்.'
          : 'PwD allowances, Widow & Single Mother aid, Girl Child Protection, Senior Citizen OAP & Women entitlements.'
    },
    { title: t('cat_entrepreneurship'), icon: Rocket, path: "/entrepreneurship", desc: t('cat_entrepreneurship_desc') },
    { title: t('cat_scholarships'), icon: GraduationCap, path: "/scholarships", desc: t('cat_scholarships_desc') },
    { 
      title: language === 'ta' ? 'சர்வதேச கல்வி உதவித்தொகை' : 'International Scholarships', 
      icon: Globe, 
      path: "/international-scholarships", 
      desc: language === 'ta' ? 'அமெரிக்கா, இங்கிலாந்து, ஜெர்மனி, ஜப்பான் முழு உதவித்தொகைகள்.' : 'Fully funded scholarships for Indian students (US, UK, Germany, Canada, Japan & EU).' 
    },
    { 
      title: language === 'ta' ? 'வெளிநாட்டு வாய்ப்புகள் & அரசு திட்டங்கள்' : 'Study Abroad & Foreign Schemes', 
      icon: Compass, 
      path: "/study-abroad", 
      desc: language === 'ta' ? 'மத்திய அரசு வெளிநாட்டு உதவித்தொகைகள் (NOS), சர்வதேச பெல்லோஷிப்புகள் மற்றும் பரிமாற்ற திட்டங்கள்.' : 'National Overseas Scholarships (NOS), foreign fellowships (Humboldt, JSPS, Mitacs) & global exchange.' 
    },
    { title: t('cat_exams'), icon: BookOpen, path: "/exams", desc: t('cat_exams_desc') },
    { title: t('cat_schemes'), icon: Award, path: "/schemes", desc: t('cat_schemes_desc') },
    { title: t('cat_jobs'), icon: Briefcase, path: "/jobs", desc: t('cat_jobs_desc') },
    { title: t('cat_welfare'), icon: HeartHandshake, path: "/tn-welfare-schemes", desc: t('cat_welfare_desc') },
    { title: t('cat_disability'), icon: Accessibility, path: "/tn-welfare-schemes?categories=Persons%20with%20Disabilities", desc: t('cat_disability_desc') },
    { title: t('cat_agriculture'), icon: Tractor, path: "/opportunities?type=Agriculture", desc: t('cat_agriculture_desc') },
    { title: t('cat_housing'), icon: Home, path: "/opportunities?type=Housing", desc: t('cat_housing_desc') },
  ];

  const steps = [
    {
      num: "01",
      title: t('step1_title'),
      desc: t('step1_desc')
    },
    {
      num: "02",
      title: t('step2_title'),
      desc: t('step2_desc')
    },
    {
      num: "03",
      title: t('step3_title'),
      desc: t('step3_desc')
    },
    {
      num: "04",
      title: t('step4_title'),
      desc: t('step4_desc')
    }
  ];

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-slate-900 text-white rounded-3xl mx-4 sm:mx-6 lg:mx-8 mt-6 shadow-md">
        <div className="relative z-10 max-w-5xl mx-auto px-6 py-16 sm:py-24 text-center space-y-6">
          {/* Logo Badge in Hero */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md text-emerald-300 text-xs font-semibold border border-white/15">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>{t('hero_badge')}</span>
          </div>

          {/* Central Logo & Brand Header */}
          <div className="flex flex-col items-center justify-center space-y-2">
            <div className="p-3 bg-white/95 rounded-2xl shadow-xl inline-flex items-center justify-center mb-1">
              <Logo variant="icon" size="lg" />
            </div>
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-tight">
              {t('hero_title')}
            </h1>
            <p className="text-xl sm:text-2xl font-bold text-emerald-400 tracking-tight font-sans">
              {t('hero_subtitle')}
            </p>
          </div>

          <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed font-normal">
            {t('hero_desc')}
          </p>

          {/* Direct Features Callout: Exact Links to Notification & Portal */}
          <div className="inline-flex flex-wrap items-center justify-center gap-4 text-xs text-slate-300 bg-white/5 backdrop-blur-md px-4 py-2 rounded-xl border border-white/10">
            <span className="flex items-center gap-1.5 text-emerald-300 font-semibold">
              <FileText className="w-3.5 h-3.5" />
              <span>{language === 'ta' ? 'அதிகாரப்பூர்வ சுற்றறிக்கைகள்' : 'Direct Scheme/Exam Circulars'}</span>
            </span>
            <span aria-hidden="true" className="text-white/20">•</span>
            <span className="flex items-center gap-1.5 text-sky-300 font-semibold">
              <Clock className="w-3.5 h-3.5" />
              <span>{language === 'ta' ? 'கடைசி தேதி நினைவூட்டல்' : 'Proactive Deadline Alerts'}</span>
            </span>
            <span aria-hidden="true" className="text-white/20">•</span>
            <span className="flex items-center gap-1.5 text-amber-300 font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{language === 'ta' ? 'சுயவிவரப் பொருத்த இயந்திரம்' : 'Profile Matching Engine'}</span>
            </span>
          </div>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              to="/dashboard"
              className="w-full sm:w-auto px-6 py-3 text-xs sm:text-sm font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-xl transition-all shadow-md flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-slate-950" />
              <span>{language === 'ta' ? 'எனக்கான வாய்ப்புகளைக் கண்டறி' : 'Find Opportunities For Me'}</span>
            </Link>
            <Link
              to="/career-roadmap"
              className="w-full sm:w-auto px-6 py-3 text-xs sm:text-sm font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl transition-all backdrop-blur-sm flex items-center justify-center gap-1.5"
            >
              <Compass className="w-4 h-4 text-emerald-300" />
              <span>{language === 'ta' ? 'தொழில் பாதை வழிகாட்டி' : 'Career Roadmap'}</span>
            </Link>
            <Link
              to="/opportunities"
              className="w-full sm:w-auto px-6 py-3 text-xs sm:text-sm font-medium text-slate-300 hover:text-white transition-colors flex items-center justify-center gap-1"
            >
              <Search className="w-4 h-4" />
              <span>{t('hero_exploreAll')}</span>
            </Link>
          </div>

          <div className="pt-6 border-t border-white/10 max-w-2xl mx-auto">
            <p className="text-[11px] text-slate-400 leading-relaxed">
              {t('hero_disclaimer')}
            </p>
          </div>
        </div>
      </section>

      {/* Official Disclaimer Banner */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <OfficialDisclaimer />
      </div>

      {/* Part 1: Beneficiary Category Multi-Select Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-purple-50 text-[#582C83] border border-purple-200 text-[11px] font-bold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {language === 'ta'
                    ? 'தமிழ்நாடு நலத்திட்டம் கண்டுபிடிப்பான்'
                    : 'Tamil Nadu Welfare Scheme Matcher'}
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                {language === 'ta'
                  ? 'யாருக்கான அரசு நலத்திட்டங்களைத் தேடுகிறீர்கள்?'
                  : 'Who are you looking for government schemes for?'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
                {language === 'ta'
                  ? 'ஒன்று அல்லது அதற்கு மேற்பட்ட பயனாளி பிரிவுகளைத் தேர்ந்தெடுக்கவும். உங்கள் குடும்பம் அல்லது தனிப்பட்ட சூழலுக்கு ஏற்ற தமிழ்நாடு & மத்திய அரசு திட்டங்களைக் காண்பிப்போம்.'
                  : 'Select one or multiple beneficiary categories below to discover relevant Tamil Nadu State and Central Government welfare schemes.'}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold font-mono">
                {selectedBeneficiaries.length} selected
              </span>
              {selectedBeneficiaries.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearBeneficiaries}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 transition-colors"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {BENEFICIARY_CATEGORIES.map((cat) => {
              const Icon = BENEFICIARY_ICONS[cat.id] || Award;
              const isSelected = selectedBeneficiaries.includes(cat.id);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => toggleBeneficiaryCategory(cat.id)}
                  aria-pressed={isSelected}
                  className={`flex items-start gap-3 p-3.5 rounded-2xl border text-left transition-all ${
                    isSelected
                      ? 'bg-purple-50/90 border-[#582C83] ring-1 ring-[#582C83] shadow-xs'
                      : 'bg-white border-slate-200 hover:border-purple-300 hover:bg-slate-50/60'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                      isSelected
                        ? 'bg-[#582C83] text-white'
                        : 'bg-purple-50 text-[#582C83]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 leading-snug">
                        {language === 'ta' ? cat.tamilLabel : cat.label}
                      </span>
                      <span
                        className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'bg-[#582C83] border-[#582C83] text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {isSelected && <Check className="w-2.5 h-2.5" />}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                      {cat.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <p className="text-[11px] text-slate-500">
              {user
                ? 'Your selected categories will be saved to your profile and combined with your age, income, and eligibility details.'
                : 'Selected categories are saved for your session and automatically linked if you sign in or register.'}
            </p>
            <button
              type="button"
              onClick={handleContinueBeneficiaries}
              disabled={savingBeneficiaries}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 text-xs sm:text-sm font-bold text-white bg-[#582C83] hover:bg-purple-900 rounded-xl transition-colors shadow-xs disabled:opacity-60"
            >
              <span>
                {savingBeneficiaries
                  ? 'Saving Selection...'
                  : selectedBeneficiaries.length > 0
                  ? `Continue to Matching Schemes (${selectedBeneficiaries.length})`
                  : 'Browse All TN Welfare Schemes'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* How VetriVazhi Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            {t('how_it_works')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            {t('how_it_works_desc')}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map((step) => (
            <div
              key={step.num}
              className="bg-white rounded-2xl p-6 border border-slate-200/90 hover:border-slate-300 transition-all space-y-3"
            >
              <span className="font-mono text-xs font-bold text-[#582C83] bg-purple-50 px-2.5 py-1 rounded-md">
                {step.num}
              </span>
              <h3 className="text-base font-semibold text-slate-900">{step.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Opportunity Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              {t('categories_title')}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              {t('categories_desc')}
            </p>
          </div>
          <Link
            to="/opportunities"
            className="text-xs font-semibold text-[#582C83] hover:text-purple-900 flex items-center gap-1 shrink-0"
          >
            <span>{t('view_all_categories')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {categories.map((cat) => {
            const Icon = cat.icon;
            return (
              <Link
                key={cat.title}
                to={cat.path}
                className="group bg-white p-5 rounded-2xl border border-slate-200 hover:border-purple-300 hover:shadow-xs transition-all space-y-3 flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 h-10 rounded-xl bg-purple-50 group-hover:bg-[#582C83] group-hover:text-white text-[#582C83] flex items-center justify-center transition-colors mb-3">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 group-hover:text-[#582C83] transition-colors">
                    {cat.title}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                    {cat.desc}
                  </p>
                </div>
                <div className="text-[11px] font-medium text-slate-400 group-hover:text-[#582C83] flex items-center justify-between pt-2 border-t border-slate-100">
                  <span>{language === 'ta' ? 'வாய்ப்புகளை ஆராயுங்கள்' : 'Explore opportunities'}</span>
                  <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Dynamic Opportunity Radar */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-2xl font-black tracking-tight text-slate-900 flex items-center gap-2">
              <Radio className="w-5 h-5 text-[#582C83]" />
              <span>{language === 'ta' ? 'அதிநவீன வாய்ப்பு ரேடார்' : 'Dynamic Opportunity Radar'}</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              {language === 'ta'
                ? 'நேரடி அதிகாரப்பூர்வ காலக்கெடு, புதிய அறிவிப்புகள், தேர்வுகள் மற்றும் மானியங்கள்.'
                : 'Live verified countdown radar for approaching deadlines, new recruitment notifications, and public welfare schemes.'}
            </p>
          </div>
          <Link
            to="/opportunities"
            className="text-xs font-bold text-[#582C83] hover:text-purple-900 flex items-center gap-1 shrink-0"
          >
            <span>{t('hero_exploreAll')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Radar Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 text-xs">
          {[
            { id: 'CLOSING_SOON', label: language === 'ta' ? 'விரைவில் முடிவடைபவை' : 'Closing Soon (Active Deadlines)' },
            { id: 'UPCOMING_EXAMS', label: language === 'ta' ? 'அரசுத் தேர்வுகள்' : 'Upcoming Exams (TNPSC/UPSC/SSC)' },
            { id: 'NEW_JOBS', label: language === 'ta' ? 'அரசு வேலைவாய்ப்புகள்' : 'Government Recruitment' },
            { id: 'NEW_SCHOLARSHIPS', label: language === 'ta' ? 'உதவித்தொகைகள்' : 'Scholarships & Grants' },
            { id: 'ENTREPRENEURSHIP', label: language === 'ta' ? 'தொழில் மானியங்கள்' : 'Startup & MSME Funding' },
            { id: 'NEWLY_VERIFIED', label: language === 'ta' ? 'சரிபார்க்கப்பட்டவை' : 'Verified Official Sources' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setRadarFilter(tab.id)}
              className={`px-3.5 py-2 rounded-xl font-bold transition-all shrink-0 ${
                radarFilter === tab.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-xl p-6 border border-slate-200 animate-pulse space-y-3">
                <div className="h-4 bg-slate-200 rounded w-1/3"></div>
                <div className="h-6 bg-slate-200 rounded w-3/4"></div>
                <div className="h-16 bg-slate-100 rounded"></div>
              </div>
            ))}
          </div>
        ) : (
          (() => {
            let radarItems = [...allOpportunities];
            if (radarFilter === 'CLOSING_SOON') {
              radarItems = radarItems
                .filter(o => {
                  if (!o.applicationDeadline || o.applicationDeadline.trim() === '') return false;
                  const d = new Date(o.applicationDeadline).getTime();
                  return !isNaN(d) && d >= new Date().getTime();
                })
                .sort((a, b) => new Date(a.applicationDeadline!).getTime() - new Date(b.applicationDeadline!).getTime());
            } else if (radarFilter === 'UPCOMING_EXAMS') {
              radarItems = radarItems.filter(o => o.type === 'Competitive Exam' || o.type === 'Entrance Exam');
            } else if (radarFilter === 'NEW_JOBS') {
              radarItems = radarItems.filter(o => o.type === 'Government Job');
            } else if (radarFilter === 'NEW_SCHOLARSHIPS') {
              radarItems = radarItems.filter(o => o.type === 'Scholarship');
            } else if (radarFilter === 'ENTREPRENEURSHIP') {
              radarItems = radarItems.filter(o => o.type === 'Entrepreneurship' || o.type === 'Self Employment');
            } else if (radarFilter === 'NEWLY_VERIFIED') {
              radarItems = radarItems.filter(o => o.verificationStatus?.includes('Verified'));
            }

            return radarItems.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {radarItems.slice(0, 6).map((opp) => (
                  <OpportunityCard key={opp._id} opportunity={opp} />
                ))}
              </div>
            ) : (
              <div className="p-8 bg-white rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
                No opportunities currently listed under this radar filter.
              </div>
            );
          })()
        )}
      </section>

      {/* Explore All Opportunities Catalog Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              {language === 'ta' ? 'அனைத்து வாய்ப்புகள் காண்க' : 'Explore All Opportunities'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              {language === 'ta' 
                ? 'அரசு நலத்திட்டங்கள், உதவித்தொகைகள், தேர்வுகள் மற்றும் DIC தொழில் முனைவு மானியங்கள்.'
                : 'Browse verified schemes, scholarships, competitive exams, entrance tests and grants.'}
            </p>
          </div>
          <Link
            to="/opportunities"
            className="text-xs font-semibold text-[#582C83] hover:text-purple-900 flex items-center gap-1 shrink-0"
          >
            <span>{language === 'ta' ? `அனைத்து ${allOpportunities.length || 220}+ வாய்ப்புகளையும் திறக்கவும்` : `View full directory (${allOpportunities.length || 220}+)`}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Catalog Category Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
          {[
            { id: 'All', label: language === 'ta' ? `அனைத்தும் (${allOpportunities.length || 220}+)` : `All Opportunities (${allOpportunities.length || 220}+)` },
            { id: 'Government Scheme', label: language === 'ta' ? 'அரசு நலத்திட்டங்கள்' : 'Government Schemes' },
            { id: 'Scholarship', label: language === 'ta' ? 'கல்வி உதவித்தொகை' : 'Scholarships' },
            { id: 'Exams', label: language === 'ta' ? 'போட்டி & நுழைவு தேர்வுகள்' : 'All Exams' },
            { id: 'Entrepreneurship', label: language === 'ta' ? 'தொழில் முனைவு' : 'Entrepreneurship' },
          ].map(tab => {
            const isActive = activeCatalogTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveCatalogTab(tab.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border shrink-0 ${
                  isActive
                    ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Catalog Preview Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {allOpportunities
            .filter(opp => {
              if (activeCatalogTab === 'All') return true;
              if (activeCatalogTab === 'Government Scheme') {
                return opp.type === 'Government Scheme' || opp.type === 'Housing' || opp.type === 'Agriculture' || opp.type === 'Welfare';
              }
              if (activeCatalogTab === 'Exams') {
                return opp.type === 'Competitive Exam' || opp.type === 'Entrance Exam';
              }
              if (activeCatalogTab === 'Scholarship') {
                return opp.type === 'Scholarship' || opp.type === 'Education';
              }
              if (activeCatalogTab === 'Entrepreneurship') {
                return opp.type === 'Entrepreneurship' || opp.type === 'Self Employment' || opp.type === 'Skill Development';
              }
              return opp.type === activeCatalogTab;
            })
            .slice(0, 6)
            .map(opp => (
              <OpportunityCard key={opp._id} opportunity={opp} />
            ))}
        </div>

        <div className="text-center pt-2">
          <Link
            to={
              activeCatalogTab === 'All'
                ? '/opportunities'
                : activeCatalogTab === 'Exams'
                ? '/opportunities?type=Exams'
                : `/opportunities?type=${encodeURIComponent(activeCatalogTab)}`
            }
            className="inline-flex items-center gap-2 px-6 py-2.5 text-xs sm:text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-all shadow-xs"
          >
            <span>{language === 'ta' ? 'அனைத்து வாய்ப்புகளையும் ஆராயுங்கள்' : 'Explore All in Opportunities Directory'}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Official Verified Sources */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="text-center max-w-xl mx-auto space-y-1">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            {language === 'ta' ? 'அங்கீகரிக்கப்பட்ட அதிகாரப்பூர்வ அரசு தளங்கள்' : 'Verified Official Sources'}
          </h2>
          <p className="text-xs text-slate-600">
            {language === 'ta' 
              ? 'மத்திய மற்றும் மாநில அரசு துறைகளின் நேரடி அதிகாரப்பூர்வ இணைப்புகள்.'
              : 'Direct verified links to official central and state portals.'}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          {[
            { name: "IC & DIC (TN MSME)", url: "https://msmeonline.tn.gov.in" },
            { name: "PMFME (MoFPI)", url: "https://pmfme.mofpi.gov.in" },
            { name: "StartupTN", url: "https://startuptn.in" },
            { name: "NSP Portal", url: "https://scholarships.gov.in" },
            { name: "TNPSC", url: "https://tnpsc.gov.in" },
            { name: "MyScheme", url: "https://myscheme.gov.in" }
          ].map((s) => (
            <a
              key={s.name}
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              className="p-3 bg-white border border-slate-200 rounded-xl text-center hover:border-purple-300 transition-all group flex flex-col items-center justify-center gap-1"
            >
              <span className="text-xs font-semibold text-slate-800 group-hover:text-[#582C83]">
                {s.name}
              </span>
              <span className="text-[10px] text-slate-400 flex items-center gap-0.5">
                {language === 'ta' ? 'அரசு தளம்' : 'Official Portal'}
                <ExternalLink className="w-2.5 h-2.5 text-slate-400" />
              </span>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
};
