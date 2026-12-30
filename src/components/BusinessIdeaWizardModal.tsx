import React, { useState } from 'react';
import {
  X,
  Lightbulb,
  Sparkles,
  ArrowRight,
  ShieldAlert,
  CheckCircle2,
  Building2,
  Banknote,
  GraduationCap,
  Award,
  Compass,
  ExternalLink
} from 'lucide-react';
import { Opportunity } from '../types/index';
import { useLanguage } from '../context/LanguageContext';
import { OpportunityCard } from './OpportunityCard';

interface BusinessIdeaWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  allOpportunities: Opportunity[];
}

export const BusinessIdeaWizardModal: React.FC<BusinessIdeaWizardModalProps> = ({
  isOpen,
  onClose,
  allOpportunities
}) => {
  const { language } = useLanguage();

  // Wizard fields
  const [ideaTitle, setIdeaTitle] = useState<string>('');
  const [industry, setIndustry] = useState<string>('Agritech & Food Processing');
  const [skills, setSkills] = useState<string>('Technical & Engineering');
  const [location, setLocation] = useState<string>('Tamil Nadu');
  const [stage, setStage] = useState<string>('Idea Stage / Concept');
  const [investmentCapacity, setInvestmentCapacity] = useState<string>('₹50,000 - ₹2,00,000');
  const [fundingPreference, setFundingPreference] = useState<string>('Capital Subsidy / Bank Linked');
  const [hasEvaluated, setHasEvaluated] = useState<boolean>(false);

  if (!isOpen) return null;

  // Filter recommendations based on answers
  const recommendedSchemes = allOpportunities.filter(o => {
    const isEnt =
      o.type === 'Entrepreneurship' ||
      o.type === 'Self Employment' ||
      (o.title + ' ' + o.description).toLowerCase().includes('startup') ||
      (o.title + ' ' + o.description).toLowerCase().includes('subsidy') ||
      (o.title + ' ' + o.description).toLowerCase().includes('dic');

    if (!isEnt) return false;

    // State filter
    if (location !== 'All India' && o.state !== 'All India' && o.state !== location) {
      return false;
    }

    return true;
  }).slice(0, 4);

  const handleEvaluate = (e: React.FormEvent) => {
    e.preventDefault();
    setHasEvaluated(true);
  };

  const handleReset = () => {
    setHasEvaluated(false);
    setIdeaTitle('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="idea-wizard-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs text-amber-300 font-bold uppercase tracking-wider">
              <Lightbulb className="w-4 h-4 text-amber-400" />
              <span>{language === 'ta' ? 'என்னிடம் ஒரு தொழில் யோசனை உள்ளது' : 'I Have a Business Idea'}</span>
            </div>
            <h2 id="idea-wizard-title" className="text-base sm:text-lg font-bold text-white">
              {language === 'ta' ? 'தொழில் யோசனை மதிப்பீடு & மானிய பரிந்துரை' : 'Business Idea Evaluator & Scheme Matcher'}
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Statutory Funding Disclaimer */}
          <div className="p-3.5 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5 leading-relaxed">
            <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <p>
              <strong>{language === 'ta' ? 'அதிகாரப்பூர்வ நிபந்தனை:' : 'Important Notice:'}</strong>{' '}
              {language === 'ta'
                ? 'வெற்றிவழி அரசு திட்டங்கள் மற்றும் மானியங்கள் பற்றிய தகவல் வழிகாட்டியை மட்டுமே வழங்குகிறது. கடன் அல்லது நிதி ஒப்புதலுக்கு எவ்வித வாக்குறுதியும் அளிக்கப்படுவதில்லை. அரசின் மாவட்ட அளவிலான தேர்வுக் குழுக்கள் மற்றும் வங்கிகளே முழு உரிமை கொண்டவை.'
                : 'VetriVazhi strictly provides opportunity aggregation and discovery. We never guarantee loan sanctions, grant awards, or investor funding. Approvals strictly depend on formal appraisal by District Industries Centres (DICs), Task Force Committees, and financing banks.'}
            </p>
          </div>

          {!hasEvaluated ? (
            <form onSubmit={handleEvaluate} className="space-y-5">
              {/* Idea Title */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-800">
                  {language === 'ta' ? 'உங்கள் தொழில் யோசனை (சுருக்கமாக)' : 'Your Business Concept / Idea Summary'}
                </label>
                <input
                  type="text"
                  value={ideaTitle}
                  onChange={e => setIdeaTitle(e.target.value)}
                  placeholder={
                    language === 'ta'
                      ? 'எ.கா. பாரம்பரிய தானிய மதிப்புக்கூட்டு உணவுப் பொருட்கள் தயாரிப்பு...'
                      : 'e.g. Cold-pressed edible oil processing unit, solar-powered agro cold storage, IoT sensor fabrication...'
                  }
                  required
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-[#582C83] text-slate-800"
                />
              </div>

              {/* Grid Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    {language === 'ta' ? 'தொழில் துறை' : 'Industry / Sector'}
                  </label>
                  <select
                    value={industry}
                    onChange={e => setIndustry(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 bg-white font-medium text-slate-800"
                  >
                    <option value="Agritech & Food Processing">Agritech & Food Processing (ODOP)</option>
                    <option value="Manufacturing & Engineering">Manufacturing & Engineering Products</option>
                    <option value="IT, AI & Software">IT, Software, AI & Electronics</option>
                    <option value="Textiles, Apparels & Handloom">Textiles, Apparels & Handloom</option>
                    <option value="Traditional Crafts & Artisans">Traditional Crafts & Artisans</option>
                    <option value="Clean Energy, Solar & EV">Clean Energy, Solar & EV Mobility</option>
                    <option value="Retail, Services & Logistics">Services, Repair & Logistics</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    {language === 'ta' ? 'தொழில் முனைவோர் பின்னணி / திறன்கள்' : 'Skills & Background'}
                  </label>
                  <select
                    value={skills}
                    onChange={e => setSkills(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 bg-white font-medium text-slate-800"
                  >
                    <option value="Technical & Engineering">Technical / Engineering Degree</option>
                    <option value="Traditional Artisan">Practicing Traditional Artisan / Maker</option>
                    <option value="Agricultural Farmer">Farmer / Agri Graduate</option>
                    <option value="Women Entrepreneur">Women Entrepreneur</option>
                    <option value="SC/ST Entrepreneur">SC / ST Entrepreneur</option>
                    <option value="First-Time Youth">First-time Youth Entrepreneur</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    {language === 'ta' ? 'தொழில் தொடங்கும் இடம்' : 'Location of Enterprise'}
                  </label>
                  <select
                    value={location}
                    onChange={e => setLocation(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 bg-white font-medium text-slate-800"
                  >
                    <option value="Tamil Nadu">Tamil Nadu (All 38 Districts)</option>
                    <option value="All India">All India (Any State / UT)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    {language === 'ta' ? 'தொழிலின் தற்போதைய நிலை' : 'Current Business Stage'}
                  </label>
                  <select
                    value={stage}
                    onChange={e => setStage(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 bg-white font-medium text-slate-800"
                  >
                    <option value="Idea Stage / Concept">Idea Stage (Just getting started)</option>
                    <option value="Prototype Built">Proof of Concept / Prototype Ready</option>
                    <option value="Early Customers">Early Revenue / Pilot Launched</option>
                    <option value="MSME Expansion">Existing Business Scaling Up</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    {language === 'ta' ? 'சுய முதலீட்டுத் திறன்' : 'Your Investment Capacity'}
                  </label>
                  <select
                    value={investmentCapacity}
                    onChange={e => setInvestmentCapacity(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 bg-white font-medium text-slate-800"
                  >
                    <option value="< ₹50,000">&lt; ₹50,000 (Minimal capital)</option>
                    <option value="₹50,000 - ₹2,00,000">₹50,000 - ₹2,00,000</option>
                    <option value="₹2,00,000 - ₹10,00,000">₹2,00,000 - ₹10,00,000</option>
                    <option value="> ₹10,00,000">&gt; ₹10,00,000 (Substantial promoter equity)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    {language === 'ta' ? 'தேவைப்படும் நிதி வகை' : 'Preferred Financial Support'}
                  </label>
                  <select
                    value={fundingPreference}
                    onChange={e => setFundingPreference(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 bg-white font-medium text-slate-800"
                  >
                    <option value="Capital Subsidy / Bank Linked">Capital Subsidy + Bank Loan (NEEDS/PMEGP/KKT)</option>
                    <option value="Equity-Free Grant">Equity-Free Grant (BIRAC / TANSEED / Startup India)</option>
                    <option value="Micro Business Loan">Micro Credit / Working Capital (UYEGP / PM SVANidhi)</option>
                    <option value="Incubation & Prototyping Space">Incubation Lab & Technical Mentorship</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 text-xs text-slate-600 hover:text-slate-900 font-medium rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#582C83] hover:bg-[#462368] text-white text-xs font-bold rounded-xl transition-all shadow-xs flex items-center gap-2"
                >
                  <Sparkles className="w-4 h-4 text-emerald-300" />
                  <span>{language === 'ta' ? 'பொருத்தமான திட்டங்களைக் காண்க' : 'Find Matching Schemes & Subsidies'}</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-6">
              {/* Summary of Evaluated Concept */}
              <div className="p-4 bg-slate-900 text-white rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-emerald-400 font-mono uppercase tracking-wider font-bold">
                    Evaluated Business Profile
                  </span>
                  <button
                    onClick={handleReset}
                    className="text-xs text-slate-300 hover:text-white underline"
                  >
                    Modify Inputs
                  </button>
                </div>
                <h3 className="text-base font-bold text-white">"{ideaTitle}"</h3>
                <div className="flex flex-wrap gap-2 text-xs text-slate-300 pt-1">
                  <span className="bg-white/10 px-2 py-0.5 rounded-md">{industry}</span>
                  <span className="bg-white/10 px-2 py-0.5 rounded-md">{skills}</span>
                  <span className="bg-white/10 px-2 py-0.5 rounded-md">{stage}</span>
                  <span className="bg-white/10 px-2 py-0.5 rounded-md">Location: {location}</span>
                </div>
              </div>

              {/* Funding Type Clarification Table */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-200">
                  <span className="font-bold text-emerald-950 block">Capital Subsidy</span>
                  <span className="text-[11px] text-emerald-800">25% - 50% government grant credited towards project cost.</span>
                </div>
                <div className="p-2.5 bg-sky-50 rounded-xl border border-sky-200">
                  <span className="font-bold text-sky-950 block">Bank Loan</span>
                  <span className="text-[11px] text-sky-800">Collateral-free credit under CGTMSE with interest subvention.</span>
                </div>
                <div className="p-2.5 bg-purple-50 rounded-xl border border-purple-200">
                  <span className="font-bold text-purple-950 block">Grant / Seed Fund</span>
                  <span className="text-[11px] text-purple-800">Non-repayable innovation funding for early prototypes.</span>
                </div>
                <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-200">
                  <span className="font-bold text-amber-950 block">Incubation Space</span>
                  <span className="text-[11px] text-amber-800">Lab equipment, mentorship, and GeM procurement access.</span>
                </div>
              </div>

              {/* Recommended Schemes Grid */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#582C83]" />
                  <span>Top Recommended Official Schemes ({recommendedSchemes.length})</span>
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {recommendedSchemes.map(opp => (
                    <OpportunityCard key={opp._id} opportunity={opp} />
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
