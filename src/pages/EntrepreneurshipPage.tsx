import React, { useState, useEffect } from 'react';
import { 
  Rocket, 
  ExternalLink, 
  Search, 
  Building2, 
  Sparkles, 
  CheckCircle2, 
  Calculator, 
  ShieldCheck,
  Lightbulb,
  ArrowRight
} from 'lucide-react';
import { api } from '../services/api';
import { Opportunity } from '../types/index';
import { OpportunityCard } from '../components/OpportunityCard';
import { OfficialDisclaimer } from '../components/OfficialDisclaimer';
import { useLanguage } from '../context/LanguageContext';
import { BusinessIdeaWizardModal } from '../components/BusinessIdeaWizardModal';

type SourceFilter = 
  | 'ALL' 
  | 'IC_DIC'
  | 'PMFME'
  | 'STARTUP_TN' 
  | 'EDII_TN' 
  | 'MSME'
  | 'STARTUP_INDIA' 
  | 'NIDHI' 
  | 'NSWS' 
  | 'NITI_AAYOG' 
  | 'DST';

export const EntrepreneurshipPage: React.FC = () => {
  const { language } = useLanguage();
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeSource, setActiveSource] = useState<SourceFilter>('ALL');
  const [activeCategory, setActiveCategory] = useState<string>('ALL');
  const [activeFundingType, setActiveFundingType] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isIdeaWizardOpen, setIsIdeaWizardOpen] = useState(false);

  // Interactive Calculator State
  const [calcScheme, setCalcScheme] = useState<'KKT' | 'NEEDS' | 'AABCS' | 'PMEGP' | 'PMFME' | 'UYEGP' | 'TWEES' | 'TANSEED'>('NEEDS');
  const [projectCost, setProjectCost] = useState<number>(2000000); // 20 Lakhs
  const [categoryType, setCategoryType] = useState<'SPECIAL' | 'GENERAL'>('SPECIAL');
  const [locationType, setLocationType] = useState<'RURAL' | 'URBAN'>('RURAL');

  useEffect(() => {
    const fetchEntrepreneurData = async () => {
      try {
        setLoading(true);
        const res = await api.opportunities.getAll({ type: 'Entrepreneurship' });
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
        console.error('Failed to load entrepreneurship opportunities:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchEntrepreneurData();
  }, []);

  // Filter schemes across sources, category, funding type, and search
  const filteredSchemes = opportunities.filter((opp) => {
    const matchesSearch = 
      opp.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      opp.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (opp.purpose && opp.purpose.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (opp.fundingAmount && opp.fundingAmount.toLowerCase().includes(searchQuery.toLowerCase())) ||
      opp.officialSourceName.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    // Filter by Source
    const sourceLower = opp.officialSourceName.toLowerCase();
    const titleLower = opp.title.toLowerCase();
    const urlLower = opp.officialSourceUrl.toLowerCase();

    if (activeSource === 'IC_DIC') {
      if (!sourceLower.includes('dic') && !urlLower.includes('msmeonline.tn.gov.in') && !titleLower.includes('kkt') && !titleLower.includes('aabcs') && !titleLower.includes('twees')) return false;
    } else if (activeSource === 'PMFME') {
      if (!sourceLower.includes('pmfme') && !titleLower.includes('pmfme') && !urlLower.includes('pmfme.mofpi')) return false;
    } else if (activeSource === 'STARTUP_TN') {
      if (!sourceLower.includes('startuptn') && !sourceLower.includes('tahdco') && !urlLower.includes('startuptn')) return false;
    } else if (activeSource === 'EDII_TN') {
      if (!sourceLower.includes('edii') && !urlLower.includes('editn') && !titleLower.includes('needs') && !titleLower.includes('uyegp')) return false;
    } else if (activeSource === 'MSME') {
      if (!sourceLower.includes('msme') && !sourceLower.includes('cgtmse') && !urlLower.includes('msme') && !titleLower.includes('pmegp') && !titleLower.includes('vishwakarma')) return false;
    } else if (activeSource === 'STARTUP_INDIA') {
      if (!sourceLower.includes('startup india') && !urlLower.includes('startupindia')) return false;
    } else if (activeSource === 'NIDHI') {
      if (!sourceLower.includes('nidhi') && !titleLower.includes('nidhi') && !urlLower.includes('nidhi')) return false;
    } else if (activeSource === 'NSWS') {
      if (!sourceLower.includes('nsws') && !urlLower.includes('nsws')) return false;
    } else if (activeSource === 'NITI_AAYOG') {
      if (!sourceLower.includes('niti') && !sourceLower.includes('atal') && !urlLower.includes('niti') && !urlLower.includes('aim.gov')) return false;
    } else if (activeSource === 'DST') {
      if (!sourceLower.includes('science and technology') && !sourceLower.includes('dst') && !urlLower.includes('dst.gov')) return false;
    }

    // Filter by Category
    if (activeCategory !== 'ALL' && opp.fundingCategory !== activeCategory) {
      return false;
    }

    // Filter by Funding Type
    if (activeFundingType !== 'ALL' && opp.fundingType !== activeFundingType) {
      return false;
    }

    return true;
  });

  // Subsidy & Grant Calculator Logic
  const calculateSubsidy = () => {
    let subsidyPct = 0;
    let maxSubsidy = 0;
    let estimatedGrant = 0;
    let promoterContributionPct = 5;
    let bankLoanPct = 70;
    let notes = '';

    if (calcScheme === 'KKT') {
      subsidyPct = 25;
      maxSubsidy = 50000;
      estimatedGrant = Math.min(projectCost * 0.25, maxSubsidy);
      promoterContributionPct = 0;
      bankLoanPct = 100 - (estimatedGrant / projectCost * 100);
      notes = 'KKT (Kalaignar Kaivinai Thittam): 25% subsidy up to ₹50,000 on loans up to ₹3L with 2%-5% interest subvention.';
    } else if (calcScheme === 'NEEDS') {
      subsidyPct = categoryType === 'SPECIAL' ? 25 : 25;
      maxSubsidy = 7500000;
      promoterContributionPct = categoryType === 'SPECIAL' ? 5 : 10;
      estimatedGrant = Math.min(projectCost * (subsidyPct / 100), maxSubsidy);
      bankLoanPct = 100 - promoterContributionPct - (estimatedGrant / projectCost * 100);
      notes = 'NEEDS (DIC & TIIC): 25% capital subsidy up to ₹75L (40% for sanitary workers) + 3% interest subvention for 9 years.';
    } else if (calcScheme === 'AABCS') {
      subsidyPct = 35;
      maxSubsidy = 10000000;
      promoterContributionPct = 0;
      estimatedGrant = Math.min(projectCost * 0.35, maxSubsidy);
      bankLoanPct = 100 - (estimatedGrant / projectCost * 100);
      notes = 'AABCS (DIC): 35% capital subsidy on eligible project cost up to ₹1.00 Crore (50% for sanitary workers) + 6% interest subvention.';
    } else if (calcScheme === 'PMEGP') {
      if (categoryType === 'SPECIAL') {
        subsidyPct = locationType === 'RURAL' ? 35 : 25;
        promoterContributionPct = 5;
      } else {
        subsidyPct = locationType === 'RURAL' ? 25 : 15;
        promoterContributionPct = 10;
      }
      maxSubsidy = 5000000 * (subsidyPct / 100);
      estimatedGrant = Math.min(projectCost * (subsidyPct / 100), maxSubsidy);
      bankLoanPct = 100 - promoterContributionPct - (estimatedGrant / projectCost * 100);
      notes = 'PMEGP (KVIC & DIC): 15% to 35% margin money credit-linked capital subsidy.';
    } else if (calcScheme === 'PMFME') {
      subsidyPct = 35;
      maxSubsidy = 1000000;
      promoterContributionPct = 10;
      estimatedGrant = Math.min(projectCost * 0.35, maxSubsidy);
      bankLoanPct = 100 - promoterContributionPct - (estimatedGrant / projectCost * 100);
      notes = 'PMFME (MoFPI & DIC): 35% credit-linked capital subsidy up to ₹10L for micro food units (3% AIF interest rebate).';
    } else if (calcScheme === 'UYEGP') {
      subsidyPct = 25;
      maxSubsidy = 375000;
      promoterContributionPct = categoryType === 'SPECIAL' ? 5 : 10;
      estimatedGrant = Math.min(projectCost * (subsidyPct / 100), maxSubsidy);
      bankLoanPct = 100 - promoterContributionPct - (estimatedGrant / projectCost * 100);
      notes = 'UYEGP (DIC): 25% subsidy on projects up to ₹15L (Business/Mfg: capped at ₹3.75L). Family income up to ₹8L.';
    } else if (calcScheme === 'TWEES') {
      subsidyPct = 25;
      maxSubsidy = 200000;
      promoterContributionPct = 5;
      estimatedGrant = Math.min(projectCost * 0.25, maxSubsidy);
      bankLoanPct = 100 - promoterContributionPct - (estimatedGrant / projectCost * 100);
      notes = 'TWEES (IC & DIC): 25% project cost subsidy up to ₹2 Lakh on loans up to ₹10 Lakh for women entrepreneurs.';
    } else if (calcScheme === 'TANSEED') {
      subsidyPct = 100;
      estimatedGrant = categoryType === 'SPECIAL' ? 1500000 : 1000000;
      maxSubsidy = estimatedGrant;
      promoterContributionPct = 0;
      bankLoanPct = 0;
      notes = 'StartupTN: 100% equity-free milestone seed grant for innovative early-stage startups.';
    }

    return {
      subsidyPct,
      estimatedGrant: Math.round(estimatedGrant),
      promoterContribution: Math.round(projectCost * (promoterContributionPct / 100)),
      promoterContributionPct,
      bankLoan: Math.max(0, Math.round(projectCost - estimatedGrant - (projectCost * (promoterContributionPct / 100)))),
      bankLoanPct: Math.max(0, Math.round(bankLoanPct)),
      notes
    };
  };

  const subsidyResults = calculateSubsidy();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* Hero Header Banner */}
      <div className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white rounded-3xl p-6 sm:p-10 shadow-lg border border-indigo-900/40">
        <div className="relative z-10 max-w-4xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-semibold">
            <Rocket className="w-3.5 h-3.5 text-emerald-400" />
            <span>IC & DIC Tamil Nadu & National Enterprise Portal</span>
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white leading-tight">
            {language === 'ta' ? 'அரசு தொழில்முனைவு மற்றும் மானிய திட்டங்கள்' : 'Entrepreneurship, Startup & MSME Funding Portal'}
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-3xl font-normal">
            Unified access to schemes implemented by the Directorate of Industries and Commerce (IC & DIC Tamil Nadu) and Central Ministries: KKT, NEEDS, AABCS, PMEGP, PMFME, UYEGP, and TWEES with direct official portal links, subsidy calculators, and step-by-step application procedures.
          </p>

          {/* Feature: I Have a Business Idea CTA */}
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              onClick={() => setIsIdeaWizardOpen(true)}
              className="px-5 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-bold text-xs sm:text-sm flex items-center gap-2 shadow-md transition-all"
            >
              <Lightbulb className="w-4 h-4 text-slate-950" />
              <span>{language === 'ta' ? 'என்னிடம் ஒரு தொழில் யோசனை உள்ளது (வழிகாட்டி)' : 'I Have a Business Idea (Interactive Matcher)'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Official Gateways Links */}
          <div className="pt-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 block mb-2 font-semibold">
              Official Portal Destinations:
            </span>
            <div className="flex flex-wrap gap-2 text-xs">
              {[
                { name: 'IC & DIC (TN MSME)', url: 'https://msmeonline.tn.gov.in/' },
                { name: 'PMFME (MoFPI)', url: 'https://pmfme.mofpi.gov.in/' },
                { name: 'KVIC / PMEGP', url: 'https://pmegp.msme.gov.in/' },
                { name: 'StartupTN', url: 'https://startuptn.in/' },
                { name: 'EDII-TN', url: 'https://editn.in/' },
                { name: 'Startup India', url: 'https://www.startupindia.gov.in/' },
                { name: 'NIDHI (DST)', url: 'https://dst.gov.in/national-initiative-developing-and-harnessing-innovations-nidhi' },
                { name: 'NSWS Single Window', url: 'https://www.nsws.gov.in/' },
              ].map((s) => (
                <a
                  key={s.name}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 border border-white/15 text-slate-200 hover:text-white transition-colors inline-flex items-center gap-1 font-medium"
                >
                  <span>{s.name}</span>
                  <ExternalLink className="w-2.5 h-2.5 text-emerald-400" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Capital Subsidy & Grant Calculator */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-emerald-50 text-emerald-700">
                <Calculator className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold text-slate-900">
                {language === 'ta' ? 'அரசு மானிய மதிப்பீட்டுக் கருவி' : 'Government Subsidy & Seed Grant Estimator'}
              </h2>
            </div>
            <p className="text-xs text-slate-500">
              Calculate official capital subsidies, non-dilutive prototype grants, and bank loan structures under IC & DIC and national schemes.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 px-3 py-1 bg-slate-100 rounded-full text-slate-700 text-xs font-medium self-start sm:self-auto">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Official Policy Guidelines</span>
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Controls */}
          <div className="lg:col-span-7 space-y-5">
            {/* Scheme Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
                1. Select Target Scheme (From IC & DIC)
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { id: 'KKT', label: 'KKT (DIC)', sub: '25% up to ₹50k' },
                  { id: 'NEEDS', label: 'NEEDS (DIC/TIIC)', sub: '25% up to ₹75L' },
                  { id: 'AABCS', label: 'AABCS (DIC)', sub: '35% up to ₹1 Cr' },
                  { id: 'PMEGP', label: 'PMEGP (MSME)', sub: '15%-35% Subsidy' },
                  { id: 'PMFME', label: 'PMFME (MoFPI)', sub: '35% up to ₹10L' },
                  { id: 'UYEGP', label: 'UYEGP (DIC)', sub: '25% up to ₹15L' },
                  { id: 'TWEES', label: 'TWEES (DIC)', sub: '25% up to ₹2L' },
                  { id: 'TANSEED', label: 'TANSEED (StartupTN)', sub: '₹10L - ₹15L Grant' },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setCalcScheme(s.id as any);
                      if (s.id === 'KKT') {
                        setProjectCost(300000);
                      } else if (s.id === 'TWEES') {
                        setProjectCost(1000000);
                      } else if (s.id === 'UYEGP') {
                        setProjectCost(1500000);
                      } else if (s.id === 'TANSEED') {
                        setProjectCost(1000000);
                      } else if (s.id === 'PMFME') {
                        setProjectCost(2500000);
                      } else if (s.id === 'NEEDS') {
                        setProjectCost(2000000);
                      }
                    }}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      calcScheme === s.id
                        ? 'border-emerald-600 bg-emerald-50/70 text-emerald-950 font-bold shadow-xs'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div className="text-xs font-bold">{s.label}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5">{s.sub}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Project Cost Slider */}
            {calcScheme !== 'TANSEED' && (
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <label className="font-bold text-slate-800 uppercase tracking-wider">
                    2. Estimated Project Cost
                  </label>
                  <span className="font-mono font-bold text-emerald-700 text-sm">
                    ₹{(projectCost).toLocaleString('en-IN')}
                  </span>
                </div>
                <input
                  type="range"
                  min={calcScheme === 'KKT' ? 50000 : calcScheme === 'TWEES' ? 100000 : calcScheme === 'UYEGP' ? 200000 : 1000000}
                  max={calcScheme === 'KKT' ? 300000 : calcScheme === 'TWEES' ? 1000000 : calcScheme === 'UYEGP' ? 1500000 : calcScheme === 'PMEGP' ? 5000000 : 30000000}
                  step={50000}
                  value={projectCost}
                  onChange={(e) => setProjectCost(Number(e.target.value))}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>₹{calcScheme === 'KKT' ? '50,000' : calcScheme === 'TWEES' ? '1 Lakh' : calcScheme === 'UYEGP' ? '2 Lakhs' : '10 Lakhs'}</span>
                  <span>₹{calcScheme === 'KKT' ? '3 Lakhs (Max)' : calcScheme === 'TWEES' ? '10 Lakhs (Max)' : calcScheme === 'UYEGP' ? '15 Lakhs (Max)' : calcScheme === 'PMEGP' ? '50 Lakhs (Max)' : '3 Crores'}</span>
                </div>
              </div>
            )}

            {/* Applicant Category & Location */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
                  Social Category / Founder Profile
                </label>
                <select
                  value={categoryType}
                  onChange={(e) => setCategoryType(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden bg-white"
                >
                  <option value="SPECIAL">Special Category (Women / SC / ST / BC / MBC / Minority / Differently-abled)</option>
                  <option value="GENERAL">General Category</option>
                </select>
              </div>

              {calcScheme === 'PMEGP' && (
                <div>
                  <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
                    Enterprise Location
                  </label>
                  <select
                    value={locationType}
                    onChange={(e) => setLocationType(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden bg-white"
                  >
                    <option value="RURAL">Rural Area (Eligible for 35% margin subsidy)</option>
                    <option value="URBAN">Urban Area (Eligible for 25% margin subsidy)</option>
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Breakdown Card */}
          <div className="lg:col-span-5 bg-gradient-to-br from-slate-900 to-indigo-950 text-white rounded-2xl p-6 space-y-5 shadow-md">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold">Estimated Financial Structure</span>
              <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 font-mono text-xs font-bold">
                {subsidyResults.subsidyPct}% Subsidy / Grant
              </span>
            </div>

            <div className="space-y-4">
              <div>
                <span className="text-xs text-slate-400 block mb-0.5">Government Subsidy / Grant Amount:</span>
                <div className="text-2xl sm:text-3xl font-black text-emerald-400">
                  ₹{subsidyResults.estimatedGrant.toLocaleString('en-IN')}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/10 text-xs">
                <div>
                  <span className="text-slate-400 block">Promoter Margin:</span>
                  <span className="font-bold text-white text-sm">
                    ₹{subsidyResults.promoterContribution.toLocaleString('en-IN')}
                  </span>
                  <span className="text-[10px] text-slate-400 block">({subsidyResults.promoterContributionPct}% contribution)</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Bank Loan Linkage:</span>
                  <span className="font-bold text-sky-300 text-sm">
                    ₹{subsidyResults.bankLoan.toLocaleString('en-IN')}
                  </span>
                  <span className="text-[10px] text-slate-400 block">({subsidyResults.bankLoanPct}% of project)</span>
                </div>
              </div>

              <div className="bg-white/10 p-3 rounded-xl text-[11px] text-slate-300 leading-relaxed space-y-1">
                <div className="font-semibold text-white flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Scheme Details</span>
                </div>
                <p>{subsidyResults.notes}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Complete Schemes Directory */}
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-emerald-600" />
              <span>Available Opportunities & Funding Schemes ({filteredSchemes.length})</span>
            </h2>
            <p className="text-xs text-slate-500">
              Filter by official source authority, funding category, and funding type.
            </p>
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search KKT, NEEDS, AABCS, PMFME, UYEGP..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden bg-white shadow-2xs"
            />
          </div>
        </div>

        {/* Source Filter Tabs */}
        <div className="space-y-2">
          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
            Filter by Official Source Authority:
          </label>
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'ALL', label: 'All Schemes', count: opportunities.length },
              { id: 'IC_DIC', label: 'IC & DIC Tamil Nadu', count: opportunities.filter(o => o.officialSourceName.toLowerCase().includes('dic') || o.officialSourceUrl.includes('msmeonline.tn.gov.in') || o.title.toLowerCase().includes('kkt') || o.title.toLowerCase().includes('aabcs') || o.title.toLowerCase().includes('twees')).length },
              { id: 'PMFME', label: 'PMFME (MoFPI)', count: opportunities.filter(o => o.officialSourceName.toLowerCase().includes('pmfme') || o.title.toLowerCase().includes('pmfme')).length },
              { id: 'EDII_TN', label: 'EDII-TN', count: opportunities.filter(o => o.officialSourceName.toLowerCase().includes('edii') || o.title.toLowerCase().includes('needs') || o.title.toLowerCase().includes('uyegp')).length },
              { id: 'STARTUP_TN', label: 'StartupTN', count: opportunities.filter(o => o.officialSourceName.toLowerCase().includes('startuptn') || o.officialSourceUrl.includes('startuptn')).length },
              { id: 'MSME', label: 'MSME (Central)', count: opportunities.filter(o => o.officialSourceName.toLowerCase().includes('msme') || o.title.toLowerCase().includes('pmegp') || o.title.toLowerCase().includes('cgtmse')).length },
              { id: 'STARTUP_INDIA', label: 'Startup India', count: opportunities.filter(o => o.officialSourceName.toLowerCase().includes('startup india') || o.officialSourceUrl.includes('startupindia')).length },
              { id: 'NIDHI', label: 'NIDHI (DST)', count: opportunities.filter(o => o.officialSourceName.toLowerCase().includes('nidhi') || o.title.toLowerCase().includes('nidhi')).length },
              { id: 'NSWS', label: 'NSWS', count: opportunities.filter(o => o.officialSourceName.toLowerCase().includes('nsws') || o.title.toLowerCase().includes('nsws')).length },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveSource(tab.id as any)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  activeSource === tab.id
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <span>{tab.label}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${activeSource === tab.id ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600 font-mono'}`}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Secondary Category & Funding Type Filters */}
        <div className="flex flex-wrap items-center gap-4 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-700">Category:</span>
            <select
              value={activeCategory}
              onChange={(e) => setActiveCategory(e.target.value)}
              className="px-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
            >
              <option value="ALL">All Categories</option>
              <option value="Government startup support">Government Startup Support</option>
              <option value="Business Loans & Subsidies">Business Loans & Credit</option>
              <option value="Grants and subsidies">Grants & Subsidies</option>
              <option value="MSME & Artisans">MSME Opportunities</option>
              <option value="Startup competitions">Startup Competitions & Challenges</option>
              <option value="Incubation & Accelerators">Incubators & Accelerators</option>
              <option value="Mentorship programmes">Mentorship Programmes</option>
              <option value="Women & Social Category">Women Entrepreneurship</option>
              <option value="Student & Research">Student Entrepreneurship</option>
              <option value="Rural & Farmer Entrepreneurship">Rural & Farmer Entrepreneurship</option>
              <option value="Self Employment">Self-Employment</option>
              <option value="Business training">Business Training & Upskilling</option>
              <option value="Government tenders">Government Tenders & Procurement (GeM)</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-700">Funding Type:</span>
            <select
              value={activeFundingType}
              onChange={(e) => setActiveFundingType(e.target.value)}
              className="px-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
            >
              <option value="ALL">All Funding Types</option>
              <option value="Capital Subsidy">Capital Subsidy</option>
              <option value="Grant">Grant (Equity-free)</option>
              <option value="Loan / Debt">Loan / Debt (Collateral-free)</option>
              <option value="Equity Funding">Equity Funding</option>
              <option value="Fellowship / Stipend">Fellowship / Monthly Stipend</option>
              <option value="Prize / Challenge">Prize / Innovation Challenge</option>
              <option value="Non-Financial / Approval">Approvals & Clearances</option>
            </select>
          </div>

          {(activeCategory !== 'ALL' || activeFundingType !== 'ALL' || activeSource !== 'ALL' || searchQuery) && (
            <button
              onClick={() => {
                setActiveCategory('ALL');
                setActiveFundingType('ALL');
                setActiveSource('ALL');
                setSearchQuery('');
              }}
              className="text-xs font-semibold text-rose-600 hover:text-rose-700 ml-auto"
            >
              Reset Filters
            </button>
          )}
        </div>

        {/* Opportunities Grid */}
        {loading ? (
          <div className="text-center py-16 space-y-3">
            <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="text-xs text-slate-500 font-medium">Loading verified schemes across official sources...</p>
          </div>
        ) : filteredSchemes.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredSchemes.map((opp) => (
              <OpportunityCard key={opp._id} opportunity={opp} />
            ))}
          </div>
        ) : (
          <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 p-8 space-y-3">
            <Rocket className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="text-sm font-semibold text-slate-800">No schemes found matching this combination</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Try resetting the source or category filters to explore programs from across the ecosystem.
            </p>
            <button
              onClick={() => {
                setActiveSource('ALL');
                setActiveCategory('ALL');
                setActiveFundingType('ALL');
                setSearchQuery('');
              }}
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>

      {/* Mandatory Official Disclaimer */}
      <OfficialDisclaimer />

      {/* Interactive Business Idea Wizard Modal */}
      <BusinessIdeaWizardModal
        isOpen={isIdeaWizardOpen}
        onClose={() => setIsIdeaWizardOpen(false)}
        allOpportunities={opportunities}
      />
    </div>
  );
};
