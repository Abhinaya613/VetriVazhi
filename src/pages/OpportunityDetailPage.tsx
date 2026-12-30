import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  ExternalLink, 
  Bookmark, 
  CheckCircle2, 
  ArrowLeft, 
  FileText, 
  ShieldCheck, 
  BookmarkPlus, 
  Flag, 
  Sparkles, 
  Plus, 
  Globe, 
  AlertTriangle,
  Calendar,
  Clock,
  CheckSquare,
  Square,
  Target,
  Landmark,
  Share2,
  XCircle
} from 'lucide-react';
import { api } from '../services/api';
import { Opportunity } from '../types/index';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { EligibilityModal } from '../components/EligibilityModal';
import { ReportListingModal } from '../components/ReportListingModal';
import { OpportunityGapAnalyzerModal } from '../components/OpportunityGapAnalyzerModal';
import { isNeedsVerificationPortal, resolveSafeOpportunityUrls } from '../utils/safeLinks';

export const OpportunityDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const [opportunity, setOpportunity] = useState<Opportunity | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shareNotice, setShareNotice] = useState<string | null>(null);

  // Modals & Tracker state
  const [isEligibilityOpen, setIsEligibilityOpen] = useState(false);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [isGapAnalyzerOpen, setIsGapAnalyzerOpen] = useState(false);
  const [isTracked, setIsTracked] = useState(false);
  const [trackingMsg, setTrackingMsg] = useState<string | null>(null);
  const [trackingError, setTrackingError] = useState<string | null>(null);

  // Interactive Document Checklist state
  const [readyDocs, setReadyDocs] = useState<Record<string, boolean>>({});
  const [customDocInput, setCustomDocInput] = useState('');

  useEffect(() => {
    const fetchOpportunity = async () => {
      if (!id) return;
      try {
        setLoading(true);
        const res = await api.opportunities.getById(id);
        if (res.success && res.opportunity) {
          setOpportunity(res.opportunity);
          setIsSaved(Boolean(res.opportunity.isSaved));
          setIsTracked(Boolean(res.opportunity.isTracked));

          // Restore checklist state from localStorage
          if (typeof localStorage !== 'undefined') {
            try {
              const savedDocs = localStorage.getItem(`vetrivazhi_docs_${res.opportunity._id}`);
              if (savedDocs) {
                setReadyDocs(JSON.parse(savedDocs));
              }
            } catch (e) {
              console.warn('Failed to load stored document checklist:', e);
            }
          }
        } else {
          setError('Opportunity not found.');
        }
      } catch (err: any) {
        setError(err.message || 'Error loading opportunity.');
      } finally {
        setLoading(false);
      }
    };
    fetchOpportunity();
  }, [id]);

  const toggleDocReady = (docName: string) => {
    if (!opportunity) return;
    setReadyDocs(prev => {
      const next = { ...prev, [docName]: !prev[docName] };
      if (typeof localStorage !== 'undefined') {
        try {
          localStorage.setItem(`vetrivazhi_docs_${opportunity._id}`, JSON.stringify(next));
        } catch (e) {}
      }
      return next;
    });
  };

  const handleAddCustomDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customDocInput.trim() || !opportunity) return;
    const docName = customDocInput.trim();
    toggleDocReady(docName);
    setCustomDocInput('');
  };

  const handleTrackApplication = async () => {
    if (!opportunity) return;
    if (!user) {
      window.location.href = '/login';
      return;
    }
    try {
      const res = await api.applications.create({
        opportunityId: opportunity._id,
        status: 'Planning to Apply',
        notes: `Targeting application for ${opportunity.title}. Deadline: ${opportunity.applicationDeadline || 'Not specified'}.`
      });
      if (res.success) {
        setIsTracked(true);
        setTrackingMsg(language === 'ta' ? 'விண்ணப்ப டிராக்கரில் சேர்க்கப்பட்டது' : 'Added to Application Tracker (Planning to Apply)');
        setTimeout(() => setTrackingMsg(null), 3500);
      }
    } catch (err: any) {
      setTrackingError(err.message || 'Could not add to Application Tracker');
      setTimeout(() => setTrackingError(null), 4000);
    }
  };

  const handleSaveToggle = async () => {
    if (!opportunity) return;
    if (!user) {
      window.location.href = '/login';
      return;
    }
    try {
      setSaving(true);
      if (isSaved) {
        const res = await api.saved.remove(opportunity._id);
        if (res && res.success) {
          setIsSaved(false);
        }
      } else {
        const res = await api.saved.save(opportunity._id);
        if (res && res.success) {
          setIsSaved(true);
        }
      }
    } catch (err) {
      console.error('Failed to toggle save:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: opportunity?.title,
        text: `Check out this opportunity: ${opportunity?.title}`,
        url: window.location.href
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      setShareNotice(language === 'ta' ? 'இணைப்பு நகலெடுக்கப்பட்டது!' : 'Link copied to clipboard!');
      setTimeout(() => setShareNotice(null), 3000);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="h-6 bg-slate-200 rounded w-48 animate-pulse"></div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 bg-white rounded-2xl p-8 border border-slate-200 animate-pulse space-y-6">
            <div className="h-8 bg-slate-200 rounded w-3/4"></div>
            <div className="h-4 bg-slate-100 rounded w-1/2"></div>
            <div className="h-24 bg-slate-100 rounded-xl"></div>
            <div className="h-40 bg-slate-100 rounded-xl"></div>
          </div>
          <div className="bg-white rounded-2xl p-6 border border-slate-200 animate-pulse space-y-4 h-96">
            <div className="h-6 bg-slate-200 rounded w-1/2"></div>
            <div className="h-12 bg-slate-200 rounded-xl"></div>
            <div className="h-10 bg-slate-100 rounded-xl"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !opportunity) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto text-slate-500">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">
          {language === 'ta' ? 'வாய்ப்பு கிடைக்கவில்லை' : 'Opportunity Not Found'}
        </h2>
        <p className="text-xs text-slate-500">
          {language === 'ta' ? 'இந்த பதிவு காலாவதியாகி இருக்கலாம் அல்லது நீக்கப்பட்டிருக்கலாம்.' : 'The requested record may have expired or was removed.'}
        </p>
        <Link
          to="/opportunities"
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-slate-900 rounded-xl hover:bg-slate-800 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{language === 'ta' ? 'வாய்ப்புகள் பக்கத்திற்குத் திரும்பு' : 'Back to Opportunities'}</span>
        </Link>
      </div>
    );
  }

  const hasRealDeadline = Boolean(
    opportunity.applicationDeadline &&
    opportunity.applicationDeadline.trim() !== '' &&
    !isNaN(new Date(opportunity.applicationDeadline).getTime())
  );
  let diffDays = 0;
  let isUrgent = false;
  let isPast = false;

  if (hasRealDeadline) {
    const deadlineDate = new Date(opportunity.applicationDeadline!);
    const now = new Date();
    diffDays = Math.ceil((deadlineDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    isUrgent = diffDays <= 3 && diffDays >= 0;
    isPast = diffDays < 0;
  }

  const safeUrls = resolveSafeOpportunityUrls(opportunity);
  const exactDetailsUrl = safeUrls.detailsUrl;
  const directApplyUrl = safeUrls.applyUrl;
  const isApplyAvailable = safeUrls.isApplyAvailable;
  const fallbackPortalUrl = safeUrls.fallbackPortalUrl;

  const docList = opportunity.requiredDocuments || [
    'Aadhaar / National Identity Proof',
    'Educational Qualification Certificates',
    'Recent Passport Size Photograph',
    'Domicile / Residency Certificate'
  ];

  const totalRequiredDocs = docList.length;
  const checkedDocsCount = docList.filter(d => readyDocs[d]).length;
  const docReadinessPercent = totalRequiredDocs > 0 ? Math.round((checkedDocsCount / totalRequiredDocs) * 100) : 100;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Breadcrumb & Share Actions */}
      <div className="flex items-center justify-between">
        <Link
          to="/opportunities"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{language === 'ta' ? 'அனைத்து வாய்ப்புகள்' : 'Back to Opportunities'}</span>
        </Link>

        <div className="flex items-center gap-2">
          {shareNotice && (
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
              {shareNotice}
            </span>
          )}
          <button
            onClick={handleShare}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors"
          >
            <Share2 className="w-3.5 h-3.5 text-slate-500" />
            <span>{language === 'ta' ? 'பகிர்' : 'Share'}</span>
          </button>
        </div>
      </div>

      {trackingMsg && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-950 text-xs font-semibold rounded-xl flex items-center gap-2 animate-in fade-in duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{trackingMsg}</span>
        </div>
      )}

      {trackingError && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-900 text-xs font-semibold rounded-xl flex items-center gap-2">
          <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{trackingError}</span>
        </div>
      )}

      {/* Main Layout: 2-Column Desktop Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left Column: Comprehensive Details (2 spans) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Hero Details Card */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs">
            {/* Header Metadata */}
            <div className="space-y-3">
              <div className="flex items-center flex-wrap gap-2 text-xs text-slate-500 font-medium">
                <span className="text-[#582C83] font-bold text-sm tracking-tight">{opportunity.type}</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                {opportunity.destinationCountry ? (
                  <span className="inline-flex items-center gap-1 text-sky-800 font-semibold">
                    <Globe className="w-3.5 h-3.5 text-sky-600" />
                    <span>{opportunity.destinationCountry}</span>
                  </span>
                ) : (
                  <span className="text-slate-700 font-medium">{opportunity.state || 'All India'}</span>
                )}
                {opportunity.district && opportunity.district !== 'All Districts' && (
                  <>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="text-slate-600">{opportunity.district}</span>
                  </>
                )}
                {opportunity.fundingType && (
                  <>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="text-emerald-800 font-semibold">{opportunity.fundingType}</span>
                  </>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 leading-snug">
                {opportunity.title}
              </h1>

              {/* Verified Source Credentials */}
              <div className="flex items-center gap-3 flex-wrap text-xs text-slate-500 pt-1">
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>{opportunity.verificationStatus || 'Verified Official Source'}</span>
                </span>
                <span>
                  {language === 'ta' ? 'அதிகாரப்பூர்வ துறை: ' : 'Official Authority: '}
                  <strong className="text-slate-800">{opportunity.officialSourceName}</strong>
                </span>
                {opportunity.lastVerified && (
                  <span className="text-slate-400 font-mono text-[11px]">
                    Verified: {opportunity.lastVerified}
                  </span>
                )}
              </div>
            </div>

            {/* Funding / Award Highlight Banner */}
            {opportunity.fundingAmount && (
              <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-indigo-50 border border-emerald-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 block mb-0.5">
                    {language === 'ta' ? 'அதிகாரப்பூர்வ நிதி உதவி / மானிய சலுகை' : 'Official Financial Assistance & Benefits'}
                  </span>
                  <span className="text-xl sm:text-2xl font-black text-emerald-950 font-mono">
                    {opportunity.fundingAmount}
                  </span>
                </div>
                {opportunity.fundingCategory && (
                  <span className="px-3 py-1 rounded-lg bg-white text-emerald-900 font-semibold text-xs border border-emerald-200 self-start sm:self-auto shadow-2xs">
                    {opportunity.fundingCategory}
                  </span>
                )}
              </div>
            )}

            {/* TN Welfare Scheme Specific Highlights */}
            {(opportunity.isTNWelfareScheme || opportunity.schemeId) && (
              <div className="p-4 bg-purple-50/50 border border-purple-200/80 rounded-2xl space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {opportunity.schemeId && (
                      <span className="px-2 py-0.5 rounded-md font-mono font-bold bg-white border border-purple-200 text-[#582C83]">
                        {opportunity.schemeId}
                      </span>
                    )}
                    {opportunity.governmentType && (
                      <span className="px-2 py-0.5 rounded-md font-semibold bg-white border border-slate-200 text-slate-700">
                        {opportunity.governmentType}
                      </span>
                    )}
                    {opportunity.schemeApplicationStatus && (
                      <span className="px-2 py-0.5 rounded-md font-semibold bg-emerald-50 border border-emerald-200 text-emerald-800">
                        Status: {opportunity.schemeApplicationStatus}
                      </span>
                    )}
                  </div>
                  {opportunity.applicationMethod && (
                    <span className="text-[11px] font-semibold text-purple-900">
                      Apply via: {opportunity.applicationMethod}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {opportunity.implementingDepartment && (
                    <div>
                      <span className="text-[11px] text-slate-500 block">Implementing Department</span>
                      <span className="font-semibold text-slate-900">{opportunity.implementingDepartment}</span>
                    </div>
                  )}
                  {(opportunity.benefitAmount || opportunity.benefits) && (
                    <div>
                      <span className="text-[11px] text-slate-500 block">
                        Benefit ({opportunity.benefitType || 'Official Assistance'})
                      </span>
                      <span className="font-semibold text-emerald-800">
                        {opportunity.benefitAmount || opportunity.benefits}
                      </span>
                    </div>
                  )}
                </div>

                {opportunity.beneficiaryCategories && opportunity.beneficiaryCategories.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {opportunity.beneficiaryCategories.map(cat => (
                      <span
                        key={cat}
                        className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-white text-[#582C83] border border-purple-200"
                      >
                        {cat}
                      </span>
                    ))}
                  </div>
                )}

                {(/non-cash|service/i.test(opportunity.benefitType || '') || opportunity.schemeId === 'TN-GC-03') && (
                  <div className="p-2.5 bg-teal-50 border border-teal-200 rounded-xl text-[11px] text-teal-900">
                    <strong>Non-Cash Rescue &amp; Care Service:</strong> Provides safe surrender, neonatal care, and rehabilitation without direct cash grants.
                  </div>
                )}

                {opportunity.verificationNotes && (
                  <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-900 leading-relaxed">
                    <strong>Official Verification Note:</strong> {opportunity.verificationNotes}
                  </div>
                )}
              </div>
            )}

            {/* Description & Core Purpose */}
            <div className="space-y-3">
              <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                {language === 'ta' ? 'திட்ட விவரம் மற்றும் நோக்கம்' : 'Overview & Description'}
              </h2>
              <p className="text-sm text-slate-700 leading-relaxed">
                {opportunity.description}
              </p>
              {opportunity.purpose && (
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 text-xs text-slate-700 space-y-1">
                  <strong className="text-slate-900 block font-semibold">
                    {language === 'ta' ? 'நோக்கம்:' : 'Core Purpose:'}
                  </strong>
                  <p className="leading-relaxed">{opportunity.purpose}</p>
                </div>
              )}
            </div>

            {/* Strict Eligibility Rules Breakdown */}
            <div className="space-y-4 pt-2">
              <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                {language === 'ta' ? 'முழுமையான தகுதி நிபந்தனைகள்' : 'Detailed Eligibility Criteria'}
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {opportunity.education && opportunity.education.length > 0 && (
                  <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1">
                    <span className="text-slate-500 font-medium">{language === 'ta' ? 'கல்வித் தகுதி' : 'Required Qualification'}</span>
                    <p className="font-semibold text-slate-900">{opportunity.education.join(', ')}</p>
                  </div>
                )}
                {opportunity.fieldOfStudy && opportunity.fieldOfStudy.length > 0 && (
                  <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1">
                    <span className="text-slate-500 font-medium">{language === 'ta' ? 'படிப்பின் துறை' : 'Field of Study'}</span>
                    <p className="font-semibold text-slate-900">{opportunity.fieldOfStudy.join(', ')}</p>
                  </div>
                )}
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1">
                  <span className="text-slate-500 font-medium">{language === 'ta' ? 'வயது வரம்பு' : 'Age Limit'}</span>
                  <p className="font-semibold text-slate-900">
                    {opportunity.ageMin || opportunity.ageMax
                      ? `${opportunity.ageMin ? `Min ${opportunity.ageMin}` : ''} ${opportunity.ageMax ? `Max ${opportunity.ageMax} yrs` : ''}`
                      : opportunity.ageLimit || 'As per official department rules'}
                  </p>
                </div>
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1">
                  <span className="text-slate-500 font-medium">{language === 'ta' ? 'வருமான வரம்பு' : 'Income Criteria'}</span>
                  <p className="font-semibold text-slate-900">{opportunity.incomeCriteria || 'No explicit family income cap'}</p>
                </div>
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1">
                  <span className="text-slate-500 font-medium">{language === 'ta' ? 'சமூகப் பிரிவு' : 'Social Category'}</span>
                  <p className="font-semibold text-slate-900">{opportunity.category ? opportunity.category.join(', ') : 'All categories eligible'}</p>
                </div>
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1">
                  <span className="text-slate-500 font-medium">{language === 'ta' ? 'இருப்பிடம்' : 'Location / Domicile'}</span>
                  <p className="font-semibold text-slate-900">{opportunity.state || 'All India'}</p>
                </div>
              </div>

              {/* Full Eligibility Note */}
              <div className="p-4 bg-purple-50/50 rounded-xl border border-purple-100 text-xs text-slate-700 space-y-1">
                <span className="font-semibold text-[#582C83] block">
                  {language === 'ta' ? 'அதிகாரப்பூர்வ தகுதி சுருக்கம்:' : 'Mandatory Eligibility Statement:'}
                </span>
                <p className="leading-relaxed text-slate-800 font-medium">{opportunity.eligibility}</p>
              </div>
            </div>

            {/* MSME & Entrepreneurship Specific Guidelines (if applicable) */}
            {(opportunity.implementingAgency || opportunity.interestSubvention || opportunity.promoterContribution || opportunity.collateralRequirement || opportunity.specialFeatures) && (
              <div className="space-y-3 pt-3 border-t border-slate-100">
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  {language === 'ta' ? 'அரசு துறை நிதி வழிகாட்டுதல்கள்' : 'MSME & Financial Parameters'}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {opportunity.implementingAgency && (
                    <div className="p-3 bg-white rounded-xl border border-slate-200">
                      <span className="text-slate-500">Implementing Agency:</span>
                      <p className="font-semibold text-slate-900">{opportunity.implementingAgency}</p>
                    </div>
                  )}
                  {opportunity.interestSubvention && (
                    <div className="p-3 bg-white rounded-xl border border-slate-200">
                      <span className="text-slate-500">Interest Subvention:</span>
                      <p className="font-semibold text-emerald-700">{opportunity.interestSubvention}</p>
                    </div>
                  )}
                  {opportunity.promoterContribution && (
                    <div className="p-3 bg-white rounded-xl border border-slate-200">
                      <span className="text-slate-500">Promoter Contribution:</span>
                      <p className="font-semibold text-slate-900">{opportunity.promoterContribution}</p>
                    </div>
                  )}
                  {opportunity.collateralRequirement && (
                    <div className="p-3 bg-white rounded-xl border border-slate-200">
                      <span className="text-slate-500">Collateral Requirement:</span>
                      <p className="font-semibold text-slate-900">{opportunity.collateralRequirement}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Interactive Document Checklist */}
            <div className="space-y-4 pt-3 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    {language === 'ta' ? 'தேவையான ஆவணங்கள் சரிபார்ப்பு பட்டியல்' : 'Required Documents Checklist'}
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    {language === 'ta' ? 'விண்ணப்பிக்கும் முன் உங்கள் ஆவணங்களை சரிபார்க்கவும்' : 'Check off documents as you prepare your application'}
                  </p>
                </div>
                <span className="text-xs font-mono font-bold text-[#582C83]">
                  {docReadinessPercent}% {language === 'ta' ? 'தயார்' : 'Ready'}
                </span>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-[#582C83] h-2 rounded-full transition-all duration-300"
                  style={{ width: `${docReadinessPercent}%` }}
                ></div>
              </div>

              <div className="space-y-2">
                {docList.map((doc, idx) => {
                  const isChecked = Boolean(readyDocs[doc]);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => toggleDocReady(doc)}
                      className={`w-full flex items-center justify-between p-3 rounded-xl border text-xs text-left transition-colors cursor-pointer ${
                        isChecked
                          ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950 font-medium'
                          : 'bg-slate-50 hover:bg-slate-100 border-slate-200/80 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        {isChecked ? (
                          <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                        <span>{doc}</span>
                      </div>
                      <span className="text-[10px] text-slate-400">
                        {isChecked ? (language === 'ta' ? 'தயார்' : 'Ready') : (language === 'ta' ? 'நிலுவை' : 'Pending')}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Add Custom Document Form */}
              <form onSubmit={handleAddCustomDoc} className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={customDocInput}
                  onChange={(e) => setCustomDocInput(e.target.value)}
                  placeholder={language === 'ta' ? 'கூடுதல் ஆவணத்தைச் சேர்க்கவும்...' : 'Add another required certificate or document...'}
                  className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-purple-500"
                />
                <button
                  type="submit"
                  disabled={!customDocInput.trim()}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-40 rounded-xl transition-colors"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Right Column: Sticky Action & Status Sidebar (1 span) */}
        <div className="space-y-6 lg:sticky lg:top-24">
          {/* Main Action Box */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 space-y-5 shadow-xs">
            {/* Deadline Window Card */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">
                  {language === 'ta' ? 'கடைசி தேதி' : 'Application Deadline'}
                </span>
                <Calendar className="w-4 h-4 text-slate-400" />
              </div>
              <p className="text-base font-bold text-slate-900 font-mono">
                {hasRealDeadline ? opportunity.applicationDeadline : (language === 'ta' ? 'தொடர் திட்டம்' : 'Continuous Scheme')}
              </p>
              <p className={`font-semibold text-xs ${isUrgent ? 'text-rose-700 font-bold' : hasRealDeadline ? 'text-slate-600' : 'text-emerald-700'}`}>
                {hasRealDeadline
                  ? isPast
                    ? t('txt_deadlinePassed')
                    : isUrgent
                    ? `Closing in ${diffDays} days! Urgent.`
                    : `${diffDays} days remaining to apply`
                  : (language === 'ta' ? 'ஆண்டு முழுவதும் விண்ணப்பிக்கலாம்' : 'No fixed cutoff date')}
              </p>
            </div>

            {/* User Eligibility Status Summary */}
            {user && opportunity.strictEligibilityStatus && (
              <div
                className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                  opportunity.strictEligibilityStatus === 'Not Eligible'
                    ? 'bg-rose-50 border-rose-200 text-rose-900'
                    : opportunity.strictEligibilityStatus === 'Eligible'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                <div className="flex items-center justify-between gap-2 font-bold">
                  <span className="inline-flex items-center gap-1.5">
                    {opportunity.strictEligibilityStatus === 'Not Eligible' ? (
                      <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    ) : opportunity.strictEligibilityStatus === 'Eligible' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    )}
                    <span>{opportunity.strictEligibilityStatus}</span>
                  </span>
                  {typeof opportunity.matchScore === 'number' && (
                    <span className="font-mono text-xs">
                      {opportunity.strictEligibilityStatus === 'Not Eligible'
                        ? Math.min(opportunity.matchScore, 45)
                        : opportunity.strictEligibilityStatus === 'Eligible'
                        ? Math.min(opportunity.matchScore, 99)
                        : Math.min(opportunity.matchScore, 85)}
                      % Match
                    </span>
                  )}
                </div>
                {opportunity.eligibilityReason && (
                  <p className="text-[11px] leading-relaxed opacity-95">
                    {opportunity.eligibilityReason}
                  </p>
                )}
              </div>
            )}

            {/* Primary Action Button: Apply Online */}
            <div className="space-y-2.5">
              {user && opportunity.strictEligibilityStatus === 'Not Eligible' ? (
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  title={opportunity.eligibilityReason || 'Mandatory eligibility criteria not met'}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 text-sm font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl cursor-not-allowed opacity-90"
                >
                  <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>{language === 'ta' ? 'விண்ணப்பிக்க தகுதியற்றவர்' : 'Not Eligible to Apply'}</span>
                </button>
              ) : isApplyAvailable && directApplyUrl ? (
                <a
                  href={directApplyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 text-sm font-bold text-white bg-[#582C83] hover:bg-purple-900 rounded-xl transition-colors shadow-xs"
                >
                  <span>{t('btn_applyOnline')}</span>
                  <ExternalLink className="w-4 h-4 text-purple-200" />
                </a>
              ) : (
                <a
                  href={fallbackPortalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 text-sm font-bold text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-xl transition-colors"
                >
                  <span>{language === 'ta' ? 'அதிகாரப்பூர்வ தளத்திற்குச் செல்க' : 'Visit Official Government Portal'}</span>
                  <ExternalLink className="w-4 h-4 text-slate-500" />
                </a>
              )}

              {/* Exact Notification PDF / Guidelines Link */}
              <a
                href={exactDetailsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition-colors"
              >
                <FileText className="w-4 h-4 text-slate-500" />
                <span>{language === 'ta' ? 'அதிகாரப்பூர்வ அறிவிப்பு PDF / சுற்றறிக்கை' : 'Official Notification PDF'}</span>
                <ExternalLink className="w-3 h-3 text-slate-400" />
              </a>

              {(isNeedsVerificationPortal(directApplyUrl || fallbackPortalUrl) ||
                opportunity.linkVerificationStatus === 'Needs Verification') && (
                <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 leading-relaxed">
                  Official Tamil Nadu / Central government portal (marked Needs Verification during automated container checks; test directly in your browser).
                </p>
              )}
            </div>

            {/* Smart Tools: Check Eligibility & Track Application */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => setIsEligibilityOpen(true)}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-emerald-900 bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-300 rounded-xl transition-colors"
              >
                <Sparkles className="w-4 h-4 text-emerald-600" />
                <span>{language === 'ta' ? 'என் தகுதியைச் சரிபார்' : 'Check My Eligibility'}</span>
              </button>

              <button
                onClick={() => setIsGapAnalyzerOpen(true)}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
              >
                <Target className="w-4 h-4 text-purple-700" />
                <span>{language === 'ta' ? 'இடைவெளி பகுப்பாய்வு' : 'Gap Analyzer'}</span>
              </button>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  onClick={handleTrackApplication}
                  disabled={isTracked}
                  className={`flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border transition-colors ${
                    isTracked
                      ? 'bg-purple-50 text-purple-900 border-purple-200'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <BookmarkPlus className="w-3.5 h-3.5 text-[#582C83]" />
                  <span className="truncate">{isTracked ? (language === 'ta' ? 'டிராக்கரில் உள்ளது' : 'Tracked') : (language === 'ta' ? 'டிராக் செய்' : 'Track')}</span>
                </button>

                <button
                  onClick={handleSaveToggle}
                  disabled={saving}
                  className={`flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border transition-colors ${
                    isSaved
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-emerald-700' : ''}`} />
                  <span className="truncate">{isSaved ? t('btn_saved') : t('btn_save')}</span>
                </button>
              </div>
            </div>

            {/* Official Source Provenance Footer */}
            <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-500 space-y-1.5">
              <div className="flex items-center justify-between">
                <span>{language === 'ta' ? 'அதிகாரப்பூர்வ முகவரி:' : 'Authority Portal:'}</span>
                <span className="font-mono truncate max-w-[140px] text-slate-700">
                  {opportunity.officialSourceUrl}
                </span>
              </div>
              <div className="flex items-center justify-between pt-1">
                <button
                  onClick={() => setIsReportOpen(true)}
                  className="text-rose-600 hover:underline flex items-center gap-1 font-medium"
                >
                  <Flag className="w-3 h-3" />
                  <span>{language === 'ta' ? 'பிழையைப் புகாரளி' : 'Report inaccurate info'}</span>
                </button>
                <span className="text-slate-400">100% Official Source</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <EligibilityModal
        opportunity={opportunity}
        isOpen={isEligibilityOpen}
        onClose={() => setIsEligibilityOpen(false)}
        onTrackAdded={() => setIsTracked(true)}
      />

      <ReportListingModal
        opportunity={opportunity}
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
      />

      <OpportunityGapAnalyzerModal
        targetOpportunity={opportunity}
        isOpen={isGapAnalyzerOpen}
        onClose={() => setIsGapAnalyzerOpen(false)}
      />
    </div>
  );
};

export default OpportunityDetailPage;
