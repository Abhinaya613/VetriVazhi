import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Compass,
  ArrowRight,
  Sparkles,
  BookOpen,
  Briefcase,
  GraduationCap,
  Landmark,
  Rocket,
  CheckCircle2,
  ExternalLink,
  ChevronRight,
  Filter,
  Share2,
  Award
} from 'lucide-react';
import { Opportunity, CareerRoadmap, CareerMilestone } from '../types/index';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { OpportunityCard } from '../components/OpportunityCard';
import { OpportunityGapAnalyzerModal } from '../components/OpportunityGapAnalyzerModal';
import { Target } from 'lucide-react';

export const CareerRoadmapPage: React.FC = () => {
  const { user } = useAuth();
  const { language } = useLanguage();
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // User roadmap inputs
  const [qualification, setQualification] = useState<string>(
    user?.educationLevel || 'Undergraduate'
  );
  const [course, setCourse] = useState<string>(user?.course || 'B.Tech AI & Data Science');
  const [interest, setInterest] = useState<string>(
    user?.interests?.[0] || 'Software & Artificial Intelligence'
  );
  const [careerGoal, setCareerGoal] = useState<string>('Software & AI Specialist');
  const [generatedRoadmap, setGeneratedRoadmap] = useState<CareerRoadmap | null>(null);
  const [isGapAnalyzerOpen, setIsGapAnalyzerOpen] = useState(false);

  // Fetch opportunities to link dynamically
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const res = await api.opportunities.getAll({ limit: 150 });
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
        console.error('Failed to load opportunities for career path:', err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  // Preset career goal pathways
  const goalPresets = [
    {
      goal: 'Software & AI Specialist',
      edu: 'Undergraduate',
      course: 'B.Tech AI & Data Science / CSE',
      interest: 'Software & Artificial Intelligence',
      industry: 'Technology & IT'
    },
    {
      goal: 'IAS / IPS Civil Servant',
      edu: 'Undergraduate',
      course: 'Any Degree (B.Tech / B.A / B.Sc)',
      interest: 'Civil Services & Public Administration',
      industry: 'Public Governance'
    },
    {
      goal: 'Government Assistant Engineer (AE/JE)',
      edu: 'Undergraduate',
      course: 'B.E / B.Tech (Civil / Mech / EEE)',
      interest: 'Core Engineering & Public Works',
      industry: 'Public Infrastructure (PWD / TNEB / CPWD)'
    },
    {
      goal: 'Bank Probationary Officer (PO) & RBI Officer',
      edu: 'Undergraduate',
      course: 'B.Com / B.Tech / BBA',
      interest: 'Banking & Financial Markets',
      industry: 'Banking & Financial Services'
    },
    {
      goal: 'Startup Founder & MSME Entrepreneur',
      edu: 'Undergraduate',
      course: 'Any Stream / Engineering / Agriculture',
      interest: 'Entrepreneurship & Startups',
      industry: 'MSME & Innovation Enterprises'
    },
    {
      goal: 'Public Sector Scientist (ISRO / DRDO / BARC)',
      edu: 'Postgraduate',
      course: 'M.Tech / M.Sc / B.Tech Honors',
      interest: 'Academic Research & Space/Defense',
      industry: 'Strategic Research & Defense'
    }
  ];

  const handleGenerateRoadmap = () => {
    // Find matching opportunities in the database for each milestone
    const examOpps = opportunities.filter(
      o => o.type === 'Competitive Exam' || o.type === 'Entrance Exam'
    );
    const jobOpps = opportunities.filter(
      o => o.type === 'Government Job'
    );
    const scholarshipOpps = opportunities.filter(
      o => o.type === 'Scholarship'
    );
    const entrepreneurshipOpps = opportunities.filter(
      o => o.type === 'Entrepreneurship' || o.type === 'Self Employment'
    );

    let milestones: CareerMilestone[] = [];

    if (careerGoal.includes('Civil Servant') || interest.includes('Civil Services')) {
      milestones = [
        {
          id: 'm1',
          title: 'Foundational Knowledge & General Studies',
          stage: 'Skill Development',
          description:
            'Build mastery in Indian Polity, History, Economy, and Current Affairs via free government portals (Swayam / NCERT).',
          freeResources: ['Swayam MOOCs on Indian Constitution', 'UPSC Free Citizen Syllabus Repository'],
          matchingOpportunities: scholarshipOpps.slice(0, 1)
        },
        {
          id: 'm2',
          title: 'Public Administration & Civil Services Examinations',
          stage: 'Government Exam',
          description:
            'Target TNPSC Combined Civil Services (Group I & II) and UPSC Civil Services Preliminary examination.',
          matchingOpportunities: examOpps.filter(
            o => o.title.includes('Civil Services') || o.title.includes('TNPSC') || o.title.includes('UPSC')
          ).slice(0, 2)
        },
        {
          id: 'm3',
          title: 'Civil Services Main Examination & Interview',
          stage: 'Job Opportunity',
          description:
            'Written descriptive exam followed by State / Central public interview for officer cadre appointments.',
          matchingOpportunities: jobOpps.slice(0, 1)
        },
        {
          id: 'm4',
          title: 'Public Administration Leadership & Policy Fellowships',
          stage: 'Higher Education / Research',
          description:
            'Option to pursue National Governance fellowships or public administration postgraduate diplomas.',
          matchingOpportunities: scholarshipOpps.slice(1, 2)
        }
      ];
    } else if (careerGoal.includes('Startup') || interest.includes('Entrepreneurship')) {
      milestones = [
        {
          id: 'm1',
          title: 'Idea Validation, Prototyping & Business Plan',
          stage: 'Skill Development',
          description:
            'Draft Detailed Project Report (DPR), create MVP prototype, and validate customer demand.',
          freeResources: ['EDII-TN Entrepreneurship Training Modules', 'MSME Idea Hackathon guidelines'],
          matchingOpportunities: entrepreneurshipOpps.filter(o => o.title.includes('Kalaignar') || o.title.includes('PMFME')).slice(0, 1)
        },
        {
          id: 'm2',
          title: 'Incubation, Mentorship & State Subsidies',
          stage: 'Startup & Entrepreneurship',
          description:
            'Apply for District Industries Centre (DIC) capital subsidies, NEEDS, or Annal Ambedkar Business Champions Scheme (AABCS).',
          matchingOpportunities: entrepreneurshipOpps.slice(0, 2)
        },
        {
          id: 'm3',
          title: 'Institutional Credit & Seed Capital Disbursement',
          stage: 'Job Opportunity',
          description:
            'Secure collateral-free bank loans with government interest subvention (2% to 6%) and formalize micro-enterprise registration.',
          matchingOpportunities: entrepreneurshipOpps.filter(o => o.fundingType?.includes('Subsidy')).slice(0, 2)
        },
        {
          id: 'm4',
          title: 'Market Linkage, Government GeM Portal & Scaling',
          stage: 'Higher Education / Research',
          description:
            'Enrol on Government e-Marketplace (GeM) for public procurement and expand manufacturing/service capacity.',
          matchingOpportunities: entrepreneurshipOpps.slice(2, 4)
        }
      ];
    } else {
      // Tech / Engineering Default Roadmap
      milestones = [
        {
          id: 'm1',
          title: 'Core Technical Skill Development & Specialization',
          stage: 'Skill Development',
          description:
            'Master Data Structures, Machine Learning algorithms, Cloud deployment, and modern development frameworks.',
          freeResources: ['Naan Mudhalvan Tamil Nadu Tech Training', 'NPTEL / Swayam Advanced AI Certifications'],
          matchingOpportunities: scholarshipOpps.slice(0, 1)
        },
        {
          id: 'm2',
          title: 'Industry Internship & Apprentice Training',
          stage: 'Internship / Apprenticeship',
          description:
            'Gain hands-on industry exposure through National Apprenticeship Training Scheme (NATS) and public R&D centers.',
          matchingOpportunities: examOpps.filter(o => o.title.includes('SSC') || o.title.includes('Apprentice')).slice(0, 1)
        },
        {
          id: 'm3',
          title: 'National Competitive & Entrance Examinations',
          stage: 'Government Exam',
          description:
            'Appear for GATE (Graduate Aptitude Test in Engineering) or Public Sector Undertakings (PSU) technical tests.',
          matchingOpportunities: examOpps.slice(0, 2)
        },
        {
          id: 'm4',
          title: 'Government Tech Recruitment & Public Sector R&D',
          stage: 'Job Opportunity',
          description:
            'Recruitment into scientific organizations like ISRO, DRDO, NIC, CDAC, and State Electronics Corporations.',
          matchingOpportunities: jobOpps.slice(0, 2)
        },
        {
          id: 'm5',
          title: 'Higher Research Fellowship or Tech Venture Incubation',
          stage: 'Startup & Entrepreneurship',
          description:
            'Choose between Prime Minister Research Fellowship (PMRF) for PhD or launching a deeptech venture via Startup India Seed Fund.',
          matchingOpportunities: entrepreneurshipOpps.slice(0, 2)
        }
      ];
    }

    setGeneratedRoadmap({
      id: 'roadmap_' + Date.now(),
      qualification,
      careerGoal,
      industry: interest,
      summary: `${qualification} → Skill Development → Industry Internship → Target Examinations → Career Placement or Enterprise Creation.`,
      skillsToDevelop: [
        'Domain Fundamentals & Analytical Problem Solving',
        'Official Examination Pattern Familiarity',
        'Official Government Portal Document Preparation',
        'Professional Interview Communication'
      ],
      milestones
    });
  };

  useEffect(() => {
    if (opportunities.length > 0 && !generatedRoadmap) {
      handleGenerateRoadmap();
    }
  }, [opportunities]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Page Header */}
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-50 text-[#582C83] text-xs font-bold border border-purple-200">
          <Compass className="w-4 h-4" />
          <span>{language === 'ta' ? 'அறிவார்ந்த தொழில் பாதை வழிகாட்டி' : 'Interactive Career Path Generator'}</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          {language === 'ta' ? 'தங்கள் இலக்கை நோக்கிய தெளிவான அரசு மற்றும் வேலைவாய்ப்பு வரைபடம்' : 'Your Personalized Career & Opportunity Roadmap'}
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 max-w-3xl leading-relaxed">
          {language === 'ta'
            ? 'தங்களின் தற்போதைய கல்வித்தகுதி, விருப்பங்கள் மற்றும் இலக்குகளைத் தேர்ந்தெடுத்து, அதற்கான திறன்கள், தேர்வுகள், வேலைவாய்ப்புகள் மற்றும் உதவித்தொகைகளை ஒரே வரைபடத்தில் காண்க.'
            : 'Select your current qualification, skills, and target dream role. Generate a structured milestone roadmap connecting directly to real verified exams, scholarships, schemes, and startup opportunities in VetriVazhi.'}
        </p>
      </div>

      {/* Interactive Generator Configurator */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Filter className="w-4 h-4 text-[#582C83]" />
          <span>{language === 'ta' ? 'தொழில் பாதை அமைப்புகள்' : 'Configure Your Pathway'}</span>
        </h2>

        {/* Quick Goal Presets */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">
            {language === 'ta' ? 'விரைவு இலக்குகள் (கிளிக் செய்து தானாக அமைக்கவும்)' : 'Popular Career Goals (Click to Auto-Configure)'}
          </label>
          <div className="flex flex-wrap gap-2">
            {goalPresets.map((preset, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setCareerGoal(preset.goal);
                  setQualification(preset.edu);
                  setCourse(preset.course);
                  setInterest(preset.interest);
                }}
                className={`text-xs px-3 py-2 rounded-xl border transition-all text-left font-medium ${
                  careerGoal === preset.goal
                    ? 'bg-[#582C83] text-white border-[#582C83] shadow-xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-100'
                }`}
              >
                {preset.goal}
              </button>
            ))}
          </div>
        </div>

        {/* Inputs Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              {language === 'ta' ? 'தற்போதைய கல்வித்தகுதி' : 'Current Qualification'}
            </label>
            <select
              value={qualification}
              onChange={e => setQualification(e.target.value)}
              className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-[#582C83] font-medium text-slate-800"
            >
              <option value="School">10th / 12th School</option>
              <option value="Diploma">Polytechnic Diploma</option>
              <option value="Undergraduate">Undergraduate Degree (B.Tech / B.E / B.Sc / B.Com)</option>
              <option value="Postgraduate">Postgraduate (M.Tech / M.Sc / MBA / M.A)</option>
              <option value="PhD">Doctorate / PhD</option>
              <option value="Other">Other Certificate / Vocational</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              {language === 'ta' ? 'படிப்பு / துறை' : 'Course / Discipline'}
            </label>
            <input
              type="text"
              value={course}
              onChange={e => setCourse(e.target.value)}
              placeholder="e.g. B.Tech AI & Data Science"
              className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-[#582C83] text-slate-800"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              {language === 'ta' ? 'ஆர்வமுள்ள துறை' : 'Primary Interest / Field'}
            </label>
            <select
              value={interest}
              onChange={e => setInterest(e.target.value)}
              className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-[#582C83] font-medium text-slate-800"
            >
              <option value="Software & Artificial Intelligence">Software & Artificial Intelligence</option>
              <option value="Civil Services & Public Administration">Civil Services & Public Administration</option>
              <option value="Core Engineering & Public Works">Core Engineering & Public Works</option>
              <option value="Banking & Financial Markets">Banking & Financial Markets</option>
              <option value="Entrepreneurship & Startups">Entrepreneurship & Startups</option>
              <option value="Academic Research & Space/Defense">Academic Research & Space/Defense</option>
              <option value="Healthcare & Allied Sciences">Healthcare & Allied Sciences</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              {language === 'ta' ? 'இலக்கு பணி / எதிர்கால நோக்கம்' : 'Target Career Goal'}
            </label>
            <input
              type="text"
              value={careerGoal}
              onChange={e => setCareerGoal(e.target.value)}
              placeholder="e.g. Software & AI Specialist"
              className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-[#582C83] text-slate-800"
            />
          </div>
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => setIsGapAnalyzerOpen(true)}
            className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-all shadow-xs flex items-center gap-2"
          >
            <Target className="w-4 h-4 text-purple-300" />
            <span>{language === 'ta' ? 'இடைவெளி பகுப்பாய்வு' : 'Opportunity Gap Analyzer'}</span>
          </button>
          <button
            type="button"
            onClick={handleGenerateRoadmap}
            className="px-6 py-2.5 bg-[#582C83] hover:bg-[#462368] text-white text-xs font-bold rounded-xl transition-all shadow-xs flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-emerald-300" />
            <span>{language === 'ta' ? 'புதிய தொழில் பாதையை உருவாக்கு' : 'Generate Visual Roadmap'}</span>
          </button>
        </div>
      </div>

      {/* Visual Roadmap Render */}
      {generatedRoadmap && (
        <div className="space-y-8">
          {/* Roadmap Header Summary */}
          <div className="p-6 bg-slate-900 text-white rounded-2xl shadow-md space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-emerald-400 text-xs font-mono font-bold uppercase tracking-wider block">
                  {generatedRoadmap.industry}
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-white">
                  {generatedRoadmap.careerGoal} Pathway
                </h2>
              </div>
              <div className="inline-flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-xl border border-white/15 text-xs text-slate-200">
                <GraduationCap className="w-4 h-4 text-emerald-300" />
                <span>Base: {generatedRoadmap.qualification}</span>
              </div>
            </div>

            <p className="text-xs text-slate-300 font-mono bg-white/5 p-3 rounded-xl border border-white/10">
              {generatedRoadmap.summary}
            </p>
          </div>

          {/* Timeline Milestones */}
          <div className="space-y-6">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Award className="w-5 h-5 text-[#582C83]" />
              <span>{language === 'ta' ? 'படிநிலை வழிகாட்டி மைல்கற்கள்' : 'Step-by-Step Milestone Progression'}</span>
            </h3>

            <div className="relative border-l-2 border-purple-200 ml-4 sm:ml-6 space-y-8 pl-6 sm:pl-8">
              {generatedRoadmap.milestones.map((m, idx) => (
                <div key={m.id} className="relative group">
                  {/* Step Marker Badge */}
                  <div className="absolute -left-[35px] sm:-left-[43px] top-0 w-8 h-8 rounded-full bg-[#582C83] text-white flex items-center justify-center font-bold text-xs shadow-md border-4 border-white">
                    {idx + 1}
                  </div>

                  {/* Milestone Card */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:border-slate-300 transition-all space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="space-y-1">
                        <span className="text-[11px] font-bold text-[#582C83] uppercase tracking-wider bg-purple-50 px-2.5 py-0.5 rounded-md border border-purple-200/60 inline-block">
                          {m.stage}
                        </span>
                        <h4 className="text-base sm:text-lg font-bold text-slate-900">
                          {m.title}
                        </h4>
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {m.description}
                    </p>

                    {/* Free Official Training Portals */}
                    {m.freeResources && m.freeResources.length > 0 && (
                      <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-100 space-y-1.5">
                        <p className="text-[11px] font-bold text-emerald-900 uppercase tracking-wide">
                          {language === 'ta' ? 'இலவச அரசு திறன் வளர்ச்சி தளங்கள்:' : 'Free Government Learning Resources:'}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {m.freeResources.map((res, rIdx) => (
                            <span
                              key={rIdx}
                              className="text-xs bg-white text-emerald-950 px-2.5 py-1 rounded-lg border border-emerald-200 font-medium"
                            >
                              {res}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Connected Opportunities in VetriVazhi */}
                    {m.matchingOpportunities && m.matchingOpportunities.length > 0 && (
                      <div className="pt-2 space-y-2">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-[#582C83]" />
                            <span>{language === 'ta' ? 'தொடர்புடைய நேரடி அரசு வாய்ப்புகள்' : 'Direct Matching VetriVazhi Opportunities'}</span>
                          </p>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {m.matchingOpportunities.map(opp => (
                            <OpportunityCard key={opp._id} opportunity={opp} />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Opportunity Gap Analyzer Modal */}
      <OpportunityGapAnalyzerModal
        isOpen={isGapAnalyzerOpen}
        onClose={() => setIsGapAnalyzerOpen(false)}
        careerGoal={careerGoal}
      />
    </div>
  );
};
