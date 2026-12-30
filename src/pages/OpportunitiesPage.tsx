import React, { useState, useEffect, useTransition } from 'react';
import { useSearchParams } from 'react-router-dom';
import { 
  RotateCcw, 
  Sparkles, 
  GraduationCap, 
  BookOpen, 
  Rocket, 
  Briefcase, 
  Landmark, 
  Filter, 
  X,
  SlidersHorizontal,
  AlertCircle
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { Opportunity } from '../types/index';
import { OpportunityCard } from '../components/OpportunityCard';
import { OfficialDisclaimer } from '../components/OfficialDisclaimer';
import { GlobalOpportunitySearch } from '../components/GlobalOpportunitySearch';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';

export const OpportunitiesPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const [, startTransition] = useTransition();
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterPanelOpen, setFilterPanelOpen] = useState(false);

  // Filter States
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
  const [selectedType, setSelectedType] = useState(searchParams.get('type') || 'All');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'All');
  const [selectedState, setSelectedState] = useState(searchParams.get('state') || 'All');
  const [selectedEducation, setSelectedEducation] = useState(searchParams.get('education') || 'All');
  const [selectedFieldOfStudy, setSelectedFieldOfStudy] = useState(searchParams.get('fieldOfStudy') || 'All');
  const [selectedDeadlinePref, setSelectedDeadlinePref] = useState(searchParams.get('deadlinePreference') || 'All');
  const [selectedSort, setSelectedSort] = useState(searchParams.get('sort') || 'relevance');
  const [suggestedAlternatives, setSuggestedAlternatives] = useState<string[]>([]);
  const [missingProfileFields, setMissingProfileFields] = useState<string[]>([]);
  const [incompleteProfilePrompt, setIncompleteProfilePrompt] = useState<string | null>(null);

  const typesList = [
    'All',
    'Government Scheme',
    'Scholarship',
    'Competitive Exam',
    'Entrance Exam',
    'Government Job',
    'Entrepreneurship',
    'Self Employment',
    'Skill Development',
    'Welfare',
    'Agriculture',
    'Housing'
  ];

  const quickTabs = [
    { id: 'All', label: language === 'ta' ? 'அனைத்தும்' : 'All', icon: Sparkles },
    { id: 'Government Scheme', label: language === 'ta' ? 'அரசு நலத்திட்டங்கள்' : 'Government Schemes', icon: Landmark },
    { id: 'Scholarship', label: language === 'ta' ? 'கல்வி உதவித்தொகை' : 'Scholarships', icon: GraduationCap },
    { id: 'Competitive Exam', label: language === 'ta' ? 'போட்டித் தேர்வுகள்' : 'Competitive Exams', icon: BookOpen },
    { id: 'Government Job', label: language === 'ta' ? 'அரசு வேலைவாய்ப்புகள்' : 'Government Jobs', icon: Briefcase },
    { id: 'Entrepreneurship', label: language === 'ta' ? 'தொழில் முனைவு & மானியங்கள்' : 'Startups & MSME', icon: Rocket },
  ];

  const statesList = [
    'All',
    'All India',
    'Tamil Nadu',
    'Kerala',
    'Karnataka',
    'Andhra Pradesh',
    'Telangana',
    'Maharashtra',
    'Delhi',
    'Uttar Pradesh',
    'West Bengal',
    'Gujarat',
    'Rajasthan'
  ];

  const categoriesList = ['All', 'General', 'OBC', 'SC', 'ST', 'EWS'];
  const educationList = ['All', 'School', 'Diploma', 'Undergraduate', 'Postgraduate', 'PhD', 'B.Tech'];
  const fieldOfStudyList = [
    'All',
    'AI & Data Science',
    'Computer Science',
    'Engineering',
    'Medicine',
    'Arts',
    'Science',
    'Commerce'
  ];
  const deadlinePreferencesList = [
    { id: 'All', label: language === 'ta' ? 'அனைத்து காலக்கெடு' : 'All Deadlines' },
    { id: 'Open Applications', label: language === 'ta' ? 'தற்போது திறந்திருப்பவை' : 'Open Applications' },
    { id: 'Closing Soon', label: language === 'ta' ? 'விரைவில் முடிபவை (7 நாட்கள்)' : 'Closing Soon (≤ 7 days)' },
    { id: 'Upcoming Opportunities', label: language === 'ta' ? 'வரவிருக்கும் வாய்ப்புகள்' : 'Upcoming' }
  ];

  const fetchOpportunities = async (queryTerm = searchQuery) => {
    try {
      setLoading(true);
      const params: Record<string, string> = {
        sort: selectedSort,
        includeIneligible: 'true'
      };
      if (queryTerm.trim()) params.search = queryTerm.trim();
      if (selectedType !== 'All') params.type = selectedType;
      if (selectedCategory !== 'All') params.category = selectedCategory;
      if (selectedState !== 'All') params.state = selectedState;
      if (selectedEducation !== 'All') params.education = selectedEducation;
      if (selectedFieldOfStudy !== 'All') params.fieldOfStudy = selectedFieldOfStudy;
      if (selectedDeadlinePref !== 'All') params.deadlinePreference = selectedDeadlinePref;

      const res = await api.opportunities.getAll(params);
      if (res.success && Array.isArray(res.opportunities)) {
        const activeVisible = res.opportunities.filter(
          (o: Opportunity) =>
            o.effectiveStatus !== 'Closed' &&
            o.status !== 'Closed'
        );
        setOpportunities(activeVisible);
      }
      setMissingProfileFields(Array.isArray(res.missingProfileFields) ? res.missingProfileFields : []);
      setIncompleteProfilePrompt(res.incompleteProfilePrompt || null);
      if (res.suggestedAlternatives) {
        setSuggestedAlternatives(res.suggestedAlternatives);
      } else {
        setSuggestedAlternatives([]);
      }
    } catch (err) {
      console.error('Failed to query opportunities:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handler = setTimeout(() => {
      fetchOpportunities(searchQuery);
    }, 200);

    return () => clearTimeout(handler);
  }, [
    searchQuery,
    selectedType,
    selectedCategory,
    selectedState,
    selectedEducation,
    selectedFieldOfStudy,
    selectedDeadlinePref,
    selectedSort,
    user?._id,
    user?.educationLevel,
    user?.currentYear,
    user?.studentStatus,
    user?.degreeCertificateObtained
  ]);

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    startTransition(() => {
      const nextParams = new URLSearchParams(searchParams);
      if (val.trim()) {
        nextParams.set('search', val.trim());
      } else {
        nextParams.delete('search');
      }
      setSearchParams(nextParams, { replace: true });
    });
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('search');
    setSearchParams(nextParams, { replace: true });
    fetchOpportunities('');
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedType('All');
    setSelectedCategory('All');
    setSelectedState('All');
    setSelectedEducation('All');
    setSelectedFieldOfStudy('All');
    setSelectedDeadlinePref('All');
    setSelectedSort('relevance');
    setSearchParams({});
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedType !== 'All' ||
    selectedCategory !== 'All' ||
    selectedState !== 'All' ||
    selectedEducation !== 'All' ||
    selectedFieldOfStudy !== 'All' ||
    selectedDeadlinePref !== 'All' ||
    selectedSort !== 'relevance';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* 1. Global Search Bar */}
      <GlobalOpportunitySearch
        category="explore"
        placeholder={language === 'ta' ? 'அரசு வேலைகள், உதவித்தொகை, திட்டங்கள், தேர்வுகள் தேடுக...' : 'Search jobs, scholarships, schemes, competitive exams...'}
        value={searchQuery}
        onChange={handleSearchChange}
        onClear={handleClearSearch}
        onSearch={(term) => {
          handleSearchChange(term);
          fetchOpportunities(term);
        }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 flex-1 w-full">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              {language === 'ta' ? 'அனைத்து அரசு வாய்ப்புகள்' : 'Opportunities Directory'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl leading-relaxed">
              {language === 'ta' 
                ? 'அரசு நலத்திட்டங்கள், உதவித்தொகைகள், தேர்வுகள் மற்றும் DIC தொழில் மானியங்கள்.'
                : 'Browse all verified central and state schemes, scholarships, examinations, and official citizen programs.'}
            </p>
          </div>

          {/* Quick Filter Drawer Toggle (Mobile) */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setFilterPanelOpen(!filterPanelOpen)}
              className="md:hidden flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 shadow-2xs"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#582C83]" />
              <span>{language === 'ta' ? 'வடிகட்டிகள்' : 'Filters'}</span>
              {hasActiveFilters && (
                <span className="w-2 h-2 rounded-full bg-purple-600"></span>
              )}
            </button>
          </div>
        </div>

        <OfficialDisclaimer compact />

        {(missingProfileFields.length > 0 || incompleteProfilePrompt) && (
          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2 text-xs text-amber-950">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                {incompleteProfilePrompt ||
                  `Complete your profile (${missingProfileFields.join(', ')}) to verify full eligibility across all opportunities.`}
              </span>
            </div>
            <Link
              to="/profile"
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white shrink-0 self-start sm:self-auto transition-colors"
            >
              Update Profile →
            </Link>
          </div>
        )}

        {/* Category Navigation Tabs */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {quickTabs.map(tab => {
              const Icon = tab.icon;
              const isActive = selectedType === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setSelectedType(tab.id);
                    const nextParams = new URLSearchParams(searchParams);
                    if (tab.id === 'All') {
                      nextParams.delete('type');
                    } else {
                      nextParams.set('type', tab.id);
                    }
                    setSearchParams(nextParams);
                  }}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border shrink-0 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-purple-600 ${
                    isActive
                      ? 'bg-[#582C83] text-white border-[#582C83] shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-purple-200' : 'text-slate-500'}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Detailed Filters Card */}
          <div className={`bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-2xs ${filterPanelOpen ? 'block' : 'hidden md:block'}`}>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {/* State Filter */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  {language === 'ta' ? 'மாநிலம்' : 'Location / State'}
                </label>
                <select
                  value={selectedState}
                  onChange={(e) => {
                    setSelectedState(e.target.value);
                    const nextParams = new URLSearchParams(searchParams);
                    if (e.target.value === 'All') nextParams.delete('state');
                    else nextParams.set('state', e.target.value);
                    setSearchParams(nextParams);
                  }}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 hover:bg-white focus:bg-white focus:ring-2 focus:ring-purple-500 focus:outline-hidden transition-colors"
                >
                  {statesList.map((s) => (
                    <option key={s} value={s}>{s === 'All' ? (language === 'ta' ? 'அனைத்து இடங்களும்' : 'All Locations') : s}</option>
                  ))}
                </select>
              </div>

              {/* Education Filter */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  {language === 'ta' ? 'கல்வித் தகுதி' : 'Education Level'}
                </label>
                <select
                  value={selectedEducation}
                  onChange={(e) => {
                    setSelectedEducation(e.target.value);
                    const nextParams = new URLSearchParams(searchParams);
                    if (e.target.value === 'All') nextParams.delete('education');
                    else nextParams.set('education', e.target.value);
                    setSearchParams(nextParams);
                  }}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 hover:bg-white focus:bg-white focus:ring-2 focus:ring-purple-500 focus:outline-hidden transition-colors"
                >
                  {educationList.map((ed) => (
                    <option key={ed} value={ed}>{ed === 'All' ? (language === 'ta' ? 'அனைத்து கல்விநிலைகளும்' : 'All Education') : ed}</option>
                  ))}
                </select>
              </div>

              {/* Field of Study Filter */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  {language === 'ta' ? 'துறை' : 'Field of Study'}
                </label>
                <select
                  value={selectedFieldOfStudy}
                  onChange={(e) => {
                    setSelectedFieldOfStudy(e.target.value);
                    const nextParams = new URLSearchParams(searchParams);
                    if (e.target.value === 'All') nextParams.delete('fieldOfStudy');
                    else nextParams.set('fieldOfStudy', e.target.value);
                    setSearchParams(nextParams);
                  }}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 hover:bg-white focus:bg-white focus:ring-2 focus:ring-purple-500 focus:outline-hidden transition-colors"
                >
                  {fieldOfStudyList.map((f) => (
                    <option key={f} value={f}>{f === 'All' ? (language === 'ta' ? 'அனைத்து துறைகளும்' : 'All Fields') : f}</option>
                  ))}
                </select>
              </div>

              {/* Deadline Preference Filter */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  {language === 'ta' ? 'காலக்கெடு' : 'Deadline Preference'}
                </label>
                <select
                  value={selectedDeadlinePref}
                  onChange={(e) => {
                    setSelectedDeadlinePref(e.target.value);
                    const nextParams = new URLSearchParams(searchParams);
                    if (e.target.value === 'All') nextParams.delete('deadlinePreference');
                    else nextParams.set('deadlinePreference', e.target.value);
                    setSearchParams(nextParams);
                  }}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 hover:bg-white focus:bg-white focus:ring-2 focus:ring-purple-500 focus:outline-hidden transition-colors"
                >
                  {deadlinePreferencesList.map((d) => (
                    <option key={d.id} value={d.id}>{d.label}</option>
                  ))}
                </select>
              </div>

              {/* Social Category Filter */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  {language === 'ta' ? 'சமூகப் பிரிவு' : 'Social Category'}
                </label>
                <select
                  value={selectedCategory}
                  onChange={(e) => {
                    setSelectedCategory(e.target.value);
                    const nextParams = new URLSearchParams(searchParams);
                    if (e.target.value === 'All') nextParams.delete('category');
                    else nextParams.set('category', e.target.value);
                    setSearchParams(nextParams);
                  }}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 hover:bg-white focus:bg-white focus:ring-2 focus:ring-purple-500 focus:outline-hidden transition-colors"
                >
                  {categoriesList.map((c) => (
                    <option key={c} value={c}>{c === 'All' ? (language === 'ta' ? 'அனைத்து பிரிவுகளும்' : 'All Categories') : c}</option>
                  ))}
                </select>
              </div>

              {/* Sorting Filter */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  {language === 'ta' ? 'வரிசைப்படுத்து' : 'Sort By'}
                </label>
                <select
                  value={selectedSort}
                  onChange={(e) => {
                    setSelectedSort(e.target.value);
                    const nextParams = new URLSearchParams(searchParams);
                    nextParams.set('sort', e.target.value);
                    setSearchParams(nextParams);
                  }}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 hover:bg-white focus:bg-white focus:ring-2 focus:ring-purple-500 focus:outline-hidden transition-colors"
                >
                  <option value="relevance">{language === 'ta' ? 'தகுதி & பொருத்தம்' : 'Strict Relevance'}</option>
                  <option value="deadline_asc">{language === 'ta' ? 'கடைசி தேதி (விரைவில்)' : 'Deadline (Soonest)'}</option>
                  <option value="deadline_desc">{language === 'ta' ? 'கடைசி தேதி (தாமதமாக)' : 'Deadline (Latest)'}</option>
                  <option value="newest">{language === 'ta' ? 'புதிய அறிவிப்புகள்' : 'Newest Announcements'}</option>
                </select>
              </div>
            </div>

            {hasActiveFilters && (
              <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-1.5 flex-wrap text-[11px] text-slate-500">
                  <span className="font-semibold text-slate-700">{language === 'ta' ? 'செயலில் உள்ள வடிகட்டிகள்:' : 'Active filters:'}</span>
                  {selectedType !== 'All' && <span className="bg-slate-100 px-2 py-0.5 rounded text-slate-700">{selectedType}</span>}
                  {selectedState !== 'All' && <span className="bg-slate-100 px-2 py-0.5 rounded text-slate-700">{selectedState}</span>}
                  {selectedEducation !== 'All' && <span className="bg-slate-100 px-2 py-0.5 rounded text-slate-700">{selectedEducation}</span>}
                  {selectedFieldOfStudy !== 'All' && <span className="bg-slate-100 px-2 py-0.5 rounded text-slate-700">{selectedFieldOfStudy}</span>}
                  {selectedCategory !== 'All' && <span className="bg-slate-100 px-2 py-0.5 rounded text-slate-700">{selectedCategory}</span>}
                  {selectedDeadlinePref !== 'All' && <span className="bg-slate-100 px-2 py-0.5 rounded text-slate-700">{selectedDeadlinePref}</span>}
                </div>

                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-purple-700 hover:text-purple-900 hover:bg-purple-50 rounded-lg transition-colors shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{language === 'ta' ? 'மீட்டமை' : 'Reset All'}</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Results Bar */}
        <div className="flex items-center justify-between text-xs sm:text-sm text-slate-600 border-b border-slate-200/80 pb-2.5">
          <div>
            {loading ? (
              <span className="text-slate-400">{language === 'ta' ? 'வாய்ப்புகளைத் தேடுகிறது...' : 'Searching verified records...'}</span>
            ) : (
              <span>
                <strong className="text-slate-900 font-bold tabular-nums">{opportunities.length}</strong>{' '}
                {opportunities.length === 1
                  ? (language === 'ta' ? 'வாய்ப்பு கண்டறியப்பட்டது' : 'opportunity found')
                  : (language === 'ta' ? 'வாய்ப்புகள் கண்டறியப்பட்டன' : 'opportunities found')}
                {searchQuery.trim() && (
                  <span className="text-purple-700 font-medium ml-1">
                    for &ldquo;{searchQuery.trim()}&rdquo;
                  </span>
                )}
              </span>
            )}
          </div>

          <div className="text-xs text-slate-500 hidden sm:block">
            {selectedType !== 'All' ? selectedType : 'All Categories'}
          </div>
        </div>

        {/* Opportunity Grid or Skeletons or Empty State */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="bg-white rounded-2xl p-6 border border-slate-200/90 animate-pulse space-y-4">
                <div className="flex justify-between items-center">
                  <div className="h-4 bg-slate-200 rounded w-1/3"></div>
                  <div className="h-4 bg-slate-200 rounded w-8"></div>
                </div>
                <div className="h-6 bg-slate-200 rounded w-4/5"></div>
                <div className="h-4 bg-slate-100 rounded w-1/2"></div>
                <div className="h-10 bg-slate-100 rounded-xl"></div>
                <div className="h-16 bg-slate-100 rounded-xl"></div>
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <div className="h-8 bg-slate-200 rounded-xl"></div>
                  <div className="h-8 bg-slate-200 rounded-xl"></div>
                </div>
              </div>
            ))}
          </div>
        ) : opportunities.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {opportunities.map((opp) => (
              <OpportunityCard key={opp._id} opportunity={opp} />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-12 text-center space-y-4 shadow-xs">
            <div className="w-12 h-12 bg-purple-50 text-[#582C83] rounded-2xl flex items-center justify-center mx-auto">
              <Sparkles className="w-6 h-6 text-[#582C83]" />
            </div>

            <div className="space-y-1">
              <h3 className="text-base sm:text-lg font-bold text-slate-900">
                {language === 'ta' ? 'பொருந்தும் வாய்ப்புகள் எதுவும் கண்டறியப்படவில்லை' : 'No matching opportunities found'}
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                {language === 'ta'
                  ? 'உங்கள் தேடலுக்குரிய நேரடி வாய்ப்புகள் எதுவும் இல்லை. கீழ்வரும் பரிந்துரைக்கப்பட்ட அதிகாரப்பூர்வ தேடல் சொற்களை முயற்சிக்கவும்:'
                  : 'No opportunities currently match your exact criteria. Try one of these recommended searches or reset filters:'}
              </p>
            </div>

            {suggestedAlternatives.length > 0 && (
              <div className="pt-2 flex items-center justify-center gap-2 flex-wrap max-w-lg mx-auto">
                {suggestedAlternatives.map((alt) => (
                  <button
                    key={alt}
                    type="button"
                    onClick={() => {
                      handleSearchChange(alt);
                      fetchOpportunities(alt);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-purple-900 bg-purple-50 hover:bg-purple-100 border border-purple-200 transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#582C83]" />
                    <span>{alt}</span>
                  </button>
                ))}
              </div>
            )}

            <div className="pt-2 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-4 py-2 text-xs font-bold text-white bg-[#582C83] hover:bg-purple-900 rounded-xl transition-colors shadow-xs"
              >
                {language === 'ta' ? 'அனைத்து வடிகட்டிகளையும் மீட்டமை' : 'Reset All Filters'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default OpportunitiesPage;
