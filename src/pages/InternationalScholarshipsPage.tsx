import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { 
  Globe, 
  Search, 
  Filter, 
  GraduationCap, 
  Calendar, 
  ExternalLink, 
  ShieldCheck, 
  Bookmark, 
  BookmarkPlus, 
  Clock, 
  DollarSign, 
  Plane, 
  FileText, 
  CheckCircle2, 
  HelpCircle, 
  ArrowRight, 
  Sparkles,
  Info,
  Award,
  BookOpen,
  MapPin,
  ChevronDown
} from 'lucide-react';
import { Opportunity } from '../types';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { EligibilityModal } from '../components/EligibilityModal';
import { ReportListingModal } from '../components/ReportListingModal';
import { OfficialDisclaimer } from '../components/OfficialDisclaimer';
import { resolveSafeOpportunityUrls } from '../utils/safeLinks';

// Country flag and metadata definitions
const DESTINATION_COUNTRIES = [
  { id: 'All', name: 'All Countries', flag: '🌐', count: 0 },
  { id: 'United States', name: 'United States', flag: '🇺🇸', count: 0 },
  { id: 'United Kingdom', name: 'United Kingdom', flag: '🇬🇧', count: 0 },
  { id: 'Canada', name: 'Canada', flag: '🇨🇦', count: 0 },
  { id: 'Australia', name: 'Australia', flag: '🇦🇺', count: 0 },
  { id: 'Germany', name: 'Germany', flag: '🇩🇪', count: 0 },
  { id: 'France', name: 'France', flag: '🇫🇷', count: 0 },
  { id: 'Japan', name: 'Japan', flag: '🇯🇵', count: 0 },
  { id: 'South Korea', name: 'South Korea', flag: '🇰🇷', count: 0 },
  { id: 'Singapore', name: 'Singapore', flag: '🇸🇬', count: 0 },
  { id: 'New Zealand', name: 'New Zealand', flag: '🇳🇿', count: 0 },
  { id: 'Ireland', name: 'Ireland', flag: '🇮🇪', count: 0 },
  { id: 'European Union', name: 'European Union', flag: '🇪🇺', count: 0 },
];

const DEGREE_LEVELS = [
  { id: 'All', label: 'All Degrees' },
  { id: "Master's", label: "Master's (PG)" },
  { id: 'PhD', label: 'PhD / Doctoral' },
  { id: "Bachelor's", label: "Bachelor's (UG)" },
  { id: 'Research', label: 'Research Fellowship' },
];

const FIELDS_OF_STUDY = [
  { id: 'All', label: 'All Fields of Study' },
  { id: 'STEM', label: 'STEM & Engineering' },
  { id: 'Sciences', label: 'Natural & Applied Sciences' },
  { id: 'Social Sciences', label: 'Social Sciences & Public Policy' },
  { id: 'Humanities', label: 'Humanities & Arts' },
  { id: 'Medicine', label: 'Medicine & Health' },
  { id: 'Business', label: 'Business & Management' }
];

const FUNDING_SOURCES = [
  { id: 'All', label: 'All Funding Sources' },
  { id: 'Government-funded', label: 'Government-funded' },
  { id: 'University-funded', label: 'University-funded' },
  { id: 'Bilateral', label: 'Bilateral & Multilateral' }
];

