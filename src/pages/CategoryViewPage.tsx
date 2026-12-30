import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { OpportunityType, Opportunity } from '../types/index';
import { api } from '../services/api';
import { OpportunityCard } from '../components/OpportunityCard';
import { OfficialDisclaimer } from '../components/OfficialDisclaimer';
import { GlobalOpportunitySearch } from '../components/GlobalOpportunitySearch';
import { filterAndRankOpportunities } from '../utils/smartSearch';
import { useLanguage } from '../context/LanguageContext';
import { Filter, RotateCcw, MapPin, GraduationCap, Users, Globe, ArrowRight } from 'lucide-react';

interface CategoryViewPageProps {
  type: OpportunityType | string;
  title: string;
  description: string;
  categoryKey?: string;
}

export const CategoryViewPage: React.FC<CategoryViewPageProps> = ({
  type,
  title,
  description,
  categoryKey
}) => {
  const { language } = useLanguage();
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);

  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubFilter, setSelectedSubFilter] = useState('All');
  const [selectedState, setSelectedState] = useState('All');
  const [selectedEducation, setSelectedEducation] = useState('All');
  const [selectedSocialCategory, setSelectedSocialCategory] = useState('All');

  // Determine category identifier for search bar
  const resolvedCategoryKey = categoryKey || (() => {
    const t = type.toLowerCase();
    if (t.includes('scholarship')) return 'scholarships';
    if (t.includes('job')) return 'jobs';
    if (t.includes('scheme') || t.includes('welfare')) return 'schemes';
    if (t.includes('exam')) return 'exams';
    if (t.includes('entrepreneur')) return 'entrepreneurship';
    if (t.includes('intern')) return 'internships';
    if (t.includes('fellowship')) return 'fellowships';
    if (t.includes('apprentice')) return 'apprenticeships';
    return 'explore';
  })();

  // Sub-category pill options based on the active opportunity type
  const subCategoryFilters = useMemo(() => {
    const cat = resolvedCategoryKey;
    if (cat === 'scholarships') {
      return [
        { id: 'All', label: language === 'ta' ? 'அனைத்தும்' : 'All' },
        { id: 'International', label: language === 'ta' ? 'வெளிநாட்டு கல்வி (Study Abroad)' : 'Study Abroad (International)' },
        { id: 'Merit', label: language === 'ta' ? 'தகுதித் திறன் (Merit)' : 'Merit' },
        { id: 'Minority', label: language === 'ta' ? 'சிறுபான்மையினர்' : 'Minority' },
        { id: 'Research', label: language === 'ta' ? 'ஆராய்ச்சி (Research)' : 'Research' },
        { id: 'Women', label: language === 'ta' ? 'மகளிர் (Women)' : 'Women' },
        { id: 'SC/ST', label: language === 'ta' ? 'SC / ST' : 'SC/ST' },
        { id: 'School', label: language === 'ta' ? 'பள்ளி மாணவர்கள்' : 'School' },
        { id: 'Higher Education', label: language === 'ta' ? 'உயர் கல்வி' : 'Higher Education' }
      ];
    }
    if (cat === 'schemes') {
      return [
        { id: 'All', label: language === 'ta' ? 'அனைத்தும்' : 'All' },
        { id: 'Welfare', label: language === 'ta' ? 'மக்கள் நலம்' : 'Welfare' },
        { id: 'Housing', label: language === 'ta' ? 'வீட்டு வசதி' : 'Housing' },
        { id: 'Agriculture', label: language === 'ta' ? 'வேளாண்மை' : 'Agriculture' },
        { id: 'Financial Support', label: language === 'ta' ? 'நிதி உதவி' : 'Financial Support' },
        { id: 'Women & Children', label: language === 'ta' ? 'மகளிர் & குழந்தைகள்' : 'Women & Children' },
        { id: 'Healthcare', label: language === 'ta' ? 'மருத்துவம்' : 'Healthcare' }
      ];
    }
    if (cat === 'jobs') {
      return [
        { id: 'All', label: language === 'ta' ? 'அனைத்தும்' : 'All' },
        { id: 'Central Govt', label: language === 'ta' ? 'மத்திய அரசு' : 'Central Govt' },
        { id: 'State / TN', label: language === 'ta' ? 'தமிழ்நாடு அரசு' : 'State / TN' },
        { id: 'PSU', label: language === 'ta' ? 'பொதுத்துறை (PSU)' : 'PSU' },
        { id: 'Engineering', label: language === 'ta' ? 'பொறியியல் (Engineering)' : 'Engineering' },
        { id: 'Graduate', label: language === 'ta' ? 'பட்டதாரிகள்' : 'Graduate' },
        { id: '10th/12th', label: language === 'ta' ? '10வது / 12வது' : '10th/12th' }
      ];
    }
    if (cat === 'exams') {
      return [
        { id: 'All', label: language === 'ta' ? 'அனைத்தும்' : 'All' },
        { id: 'TNPSC', label: language === 'ta' ? 'TNPSC' : 'TNPSC' },
        { id: 'UPSC', label: language === 'ta' ? 'UPSC' : 'UPSC' },
        { id: 'SSC', label: language === 'ta' ? 'SSC' : 'SSC' },
        { id: 'Banking', label: language === 'ta' ? 'வங்கித் தேர்வுகள்' : 'Banking' },
        { id: 'Defence', label: language === 'ta' ? 'பாதுகாப்புப் படை' : 'Defence' },
        { id: 'Entrance', label: language === 'ta' ? 'நுழைவுத் தேர்வுகள்' : 'Entrance Exams' }
      ];
    }
    if (cat === 'internships') {
      return [
        { id: 'All', label: language === 'ta' ? 'அனைத்தும்' : 'All' },
        { id: 'Central Govt', label: language === 'ta' ? 'மத்திய அரசு' : 'Central Govt' },
        { id: 'State', label: language === 'ta' ? 'மாநில அரசு' : 'State' },
        { id: 'PSU', label: language === 'ta' ? 'பொதுத்துறை (PSU)' : 'PSU' },
        { id: 'Stipend', label: language === 'ta' ? 'உதவித்தொகை (Stipend)' : 'Stipend' },
        { id: 'Engineering', label: language === 'ta' ? 'பொறியியல்' : 'Engineering' }
      ];
    }
    if (cat === 'fellowships') {
      return [
        { id: 'All', label: language === 'ta' ? 'அனைத்தும்' : 'All' },
        { id: 'Doctoral', label: language === 'ta' ? 'முனைவர் பட்டம் (PhD)' : 'Doctoral / PhD' },
        { id: 'Postdoctoral', label: language === 'ta' ? 'போஸ்ட்-டாக்டோரல்' : 'Postdoctoral' },
        { id: 'Women', label: language === 'ta' ? 'மகளிர் விஞ்ஞானிகள்' : 'Women Scientists' },
        { id: 'Science', label: language === 'ta' ? 'அறிவியல் & தொழில்நுட்பம்' : 'Science & Tech' }
      ];
    }
    if (cat === 'apprenticeships') {
      return [
        { id: 'All', label: language === 'ta' ? 'அனைத்தும்' : 'All' },
        { id: 'NATS', label: language === 'ta' ? 'NATS திட்டம்' : 'NATS' },
        { id: 'NAPS', label: language === 'ta' ? 'NAPS திட்டம்' : 'NAPS' },
        { id: 'Railways', label: language === 'ta' ? 'ரயில்வே தொழிற்பயிற்சி' : 'Railways' },
        { id: 'Engineering', label: language === 'ta' ? 'பொறியியல் & டிப்ளமோ' : 'Engineering & Diploma' },
        { id: 'ITI', label: language === 'ta' ? 'ITI தொழிற்பிரிவு' : 'Trade / ITI' }
      ];
    }

    return [
      { id: 'All', label: language === 'ta' ? 'அனைத்தும்' : 'All' },
      { id: 'Central', label: language === 'ta' ? 'மத்திய அரசு' : 'Central' },
      { id: 'State', label: language === 'ta' ? 'மாநில அரசு' : 'State' }
    ];
  }, [resolvedCategoryKey, language]);

  useEffect(() => {
    const fetchCategoryData = async () => {
      try {
        setLoading(true);
        // Query backend for this type
        const res = await api.opportunities.getAll({ type, sort: 'default' });
        if (res.success && Array.isArray(res.opportunities)) {
          setOpportunities(
            res.opportunities.filter(
              (o: Opportunity) =>
                o.strictEligibilityStatus !== 'Not Eligible' &&
                o.effectiveStatus !== 'Closed' &&
                o.status !== 'Closed'
            )
          );
        }
      } catch (err) {
        console.warn(`Category ${type} data fallback triggered:`, err);
      } finally {
        setLoading(false);
      }
    };
    fetchCategoryData();
  }, [type]);

  // Combined smart filtering across search query, sub-filter, state, education, and social category
  const filteredOpportunities = useMemo(() => {
    let list = [...opportunities];

    // Sub-category pill filter
    if (selectedSubFilter !== 'All') {
      const sub = selectedSubFilter.toLowerCase();
      list = list.filter((opp) => {
        const text = `${opp.title} ${opp.description} ${opp.eligibility} ${(opp.education || []).join(' ')} ${(opp.category || []).join(' ')} ${opp.officialSourceName || ''} ${opp.specialFeatures || ''}`.toLowerCase();
        
        if (sub === 'international') {
          return opp.type === 'International Scholarship' || Boolean(opp.isInternational) || Boolean(opp.destinationCountry) || text.includes('abroad') || text.includes('fulbright') || text.includes('chevening') || text.includes('daad') || text.includes('mext');
        }
        if (sub === 'merit') {
          return text.includes('merit') || text.includes('academic') || text.includes('marks');
        }
        if (sub === 'minority') {
          return text.includes('minority') || text.includes('minorities') || opp.category?.some(c => ['OBC', 'Minority'].includes(c));
        }
        if (sub === 'research' || sub === 'doctoral') {
          return text.includes('research') || text.includes('phd') || text.includes('fellowship') || opp.education?.includes('PhD');
        }
        if (sub === 'women') {
          return text.includes('women') || text.includes('girl') || text.includes('female') || opp.genderCriteria?.toLowerCase().includes('female');
        }
        if (sub === 'sc/st') {
          return opp.category?.some(c => ['SC', 'ST'].includes(c)) || text.includes('sc') || text.includes('st') || text.includes('dalit');
        }
        if (sub === 'school' || sub === '10th/12th') {
          return opp.education?.some(e => ['School', '10th', '12th'].includes(e)) || text.includes('10th') || text.includes('12th') || text.includes('school');
        }
        if (sub === 'higher education' || sub === 'graduate') {
          return opp.education?.some(e => ['Undergraduate', 'Postgraduate', 'Degree'].includes(e)) || text.includes('degree') || text.includes('graduate');
        }
        if (sub === 'central govt' || sub === 'central') {
          return opp.state === 'All India' || text.includes('central') || text.includes('ministry') || text.includes('india');
        }
        if (sub === 'state / tn' || sub === 'state') {
          return opp.state === 'Tamil Nadu' || text.includes('tamil nadu') || text.includes('tnpsc') || text.includes('chennai');
        }
        if (sub === 'psu') {
          return text.includes('psu') || text.includes('isro') || text.includes('drdo') || text.includes('bhel') || text.includes('ongc') || text.includes('sail');
        }
        if (sub === 'engineering') {
          return text.includes('engineer') || text.includes('b.tech') || text.includes('diploma') || opp.education?.includes('B.Tech');
        }
        if (sub === 'tnpsc') {
          return text.includes('tnpsc') || text.includes('tamil nadu public service');
        }
        if (sub === 'upsc') {
          return text.includes('upsc') || text.includes('union public service');
        }
        if (sub === 'ssc') {
          return text.includes('ssc') || text.includes('staff selection');
        }
        if (sub === 'banking') {
          return text.includes('bank') || text.includes('ibps') || text.includes('sbi') || text.includes('rbi');
        }
        if (sub === 'defence') {
          return text.includes('defence') || text.includes('army') || text.includes('navy') || text.includes('air force') || text.includes('nda');
        }
        if (sub === 'entrance') {
          return opp.type === 'Entrance Exam' || text.includes('entrance') || text.includes('jee') || text.includes('gate') || text.includes('neet');
        }
        if (sub === 'stipend') {
          return text.includes('stipend') || Boolean(opp.fundingAmount);
        }
        if (sub === 'postdoctoral') {
          return text.includes('post-doctoral') || text.includes('postdoctoral') || text.includes('pdf');
        }
        if (sub === 'science') {
          return text.includes('science') || text.includes('technology') || text.includes('serb') || text.includes('csir') || text.includes('dst');
        }
        if (sub === 'nats' || sub === 'naps') {
          return text.includes(sub) || text.includes('apprenticeship');
        }
        if (sub === 'railways') {
          return text.includes('railway') || text.includes('rrc') || text.includes('southern railway');
        }
        if (sub === 'iti') {
          return text.includes('iti') || text.includes('trade');
        }
        if (sub === 'welfare') {
          return opp.type === 'Welfare' || text.includes('welfare') || text.includes('pension');
        }
        if (sub === 'housing') {
          return opp.type === 'Housing' || text.includes('house') || text.includes('pmay');
        }
        if (sub === 'agriculture') {
          return opp.type === 'Agriculture' || text.includes('kisan') || text.includes('agri') || text.includes('farmer');
        }
        if (sub === 'financial support') {
          return Boolean(opp.fundingAmount) || text.includes('grant') || text.includes('financial') || text.includes('incentive');
        }
        if (sub === 'women & children') {
          return text.includes('women') || text.includes('child') || text.includes('girl') || text.includes('mahila');
        }
        if (sub === 'healthcare') {
          return text.includes('health') || text.includes('ayushman') || text.includes('medical');
        }

        return text.includes(sub);
      });
    }

    // Apply Smart Search with multi-attribute & partial text matching + extra filters (state, education, category)
    return filterAndRankOpportunities(list, searchQuery, {
      state: selectedState,
      education: selectedEducation,
      category: selectedSocialCategory
    });
  }, [
    opportunities,
    searchQuery,
    selectedSubFilter,
    selectedState,
    selectedEducation,
    selectedSocialCategory
  ]);

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedSubFilter('All');
    setSelectedState('All');
    setSelectedEducation('All');
    setSelectedSocialCategory('All');
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedSubFilter !== 'All' ||
    selectedState !== 'All' ||
    selectedEducation !== 'All' ||
    selectedSocialCategory !== 'All';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* 1. GLOBAL SEARCH BAR directly below navbar */}
      <GlobalOpportunitySearch
        category={resolvedCategoryKey}
        value={searchQuery}
        onChange={setSearchQuery}
        onClear={() => setSearchQuery('')}
        onSearch={(term) => setSearchQuery(term)}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 flex-1 w-full">
        {/* 2. PAGE TITLE & 3. PAGE DESCRIPTION */}
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            {title}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-3xl leading-relaxed">
            {description}
          </p>
        </div>

        {/* Official Disclaimer */}
        <OfficialDisclaimer compact />

        {/* Study Abroad Spotlight Banner for Scholarships */}
        {resolvedCategoryKey === 'scholarships' && (
          <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-purple-900 via-indigo-900 to-slate-900 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm border border-purple-800/40">
            <div className="space-y-1 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold border border-emerald-500/30">
                <Globe className="w-3 h-3 text-emerald-400" />
                <span>{language === 'ta' ? 'வெளிநாட்டு கல்வி பிரிவு' : 'Study Abroad Special Section'}</span>
              </div>
              <h2 className="text-sm sm:text-base font-bold text-white">
                {language === 'ta'
                  ? 'சர்வதேச உதவித்தொகைகள் (Fulbright, Chevening, DAAD, MEXT & Erasmus)'
                  : 'International Scholarships for Indian Students (US, UK, Germany, Canada, Australia & more)'}
              </h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                {language === 'ta'
                  ? '100% முழுமையான கல்வி கட்டண விலக்கு, மாத உதவித்தொகை மற்றும் விமான கட்டண உதவித்தொகைகளை கண்டறியவும்.'
                  : 'Discover 100% fully funded government scholarships with zero tuition fees, monthly living stipends, and visa sponsorship.'}
              </p>
            </div>
            <Link
              to="/international-scholarships"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-all shadow-xs shrink-0"
            >
              <span>{language === 'ta' ? 'வெளிநாட்டு உதவித்தொகைகள்' : 'Explore Study Abroad'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {/* 4. CATEGORY FILTERS (Pills) + State & Education Controls */}
        <div className="space-y-3">
          {/* Main Category Sub-Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1.5 scrollbar-thin">
            {subCategoryFilters.map((tab) => {
              const isActive = selectedSubFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setSelectedSubFilter(tab.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border shrink-0 ${
                    isActive
                      ? 'bg-[#582C83] text-white border-[#582C83] shadow-sm'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Secondary Filter Dropdowns Row: State, Education, Social Category */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 sm:p-4 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                {/* State Filter */}
                <div className="flex items-center gap-1.5 text-xs text-slate-600">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="font-medium text-slate-500">{language === 'ta' ? 'மாநிலம்:' : 'State:'}</span>
                  <select
                    value={selectedState}
                    onChange={(e) => setSelectedState(e.target.value)}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-purple-500"
                  >
                    <option value="All">{language === 'ta' ? 'அனைத்தும்' : 'All India / All States'}</option>
                    <option value="Tamil Nadu">Tamil Nadu</option>
                    <option value="All India">All India</option>
                    <option value="Kerala">Kerala</option>
                    <option value="Karnataka">Karnataka</option>
                    <option value="Delhi">Delhi</option>
                  </select>
                </div>

                {/* Education Filter */}
                <div className="flex items-center gap-1.5 text-xs text-slate-600">
                  <GraduationCap className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="font-medium text-slate-500">{language === 'ta' ? 'கல்வி:' : 'Education:'}</span>
                  <select
                    value={selectedEducation}
                    onChange={(e) => setSelectedEducation(e.target.value)}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-purple-500"
                  >
                    <option value="All">{language === 'ta' ? 'அனைத்தும்' : 'All Education'}</option>
                    <option value="School">School / 10th / 12th</option>
                    <option value="Diploma">Diploma</option>
                    <option value="Undergraduate">Undergraduate / Degree</option>
                    <option value="B.Tech">B.Tech / Engineering</option>
                    <option value="Postgraduate">Postgraduate</option>
                    <option value="PhD">PhD / Research</option>
                  </select>
                </div>

                {/* Social Category Filter */}
                <div className="flex items-center gap-1.5 text-xs text-slate-600">
                  <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="font-medium text-slate-500">{language === 'ta' ? 'பிரிவு:' : 'Category:'}</span>
                  <select
                    value={selectedSocialCategory}
                    onChange={(e) => setSelectedSocialCategory(e.target.value)}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-purple-500"
                  >
                    <option value="All">{language === 'ta' ? 'அனைத்தும்' : 'All Categories'}</option>
                    <option value="General">General</option>
                    <option value="OBC">OBC</option>
                    <option value="SC">SC</option>
                    <option value="ST">ST</option>
                    <option value="EWS">EWS</option>
                  </select>
                </div>
              </div>

              {/* Reset Filters Button */}
              {hasActiveFilters && (
                <button
                  onClick={handleResetFilters}
                  className="flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{language === 'ta' ? 'வடிகட்டிகளை மீட்டமை' : 'Reset Filters'}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 5. RESULT COUNT */}
        <div className="flex items-center justify-between text-xs sm:text-sm text-slate-600 border-b border-slate-200/80 pb-2">
          <div>
            {loading ? (
              <span className="text-slate-400">{language === 'ta' ? 'ஏற்றுகிறது...' : 'Loading opportunities...'}</span>
            ) : filteredOpportunities.length > 0 ? (
              <span>
                <strong className="text-slate-900 font-bold">{filteredOpportunities.length}</strong>{' '}
                {language === 'ta'
                  ? 'வாய்ப்புகள் கண்டறியப்பட்டன'
                  : filteredOpportunities.length === 1
                  ? 'opportunity found'
                  : 'opportunities found'}
                {searchQuery.trim() && (
                  <span className="text-purple-700 font-medium ml-1">
                    matching &ldquo;{searchQuery.trim()}&rdquo;
                  </span>
                )}
              </span>
            ) : (
              <span className="text-slate-700 font-semibold">
                {language === 'ta' ? 'வாய்ப்புகள் எதுவும் கண்டறியப்படவில்லை' : 'No opportunities found'}
                {searchQuery.trim() && (
                  <span className="text-slate-500 font-normal ml-1">
                    for &ldquo;{searchQuery.trim()}&rdquo;
                  </span>
                )}
              </span>
            )}
          </div>

          <div className="text-xs text-slate-500 hidden sm:block">
            {selectedSubFilter !== 'All' ? `Filtered by ${selectedSubFilter}` : 'All Sub-categories'}
          </div>
        </div>

        {/* 6. OPPORTUNITY CARDS */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="bg-white rounded-xl p-5 border border-slate-200 animate-pulse space-y-3">
                <div className="h-4 bg-slate-200 rounded w-1/4"></div>
                <div className="h-5 bg-slate-200 rounded w-3/4"></div>
                <div className="h-16 bg-slate-100 rounded"></div>
              </div>
            ))}
          </div>
        ) : filteredOpportunities.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredOpportunities.map((opp) => (
              <OpportunityCard key={opp._id} opportunity={opp} />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-4 shadow-2xs">
            <div className="w-12 h-12 rounded-full bg-purple-50 text-[#582C83] flex items-center justify-center mx-auto">
              <Filter className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-bold text-slate-800">
                {language === 'ta' ? 'பொருந்தும் வாய்ப்புகள் எதுவும் இல்லை' : 'No opportunities match your search criteria'}
              </p>
              <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                {language === 'ta'
                  ? 'தேடல் சொற்களை மாற்றி அல்லது வடிகட்டிகளை மீட்டமைத்து மீண்டும் முயற்சிக்கவும்.'
                  : 'Try typing a partial term (e.g., "tnp", "engi", "women") or clearing your state/category filters.'}
              </p>
            </div>
            {hasActiveFilters && (
              <button
                onClick={handleResetFilters}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#582C83] hover:bg-purple-900 rounded-xl transition-colors shadow-xs"
              >
                {language === 'ta' ? 'அனைத்து வடிகட்டிகளையும் மீட்டமை' : 'Reset All Filters'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
