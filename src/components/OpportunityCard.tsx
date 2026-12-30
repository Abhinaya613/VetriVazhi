import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  ExternalLink,
  Calendar,
  CheckCircle2,
  FileText,
  ShieldCheck,
  BookmarkPlus,
  BookmarkCheck,
  Flag,
  HelpCircle,
  Clock,
  Sparkles,
  ArrowRight,
  Globe,
  XCircle
} from 'lucide-react';
import { Opportunity } from '../types/index';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { EligibilityModal } from './EligibilityModal';
import { ReportListingModal } from './ReportListingModal';
import { resolveSafeOpportunityUrls } from '../utils/safeLinks';

interface OpportunityCardProps {
  opportunity: Opportunity;
  onSaveToggle?: (id: string, isSaved: boolean) => void;
  onTrackToggle?: (id: string) => void;
}

export const OpportunityCard: React.FC<OpportunityCardProps> = ({
  opportunity,
  onSaveToggle,
  onTrackToggle
}) => {
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const [isSaved, setIsSaved] = useState<boolean>(Boolean(opportunity.isSaved));
  const [isTracked, setIsTracked] = useState<boolean>(Boolean(opportunity.isTracked));
  const [saving, setSaving] = useState<boolean>(false);
  const [tracking, setTracking] = useState<boolean>(false);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);
  const [isEligibilityOpen, setIsEligibilityOpen] = useState<boolean>(false);
  const [isReportOpen, setIsReportOpen] = useState<boolean>(false);

  React.useEffect(() => {
    setIsSaved(Boolean(opportunity.isSaved));
  }, [opportunity.isSaved]);

  React.useEffect(() => {
    setIsTracked(Boolean(opportunity.isTracked));
  }, [opportunity.isTracked]);

  const handleSaveClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      window.location.href = '/login';
      return;
    }
    if (saving) return;
    try {
      setSaving(true);
      if (isSaved) {
        const res = await api.saved.remove(opportunity._id);
        if (res && res.success) {
          setIsSaved(false);
          onSaveToggle?.(opportunity._id, false);
          setFeedbackNotice(language === 'ta' ? 'சேமிப்பிலிருந்து நீக்கப்பட்டது' : 'Removed from saved');
          setTimeout(() => setFeedbackNotice(null), 2500);
        } else {
          setFeedbackNotice(res?.message || 'Could not remove saved opportunity');
          setTimeout(() => setFeedbackNotice(null), 3000);
        }
      } else {
        const res = await api.saved.save(opportunity._id);
        if (res && res.success) {
          setIsSaved(true);
          onSaveToggle?.(opportunity._id, true);
          setFeedbackNotice(language === 'ta' ? 'வெற்றிகரமாக சேமிக்கப்பட்டது' : 'Saved to your collection');
          setTimeout(() => setFeedbackNotice(null), 2500);
        } else {
          setFeedbackNotice(res?.message || 'Could not save opportunity');
          setTimeout(() => setFeedbackNotice(null), 3000);
        }
      }
    } catch (err: any) {
      console.error('Failed to toggle save:', err);
      setFeedbackNotice(err?.message || 'Error updating saved status');
      setTimeout(() => setFeedbackNotice(null), 3000);
    } finally {
      setSaving(false);
    }
  };

  const handleQuickTrack = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      window.location.href = '/login';
      return;
    }
    if (isTracked || tracking) return;
    try {
      setTracking(true);
      const res = await api.applications.track({
        opportunityId: opportunity._id,
        status: 'Planning to Apply',
        stageName: 'Added from opportunity card',
        notes: `Tracked on ${new Date().toLocaleDateString()}`
      });
      if (res && res.success) {
        setIsTracked(true);
        onTrackToggle?.(opportunity._id);
        setFeedbackNotice(language === 'ta' ? 'விண்ணப்ப டிராக்கரில் சேர்க்கப்பட்டது' : 'Tracked in Application Tracker');
        setTimeout(() => setFeedbackNotice(null), 3000);
      } else {
        setFeedbackNotice(res?.message || 'Could not track application');
        setTimeout(() => setFeedbackNotice(null), 3000);
      }
    } catch (err: any) {
      if (err?.message?.includes('Unauthorized')) {
        window.location.href = '/login';
        return;
      }
      console.warn('Failed to track opportunity:', err);
      setFeedbackNotice(err?.message || 'Failed to record tracking');
      setTimeout(() => setFeedbackNotice(null), 3000);
    } finally {
      setTracking(false);
    }
  };

  const hasRealDeadline = Boolean(
    opportunity.applicationDeadline &&
      opportunity.applicationDeadline.trim() !== '' &&
      !isNaN(new Date(opportunity.applicationDeadline).getTime())
  );

  let diffDays = 0;
  let isClosingToday = false;
  let isClosingIn3Days = false;
  let isClosingThisWeek = false;
  let isPast = false;

  if (hasRealDeadline) {
    const deadlineDate = new Date(opportunity.applicationDeadline!);
    const now = new Date();
    diffDays = Math.ceil((deadlineDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    isClosingToday = diffDays === 0;
    isClosingIn3Days = diffDays > 0 && diffDays <= 3;
    isClosingThisWeek = diffDays > 3 && diffDays <= 7;
    isPast = diffDays < 0;
  }

  const safeUrls = resolveSafeOpportunityUrls(opportunity);
  const exactDetailsUrl = safeUrls.detailsUrl;
  const directApplyUrl = safeUrls.applyUrl;
  const isApplyAvailable = safeUrls.isApplyAvailable;
  const fallbackPortalUrl = safeUrls.fallbackPortalUrl;

  const verification = opportunity.verificationStatus || 'Verified Official Source';

  return (
    <>
      <article className="group bg-white rounded-2xl border border-slate-200/90 hover:border-purple-300 hover:shadow-md transition-all duration-200 p-5 sm:p-6 flex flex-col justify-between relative">
        <div>
          {/* Unboxed Metadata & Category Header */}
          <div className="flex items-center justify-between gap-3 mb-2.5">
            <div className="flex items-center flex-wrap gap-1.5 text-xs text-slate-500 font-medium">
              <span className="text-[#582C83] font-bold tracking-tight">
                {opportunity.type}
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              {opportunity.destinationCountry ? (
                <span className="inline-flex items-center gap-1 text-sky-800 font-semibold">
                  <Globe className="w-3 h-3 text-sky-600" />
                  <span>{opportunity.destinationCountry}</span>
                </span>
              ) : (
                <span className="text-slate-600 font-medium">{opportunity.state || 'All India'}</span>
              )}
              {opportunity.degreeLevel && (
                <>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span className="text-slate-600">{opportunity.degreeLevel}</span>
                </>
              )}
            </div>

            {/* Quick Action Icons */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsReportOpen(true);
                }}
                title={language === 'ta' ? 'தவறான தகவலை புகாரளி' : 'Report inaccurate details'}
                className="p-1.5 rounded-lg text-slate-300 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                aria-label="Report listing"
              >
                <Flag className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={handleSaveClick}
                disabled={saving}
                title={isSaved ? t('btn_saved') : t('btn_save')}
                className={`p-1.5 rounded-lg transition-colors ${
                  isSaved
                    ? 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                    : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                }`}
                aria-label={isSaved ? t('btn_saved') : t('btn_save')}
              >
                <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-emerald-700' : ''}`} />
              </button>
            </div>
          </div>

          {/* Opportunity Title */}
          <Link
            to={`/opportunities/${opportunity._id}`}
            className="block text-base sm:text-lg font-bold text-slate-900 group-hover:text-[#582C83] transition-colors line-clamp-2 leading-snug mb-2 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-purple-600 rounded-sm"
          >
            {opportunity.title}
          </Link>

          {/* Strict Eligibility & Official Provenance Row */}
          <div className="mb-3 flex items-center gap-2 flex-wrap text-xs">
            {/* Eligibility Status Tag */}
            {opportunity.strictEligibilityStatus === 'Eligible' ? (
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>{language === 'ta' ? 'தகுதியுடையவர்' : 'Eligible'}</span>
                {user && typeof opportunity.matchScore === 'number' && (
                  <span className="ml-0.5 font-mono text-[11px] text-emerald-700">
                    ({Math.min(opportunity.matchScore, 99)}%)
                  </span>
                )}
              </span>
            ) : opportunity.strictEligibilityStatus === 'Not Eligible' ? (
              <span
                title={opportunity.eligibilityReason || 'Does not meet mandatory eligibility criteria'}
                className="inline-flex items-center gap-1 font-semibold text-rose-800 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200"
              >
                <XCircle className="w-3.5 h-3.5 text-rose-600" />
                <span>{language === 'ta' ? 'தகுதியற்றவர்' : 'Not Eligible'}</span>
                {user && typeof opportunity.matchScore === 'number' && (
                  <span className="ml-0.5 font-mono text-[11px] text-rose-700">
                    ({Math.min(opportunity.matchScore, 45)}%)
                  </span>
                )}
              </span>
            ) : opportunity.strictEligibilityStatus === 'Possibly Eligible' ? (
              <span
                title={
                  opportunity.missingProfileInfo?.length
                    ? `Missing profile info: ${opportunity.missingProfileInfo.join(', ')}`
                    : undefined
                }
                className="inline-flex items-center gap-1 font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200"
              >
                <HelpCircle className="w-3.5 h-3.5 text-amber-600" />
                <span>
                  {language === 'ta'
                    ? 'சுயவிவர விவரங்கள் தேவை'
                    : opportunity.missingProfileInfo?.length
                    ? 'Profile Details Needed'
                    : 'Possibly Eligible'}
                </span>
                {user && typeof opportunity.matchScore === 'number' && (
                  <span className="ml-0.5 font-mono text-[11px] text-amber-700">
                    ({Math.min(opportunity.matchScore, 85)}%)
                  </span>
                )}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                <Clock className="w-3.5 h-3.5 text-slate-500" />
                <span>{language === 'ta' ? 'சரிபார்ப்பு தேவை' : 'Verification Needed'}</span>
              </span>
            )}

            {/* Official Lifecycle Status Pill */}
            {(opportunity.effectiveStatus === 'Closing Soon' || opportunity.status === 'Closing Soon') && (
              <span className="inline-flex items-center gap-1 font-semibold text-rose-800 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200 text-[11px]">
                <Clock className="w-3 h-3 text-rose-600" />
                <span>Closing Soon</span>
              </span>
            )}
            {opportunity.effectiveStatus === 'Result Published' && (
              <span className="inline-flex items-center gap-1 font-semibold text-indigo-800 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200 text-[11px]">
                <span>Result Published</span>
              </span>
            )}

            {/* Official Source Verification */}
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span className="truncate max-w-[150px]">{opportunity.officialSourceName}</span>
            </span>
          </div>

          {/* Funding / Benefit Value Callout */}
          {opportunity.fundingAmount && (
            <div className="mb-3 px-3 py-2 bg-emerald-50/70 border border-emerald-200/80 rounded-xl flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-emerald-950 truncate">
                {opportunity.fundingAmount}
              </span>
              {opportunity.fundingType && (
                <span className="text-[10px] font-semibold text-emerald-800 bg-white/90 px-2 py-0.5 rounded border border-emerald-200 shrink-0">
                  {opportunity.fundingType}
                </span>
              )}
            </div>
          )}

          {/* Search Intent / Matching Rationale or Ineligibility Reason */}
          {opportunity.strictEligibilityStatus === 'Not Eligible' ? (
            <div className="mb-3 bg-rose-50 border border-rose-200 rounded-xl p-2.5 text-xs">
              <div className="flex items-start gap-1.5">
                <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                <p className="text-rose-900 leading-relaxed text-[11px]">
                  <strong className="text-rose-800">
                    {language === 'ta' ? 'தகுதியின்மை காரணம்: ' : 'Not Eligible: '}
                  </strong>
                  {opportunity.eligibilityReason || 'Profile does not meet one or more mandatory qualification requirements.'}
                </p>
              </div>
            </div>
          ) : (opportunity.whyMatched || opportunity.whyRecommended || opportunity.eligibilityReason) && (
            <div className="mb-3 bg-purple-50/60 border border-purple-100 rounded-xl p-2.5 text-xs">
              <div className="flex items-start gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#582C83] shrink-0 mt-0.5" />
                <p className="text-slate-700 leading-relaxed text-[11px]">
                  <strong className="text-[#582C83]">
                    {opportunity.whyMatched
                      ? language === 'ta' ? 'தேடல் பொருத்தம்: ' : 'Why Matched: '
                      : language === 'ta' ? 'பரிந்துரை: ' : 'Recommendation: '}
                  </strong>
                  {opportunity.whyMatched || opportunity.whyRecommended || opportunity.eligibilityReason}
                </p>
              </div>
            </div>
          )}

          {/* Short Description */}
          <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed mb-3">
            {opportunity.description}
          </p>

          {/* Eligibility Criteria Summary */}
          {opportunity.eligibility && (
            <div className="text-xs text-slate-700 bg-slate-50 rounded-xl p-2.5 mb-3 border border-slate-100/80">
              <span className="font-semibold text-slate-800 block text-[11px] uppercase tracking-wider mb-0.5">
                {t('txt_eligibilitySummary')}
              </span>
              <p className="text-slate-600 line-clamp-2 text-xs leading-relaxed">
                {opportunity.eligibility}
              </p>
            </div>
          )}
        </div>

        {/* Card Footer: Deadline and Unified Actions */}
        <div className="pt-3 border-t border-slate-100 mt-auto space-y-3">
          {/* Deadline indicator */}
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5">
              <Calendar
                className={`w-3.5 h-3.5 ${
                  isClosingToday || isClosingIn3Days
                    ? 'text-rose-600'
                    : isClosingThisWeek
                    ? 'text-amber-600'
                    : 'text-slate-400'
                }`}
              />
              <span
                className={`font-semibold tabular-nums ${
                  isClosingToday
                    ? 'text-rose-700'
                    : isClosingIn3Days
                    ? 'text-rose-700'
                    : isClosingThisWeek
                    ? 'text-amber-700'
                    : 'text-slate-600'
                }`}
              >
                {hasRealDeadline
                  ? isPast
                    ? t('txt_deadlinePassed')
                    : isClosingToday
                    ? language === 'ta' ? 'இன்று முடிகிறது!' : 'Closing Today'
                    : isClosingIn3Days
                    ? `${t('txt_closesIn')} ${diffDays} ${t('days')}!`
                    : isClosingThisWeek
                    ? `${diffDays} ${language === 'ta' ? 'நாட்கள் உள்ளன' : 'days left'}`
                    : `${t('txt_deadline')}: ${opportunity.applicationDeadline}`
                  : (language === 'ta' ? 'தொடர் திட்டம் (காலக்கெடு இல்லை)' : 'Ongoing Scheme')}
              </span>
            </div>

            {isTracked ? (
              <Link
                to="/tracker"
                onClick={(e) => e.stopPropagation()}
                title="View in Application Tracker"
                className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 hover:bg-emerald-100 transition-colors"
              >
                <BookmarkCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>{opportunity.trackedStatus || (language === 'ta' ? 'டிராக் செய்யப்பட்டது' : 'Tracked')}</span>
              </Link>
            ) : (
              <button
                onClick={handleQuickTrack}
                disabled={tracking}
                title={language === 'ta' ? 'விண்ணப்ப டிராக்கரில் சேர்க்க' : 'Add to Application Tracker'}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-purple-700 transition-colors"
              >
                <BookmarkPlus className={`w-3.5 h-3.5 ${tracking ? 'animate-pulse text-purple-600' : 'text-slate-400'}`} />
                <span>
                  {tracking
                    ? (language === 'ta' ? 'சேர்க்கப்படுகிறது...' : 'Tracking...')
                    : (language === 'ta' ? 'டிராக் செய்' : 'Track')}
                </span>
              </button>
            )}
          </div>

          {feedbackNotice && (
            <div className="bg-slate-900 text-white text-[11px] font-medium py-1 px-2.5 rounded-lg text-center shadow-xs flex items-center justify-center gap-1.5">
              <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
              <span className="truncate">{feedbackNotice}</span>
            </div>
          )}

          {/* Action Row: Primary Apply CTA + Secondary Check Eligibility */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              onClick={() => setIsEligibilityOpen(true)}
              className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-purple-900 bg-purple-50 hover:bg-purple-100/80 border border-purple-200 rounded-xl transition-colors text-center"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#582C83]" />
              <span className="truncate">{language === 'ta' ? 'தகுதி சரிபார்' : 'Check Eligibility'}</span>
            </button>

            {user && opportunity.strictEligibilityStatus === 'Not Eligible' ? (
              <button
                type="button"
                disabled
                aria-disabled="true"
                title={opportunity.eligibilityReason || 'You do not meet the mandatory eligibility requirements to apply'}
                className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl cursor-not-allowed opacity-85 text-center"
              >
                <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                <span className="truncate">{language === 'ta' ? 'விண்ணப்பிக்க தகுதியற்றவர்' : 'Not Eligible'}</span>
              </button>
            ) : isApplyAvailable && directApplyUrl ? (
              <a
                href={directApplyUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Open official online application"
                className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors text-center shadow-xs"
              >
                <span className="truncate">{t('btn_applyOnline')}</span>
                <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
              </a>
            ) : (
              <a
                href={fallbackPortalUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Visit verified government portal"
                className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl transition-colors text-center"
              >
                <span className="truncate">{language === 'ta' ? 'அரசு தளம்' : 'Official Portal'}</span>
                <ExternalLink className="w-3 h-3 text-slate-500 shrink-0" />
              </a>
            )}
          </div>

          {/* Full Details Text Link */}
          <div className="pt-1 text-center">
            <Link
              to={`/opportunities/${opportunity._id}`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-[#582C83] transition-colors"
            >
              <span>{language === 'ta' ? 'முழு விவரங்கள் மற்றும் வழிகாட்டுதல்கள்' : 'View Full Guidelines & Official Notice'}</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </article>

      {/* Smart Eligibility Verification Modal */}
      <EligibilityModal
        opportunity={opportunity}
        isOpen={isEligibilityOpen}
        onClose={() => setIsEligibilityOpen(false)}
        onTrackAdded={() => setIsTracked(true)}
      />

      {/* Report Inaccurate Details Modal */}
      <ReportListingModal
        opportunity={opportunity}
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
      />
    </>
  );
};