export const InternationalScholarshipsPage: React.FC = () => {
  const { user } = useAuth();
  const { language } = useLanguage();

  const [scholarships, setScholarships] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCountry, setSelectedCountry] = useState<string>('All');
  const [selectedDegree, setSelectedDegree] = useState<string>('All');
  const [selectedField, setSelectedField] = useState<string>('All');
  const [selectedSource, setSelectedSource] = useState<string>('All');
  const [onlyFullyFunded, setOnlyFullyFunded] = useState<boolean>(false);
  const [onlyUpcomingDeadlines, setOnlyUpcomingDeadlines] = useState<boolean>(false);
  const [onlyIndianCitizens, setOnlyIndianCitizens] = useState<boolean>(true);
  const [showGuide, setShowGuide] = useState<boolean>(false);

  // Modal states
  const [selectedOpportunity, setSelectedOpportunity] = useState<Opportunity | null>(null);
  const [isEligibilityOpen, setIsEligibilityOpen] = useState<boolean>(false);
  const [isReportOpen, setIsReportOpen] = useState<boolean>(false);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [trackedIds, setTrackedIds] = useState<Set<string>>(new Set());
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  useEffect(() => {
    fetchInternationalScholarships();
  }, []);

  const fetchInternationalScholarships = async () => {
    try {
      setLoading(true);
      // Fetch all opportunities from backend
      const res = await api.opportunities.getAll({ sort: 'default' });
      if (res.success && Array.isArray(res.opportunities)) {
        // Filter specifically for international study abroad scholarships (excluding Not Eligible & Closed)
        const intlList = res.opportunities.filter((o: Opportunity) => {
          if (o.strictEligibilityStatus === 'Not Eligible' || o.effectiveStatus === 'Closed' || o.status === 'Closed') {
            return false;
          }
          if (o.type === 'International Scholarship' || o.isInternational) return true;
          const text = `${o.title} ${o.description} ${o.officialSourceName} ${o.eligibility} ${o.destinationCountry || ''}`.toLowerCase();
          return (
            text.includes('chevening') ||
            text.includes('fulbright') ||
            text.includes('commonwealth') ||
            text.includes('daad') ||
            text.includes('charpak') ||
            text.includes('eiffel') ||
            text.includes('mext') ||
            text.includes('gks') ||
            text.includes('singa') ||
            text.includes('australia awards') ||
            text.includes('erasmus mundus') ||
            text.includes('vanier') ||
            text.includes('manaaki') ||
            text.includes('shastri') ||
            text.includes('study abroad') ||
            text.includes('international scholarship')
          );
        });

        setScholarships(intlList);

        // Populate saved list if user is logged in
        const saved = intlList.filter((o: Opportunity) => Boolean(o.isSaved)).map((o: Opportunity) => o._id);
        setSavedIds(new Set(saved));
      }
    } catch (err) {
      console.error('Failed to load international scholarships:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveToggle = async (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      window.location.href = '/login';
      return;
    }
    const isCurrentlySaved = savedIds.has(id);
    try {
      if (isCurrentlySaved) {
        await api.saved.remove(id);
        setSavedIds((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      } else {
        await api.saved.save(id);
        setSavedIds((prev) => new Set(prev).add(id));
      }
    } catch (err) {
      console.warn('Failed to toggle save:', err);
    }
  };

  const handleQuickTrack = async (e: React.MouseEvent, opp: Opportunity) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      window.location.href = '/login';
      return;
    }
    try {
      await api.applications.track({
        opportunityId: opp._id,
        status: 'Planning to Apply',
        stageName: 'Added from International Scholarships',
        notes: `Targeting Study Abroad: ${opp.title} (${opp.destinationCountry || 'Abroad'}).`
      });
      setTrackedIds((prev) => new Set(prev).add(opp._id));
      setActionNotice(`Added "${opp.title.slice(0, 30)}..." to your Application Tracker!`);
      setTimeout(() => setActionNotice(null), 4000);
    } catch (err: any) {
      if (err?.message?.includes('Unauthorized')) {
        window.location.href = '/login';
        return;
      }
      console.warn('Failed to track opportunity:', err);
    }
  };

  // Filtered scholarships with 8-point Smart Filter Suite
  const filteredScholarships = useMemo(() => {
    return scholarships.filter((item) => {
      // 1. Country Filter
      if (selectedCountry !== 'All') {
        const country = (item.destinationCountry || '').toLowerCase();
        const target = selectedCountry.toLowerCase();
        if (!country.includes(target) && !item.title.toLowerCase().includes(target)) {
          return false;
        }
      }

      // 2. Degree Filter
      if (selectedDegree !== 'All') {
        const deg = (item.degreeLevel || '').toLowerCase();
        const desc = (item.description || '').toLowerCase();
        const target = selectedDegree.toLowerCase();
        if (!deg.includes(target) && !desc.includes(target)) {
          return false;
        }
      }

      // 3. Field of Study Filter
      if (selectedField !== 'All') {
        const target = selectedField.toLowerCase();
        const fields = (item.fieldOfStudy || []).map((f) => f.toLowerCase());
        const hasFieldMatch = fields.some((f) => f.includes(target) || f.includes('all fields'));
        const textMatch = `${item.title} ${item.description} ${item.eligibility}`.toLowerCase().includes(target);
        if (!hasFieldMatch && !textMatch) return false;
      }

      // 4. Funding Source Filter
      if (selectedSource !== 'All') {
        const src = (item.fundingSourceType || '').toLowerCase();
        const text = `${item.officialSourceName} ${item.description}`.toLowerCase();
        const target = selectedSource.toLowerCase();
        if (!src.includes(target) && !text.includes(target)) {
          return false;
        }
      }

      // 5. Fully Funded Filter
      if (onlyFullyFunded) {
        const text = `${item.fundingAmount || ''} ${item.awardCoverage || ''} ${item.description || ''}`.toLowerCase();
        if (!text.includes('100%') && !text.includes('fully funded') && !text.includes('full tuition')) {
          return false;
        }
      }

      // 6. Upcoming Deadlines Filter
      if (onlyUpcomingDeadlines) {
        if (!item.applicationDeadline) return false;
        const diff = new Date(item.applicationDeadline).getTime() - new Date().getTime();
        if (diff < 0) return false;
      }

      // 7. Indian Citizens Eligible Filter
      if (onlyIndianCitizens) {
        const text = `${item.eligibility} ${item.eligibleApplicants?.join(' ') || ''}`.toLowerCase();
        // Check that it doesn't explicitly exclude Indians
        if (text.includes('not open to indian') || text.includes('eu citizens only')) {
          return false;
        }
      }

      // 8. Search Query
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        const match =
          item.title.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          (item.destinationCountry || '').toLowerCase().includes(q) ||
          (item.officialSourceName || '').toLowerCase().includes(q) ||
          (item.awardCoverage || '').toLowerCase().includes(q) ||
          item.eligibility.toLowerCase().includes(q);
        if (!match) return false;
      }

      return true;
    });
  }, [
    scholarships,
    selectedCountry,
    selectedDegree,
    selectedField,
    selectedSource,
    onlyFullyFunded,
    onlyUpcomingDeadlines,
    onlyIndianCitizens,
    searchQuery
  ]);

  // Country counts
  const countryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: scholarships.length };
    scholarships.forEach((s) => {
      const c = s.destinationCountry || 'Other';
      counts[c] = (counts[c] || 0) + 1;
    });
    return counts;
  }, [scholarships]);

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Section Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
          <div className="px-4 py-2 text-xs font-bold rounded-xl bg-purple-900 text-white shadow-xs flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-purple-200" />
            <span>{language === 'ta' ? 'சர்வதேச உதவித்தொகைகள்' : 'International Scholarships'}</span>
          </div>
          <Link
            to="/study-abroad"
            className="px-4 py-2 text-xs font-bold rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            {language === 'ta' ? 'வெளிநாட்டு வாய்ப்புகள் & அரசு திட்டங்கள்' : 'Study Abroad & International Opportunities'}
          </Link>
        </div>

        {/* Hero Banner Header */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-[#1E1B4B] to-[#311042] text-white p-6 sm:p-10 shadow-md border border-purple-900/30">
          <div className="relative z-10 max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-semibold border border-emerald-500/30">
              <Globe className="w-3.5 h-3.5 text-emerald-400" />
              <span>
                {language === 'ta'
                  ? 'வெளிநாட்டு கல்வி உதவித்தொகை போர்ட்டல்'
                  : 'International Study Abroad Portal for Indian Students'}
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
              {language === 'ta'
                ? 'சர்வதேச உதவித்தொகைகள் & வெளிநாட்டு உயர்கல்வி வாய்ப்புகள்'
                : 'International Scholarships & Study Abroad Grants'}
            </h1>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              {language === 'ta'
                ? 'அமெரிக்கா, இங்கிலாந்து, கனடா, ஆஸ்திரேலியா, ஜெர்மனி, பிரான்ஸ், ஜப்பான், சிங்கப்பூர் மற்றும் ஐரோப்பிய ஒன்றியத்தின் முழுமையான நிதி உதவிபெறும் அரசு உதவித்தொகைகள் (Fulbright, Chevening, DAAD, MEXT & Erasmus Mundus).'
                : 'Discover legitimate, 100% fully funded government and bilateral scholarships for Indian citizens to pursue Bachelor’s, Master’s, and PhD degrees abroad in the US, UK, Canada, Australia, Germany, France, Japan, and more.'}
            </p>

            {/* Quick Metrics Pills */}
            <div className="flex flex-wrap items-center gap-3 pt-2 text-xs font-medium text-slate-300">
              <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 backdrop-blur-sm border border-white/15">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>100% Verified Official Portals</span>
              </span>
              <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 backdrop-blur-sm border border-white/15">
                <DollarSign className="w-4 h-4 text-amber-400" />
                <span>Zero Tuition & Monthly Stipends</span>
              </span>
              <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 backdrop-blur-sm border border-white/15">
                <Plane className="w-4 h-4 text-sky-400" />
                <span>Return Airfare & Visa Covered</span>
              </span>
            </div>
          </div>

          {/* Guide Toggle Button */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              onClick={() => setShowGuide(!showGuide)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-white text-slate-900 hover:bg-slate-100 transition-colors shadow-xs"
            >
              <BookOpen className="w-4 h-4 text-purple-700" />
              <span>
                {showGuide
                  ? (language === 'ta' ? 'வழிகாட்டியை மூடு' : 'Hide Study Abroad Guide')
                  : (language === 'ta' ? 'இந்திய மாணவர்களுக்கான விண்ணப்ப வழிகாட்டி' : 'Indian Student Application Guide & Checklist')}
              </span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showGuide ? 'rotate-180' : ''}`} />
            </button>
            <Link
              to="/study-abroad"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-slate-200 bg-white/10 hover:bg-white/20 border border-white/20 transition-colors"
            >
              <span>{language === 'ta' ? 'வெளிநாட்டு திட்டங்கள்' : 'Study Abroad & International Opportunities'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Action Notice Banner */}
        {actionNotice && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center justify-between animate-in fade-in">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{actionNotice}</span>
            </div>
            <Link to="/saved" className="text-emerald-700 underline font-bold hover:text-emerald-900">
              View Tracker →
            </Link>
          </div>
        )}

        {/* Study Abroad Readiness Guide & Checklist for Indian Students */}
        {showGuide && (
          <div className="bg-white rounded-2xl border border-purple-200 p-6 sm:p-8 space-y-6 shadow-sm">
            <div className="border-b border-slate-100 pb-4">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Award className="w-5 h-5 text-purple-700" />
                <span>
                  {language === 'ta'
                    ? 'இந்திய மாணவர்களுக்கான சர்வதேச உதவித்தொகை தயார்நிலை பட்டியல்'
                    : 'Indian Student Step-by-Step Study Abroad Readiness Blueprint'}
                </span>
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Essential confirmed requirements to prepare before applying for international scholarships.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="p-4 rounded-xl bg-purple-50/70 border border-purple-100 space-y-2">
                <div className="w-8 h-8 rounded-lg bg-purple-600 text-white flex items-center justify-center font-bold text-sm">
                  1
                </div>
                <h3 className="text-xs font-bold text-slate-900">Valid Passport & Academic Transcripts</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Ensure your Indian passport has at least 18-24 months validity. Request official university transcripts in sealed envelopes or digitally signed WES/Apostille formats.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-purple-50/70 border border-purple-100 space-y-2">
                <div className="w-8 h-8 rounded-lg bg-purple-600 text-white flex items-center justify-center font-bold text-sm">
                  2
                </div>
                <h3 className="text-xs font-bold text-slate-900">Statement of Purpose (SOP) & Impact</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Draft an authentic 500-1000 word statement explaining why you chose this program, your past leadership, and specifically how your study will benefit India upon your return.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-purple-50/70 border border-purple-100 space-y-2">
                <div className="w-8 h-8 rounded-lg bg-purple-600 text-white flex items-center justify-center font-bold text-sm">
                  3
                </div>
                <h3 className="text-xs font-bold text-slate-900">Letters of Recommendation (LOR) & Tests</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Secure 2-3 strong recommendation letters from professors or employers. Prepare IELTS (Academic 6.5+), TOEFL iBT (90+), or confirm if your English-medium degree qualifies for a test waiver.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Country Quick Filter Tabs */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold px-1">
            <span>Filter by Destination Country</span>
            <span>{filteredScholarships.length} scholarships match your criteria</span>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            {DESTINATION_COUNTRIES.map((c) => {
              const isSelected = selectedCountry === c.id;
              const count = countryCounts[c.id] || 0;
              return (
                <button
                  key={c.id}
                  onClick={() => setSelectedCountry(c.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all border ${
                    isSelected
                      ? 'bg-purple-900 text-white border-purple-900 shadow-sm'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100 hover:border-slate-300'
                  }`}
                >
                  <span className="text-sm">{c.flag}</span>
                  <span>{c.name}</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                    isSelected ? 'bg-purple-700 text-purple-100' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Search & Comprehensive 8-Point Filter Suite */}
        <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4 shadow-xs">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            {/* Search Input */}
            <div className="sm:col-span-5 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  language === 'ta'
                    ? 'உதவித்தொகை பெயர், நாடு அல்லது கல்வித் தகுதி தேடவும்...'
                    : 'Search Fulbright, Chevening, DAAD, MEXT, degree level, or country...'
                }
                className="w-full pl-10 pr-4 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-600 focus:bg-white transition-all text-slate-900"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Degree Filter */}
            <div className="sm:col-span-2">
              <select
                value={selectedDegree}
                onChange={(e) => setSelectedDegree(e.target.value)}
                className="w-full px-3 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-purple-600"
              >
                {DEGREE_LEVELS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Field of Study Filter */}
            <div className="sm:col-span-3">
              <select
                value={selectedField}
                onChange={(e) => setSelectedField(e.target.value)}
                className="w-full px-3 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-purple-600"
              >
                {FIELDS_OF_STUDY.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Funding Source Filter */}
            <div className="sm:col-span-2">
              <select
                value={selectedSource}
                onChange={(e) => setSelectedSource(e.target.value)}
                className="w-full px-3 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-purple-600"
              >
                {FUNDING_SOURCES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Toggle Switches Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
            <label className="flex items-center justify-between p-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl cursor-pointer text-xs font-semibold text-slate-700 select-none">
              <span className="flex items-center gap-1.5">
                <Award className="w-4 h-4 text-purple-700" />
                <span>100% Fully Funded Only</span>
              </span>
              <input
                type="checkbox"
                checked={onlyFullyFunded}
                onChange={(e) => setOnlyFullyFunded(e.target.checked)}
                className="rounded text-purple-600 focus:ring-purple-500 w-4 h-4"
              />
            </label>

            <label className="flex items-center justify-between p-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl cursor-pointer text-xs font-semibold text-slate-700 select-none">
              <span className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-emerald-700" />
                <span>Open / Upcoming Deadlines</span>
              </span>
              <input
                type="checkbox"
                checked={onlyUpcomingDeadlines}
                onChange={(e) => setOnlyUpcomingDeadlines(e.target.checked)}
                className="rounded text-purple-600 focus:ring-purple-500 w-4 h-4"
              />
            </label>

            <label className="flex items-center justify-between p-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl cursor-pointer text-xs font-semibold text-slate-700 select-none">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-sky-700" />
                <span>Indian Citizens Eligible</span>
              </span>
              <input
                type="checkbox"
                checked={onlyIndianCitizens}
                onChange={(e) => setOnlyIndianCitizens(e.target.checked)}
                className="rounded text-purple-600 focus:ring-purple-500 w-4 h-4"
              />
            </label>
          </div>
        </div>

        {/* Scholarships Grid List */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-3">
            <div className="w-8 h-8 border-3 border-purple-600 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs font-semibold text-slate-600">
              Loading verified international scholarships...
            </p>
          </div>
        ) : filteredScholarships.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-4">
            <Globe className="w-12 h-12 text-slate-300 mx-auto" />
            <h3 className="text-sm font-bold text-slate-800">No international scholarships matched your criteria</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Try selecting “All Countries”, resetting your degree level filter, or clearing the search terms.
            </p>
            <button
              onClick={() => {
                setSelectedCountry('All');
                setSelectedDegree('All');
                setSelectedField('All');
                setSelectedSource('All');
                setOnlyFullyFunded(false);
                setOnlyUpcomingDeadlines(false);
                setOnlyIndianCitizens(true);
                setSearchQuery('');
              }}
              className="px-4 py-2 text-xs font-bold text-purple-800 bg-purple-50 hover:bg-purple-100 rounded-xl border border-purple-200 transition-colors"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
            {filteredScholarships.map((opportunity) => {
              const safeUrls = resolveSafeOpportunityUrls(opportunity);
              const exactDetailsUrl = safeUrls.detailsUrl;
              const directApplyUrl = safeUrls.applyUrl;
              const isApplyAvailable = safeUrls.isApplyAvailable;
              const fallbackPortalUrl = safeUrls.fallbackPortalUrl;
              const isSaved = savedIds.has(opportunity._id);
              const isTracked = trackedIds.has(opportunity._id);

              return (
                <div
                  key={opportunity._id}
                  className="group bg-white rounded-3xl border border-slate-200 hover:border-purple-300 hover:shadow-md transition-all p-6 flex flex-col justify-between relative"
                >
                  <div className="space-y-3.5">
                    {/* Country & Header Badges */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        {opportunity.destinationCountry && (
                          <span className="inline-flex items-center gap-1 text-sky-900 bg-sky-50 px-2.5 py-1 rounded-lg text-xs font-bold border border-sky-200">
                            <Globe className="w-3.5 h-3.5 text-sky-600" />
                            <span>{opportunity.destinationCountry}</span>
                          </span>
                        )}
                        {opportunity.degreeLevel && (
                          <span className="text-purple-900 bg-purple-50 px-2.5 py-1 rounded-lg text-xs font-bold border border-purple-200">
                            {opportunity.degreeLevel}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md text-[11px] font-semibold border border-emerald-200">
                          <ShieldCheck className="w-3 h-3 text-emerald-600" />
                          <span>Indian Citizens Eligible</span>
                        </span>
                      </div>

                      {/* Save & Report Buttons */}
                      <div className="flex items-center gap-1">
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setSelectedOpportunity(opportunity);
                            setIsReportOpen(true);
                          }}
                          title="Report inaccuracies"
                          className="p-1.5 rounded-lg text-slate-300 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        >
                          <HelpCircle className="w-4 h-4" />
                        </button>
                        <button
                          onClick={(e) => handleSaveToggle(e, opportunity._id)}
                          title={isSaved ? 'Remove from Saved' : 'Save for later'}
                          className={`p-1.5 rounded-lg transition-colors ${
                            isSaved
                              ? 'text-purple-700 bg-purple-50 hover:bg-purple-100'
                              : 'text-slate-300 hover:text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                        </button>
                      </div>
                    </div>

                    {/* Title & Official Source */}
                    <div>
                      <Link
                        to={`/opportunities/${opportunity._id}`}
                        className="text-base font-bold text-slate-900 hover:text-purple-900 transition-colors line-clamp-2"
                      >
                        {opportunity.title}
                      </Link>
                      <p className="text-xs text-slate-500 font-medium mt-1 flex items-center gap-1">
                        <span>{opportunity.officialSourceName}</span>
                      </p>
                    </div>

                    {/* Description */}
                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                      {opportunity.description}
                    </p>

                    {/* Award Coverage Highlights Box */}
                    {(opportunity.awardCoverage || opportunity.fundingAmount) && (
                      <div className="p-3 bg-purple-50/70 border border-purple-100 rounded-2xl space-y-1">
                        <div className="flex items-center gap-1 text-xs font-bold text-purple-900">
                          <Award className="w-3.5 h-3.5 text-purple-700 shrink-0" />
                          <span>Award Coverage & Benefits:</span>
                        </div>
                        <p className="text-xs text-slate-700 font-medium leading-relaxed">
                          {opportunity.awardCoverage || opportunity.fundingAmount}
                        </p>
                      </div>
                    )}

                    {/* Eligibility & Academic Requirements */}
                    <div className="p-3 bg-slate-50 rounded-2xl space-y-1.5 text-xs border border-slate-100">
                      <div>
                        <span className="font-bold text-slate-800">Eligibility: </span>
                        <span className="text-slate-600">{opportunity.eligibility}</span>
                      </div>
                      {opportunity.academicRequirements && (
                        <div className="pt-1 border-t border-slate-200/60">
                          <span className="font-bold text-slate-800">Academic Criteria: </span>
                          <span className="text-slate-600">{opportunity.academicRequirements}</span>
                        </div>
                      )}
                      {opportunity.languageRequirements && (
                        <div className="pt-1 border-t border-slate-200/60">
                          <span className="font-bold text-slate-800">Language Criteria: </span>
                          <span className="text-slate-600">{opportunity.languageRequirements}</span>
                        </div>
                      )}
                    </div>

                    {/* Required Documents Checklist Preview */}
                    {opportunity.requiredDocuments && opportunity.requiredDocuments.length > 0 && (
                      <div className="space-y-1">
                        <span className="text-[11px] font-bold text-slate-700">Required Documents:</span>
                        <div className="flex flex-wrap gap-1">
                          {opportunity.requiredDocuments.slice(0, 3).map((doc, idx) => (
                            <span key={idx} className="text-[10px] bg-white border border-slate-200 text-slate-700 px-2 py-0.5 rounded-md truncate max-w-[200px]">
                              {doc}
                            </span>
                          ))}
                          {opportunity.requiredDocuments.length > 3 && (
                            <span className="text-[10px] text-purple-700 font-bold px-1.5 py-0.5">
                              +{opportunity.requiredDocuments.length - 3} more
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Application Opening / Closing Dates & Verification */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pt-1">
                      {opportunity.applicationDeadline ? (
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>Deadline: </span>
                          <span className="font-bold text-slate-900">
                            {new Date(opportunity.applicationDeadline).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric'
                            })}
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                          <Clock className="w-3.5 h-3.5" />
                          <span>Rolling / Direct Annual Cohort</span>
                        </div>
                      )}

                      {opportunity.lastVerified && (
                        <span className="text-[11px] text-slate-400">
                          Verified: {opportunity.lastVerified}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions Row */}
                  <div className="pt-4 mt-4 border-t border-slate-100 space-y-2">
                    {/* Action Row 1: Eligibility & Tracker */}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => {
                          setSelectedOpportunity(opportunity);
                          setIsEligibilityOpen(true);
                        }}
                        className="flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-bold text-purple-900 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-xl transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-purple-700" />
                        <span>Check Eligibility</span>
                      </button>

                      <button
                        onClick={(e) => handleQuickTrack(e, opportunity)}
                        className={`flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-bold rounded-xl border transition-colors ${
                          isTracked
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <BookmarkPlus className="w-3.5 h-3.5 text-purple-700" />
                        <span>{isTracked ? 'In Tracker' : 'Add to Tracker'}</span>
                      </button>
                    </div>

                    {/* Action Row 2: Official Portal Links */}
                    <div className="space-y-1.5">
                      {/* Exact Details / Guidelines Circular Link */}
                      <a
                        href={exactDetailsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors text-center"
                      >
                        <FileText className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                        <span className="truncate">Official Circular / Guidelines</span>
                        <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
                      </a>

                      <div className="grid grid-cols-2 gap-1.5">
                        {/* Direct Apply or Official Portal Fallback */}
                        {isApplyAvailable && directApplyUrl ? (
                          <a
                            href={directApplyUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-center gap-1 px-2.5 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors text-center shadow-xs"
                          >
                            <span>Apply Online</span>
                            <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
                          </a>
                        ) : (
                          <a
                            href={fallbackPortalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex flex-col items-center justify-center px-2 py-1 text-[11px] font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl transition-colors text-center"
                          >
                            <div className="flex items-center gap-1">
                              <span>Official Portal</span>
                              <ExternalLink className="w-2.5 h-2.5 text-slate-500 shrink-0" />
                            </div>
                            <span className="text-[9px] text-slate-500 font-normal">
                              Direct link unavailable
                            </span>
                          </a>
                        )}

                        <Link
                          to={`/opportunities/${opportunity._id}`}
                          className="flex items-center justify-center gap-1 px-2.5 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition-colors text-center"
                        >
                          <Info className="w-3 h-3 text-slate-500 shrink-0" />
                          <span>Full Details</span>
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Official Disclaimer */}
        <OfficialDisclaimer />
      </div>

      {/* Eligibility Modal */}
      {selectedOpportunity && (
        <EligibilityModal
          opportunity={selectedOpportunity}
          isOpen={isEligibilityOpen}
          onClose={() => {
            setIsEligibilityOpen(false);
            setSelectedOpportunity(null);
          }}
          onTrackAdded={() => {
            if (selectedOpportunity) {
              setTrackedIds((prev) => new Set(prev).add(selectedOpportunity._id));
            }
          }}
        />
      )}

      {/* Report Modal */}
      {selectedOpportunity && (
        <ReportListingModal
          opportunity={selectedOpportunity}
          isOpen={isReportOpen}
          onClose={() => {
            setIsReportOpen(false);
            setSelectedOpportunity(null);
          }}
        />
      )}
    </div>
  );
};
